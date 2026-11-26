import {
  Escalation,
  EscalationDecision,
  OrderStatus,
  Prisma,
  Refund,
  RefundStatus,
  TicketPriority,
  TicketStatus,
} from '@prisma/client';
import { prisma } from '../config/prisma';
import { Errors } from '../utils/errors';
import { recordAuditEvent } from './audit.service';
import { AUTO_REFUND_THRESHOLD_INR, isWithinReturnWindow } from './policyRules';

export interface RequestRefundInput {
  actorId: string;
  isStaff?: boolean;
  orderId: string;
  ticketId: string;
  amount: number;
  reason: string;
  idempotencyKey: string;
}

export type RequestRefundResult =
  | { outcome: 'processed'; refund: Refund; message: string }
  | { outcome: 'escalated'; refund: Refund; escalation: Escalation; message: string }
  | { outcome: 'duplicate'; refund: Refund; message: string }
  | { outcome: 'rejected_policy'; reason: string };

export async function requestRefund(input: RequestRefundInput): Promise<RequestRefundResult> {
  const { actorId, isStaff = false, orderId, ticketId, amount, reason, idempotencyKey } = input;

  // 1. Idempotency check
  const existingByKey = await prisma.refund.findUnique({
    where: { idempotencyKey },
  });
  if (existingByKey) {
    return {
      outcome: 'duplicate',
      refund: existingByKey,
      message: 'Duplicate refund request detected; returning existing refund record.',
    };
  }

  // 2. Ownership & existence check
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { refunds: true },
  });
  if (!order || (!isStaff && order.customerId !== actorId)) {
    throw Errors.notFound('Order not found.');
  }

  const ticket = await prisma.ticket.findUnique({
    where: { id: ticketId },
  });
  if (!ticket || (!isStaff && ticket.customerId !== actorId)) {
    throw Errors.notFound('Ticket not found.');
  }

  // 3. Order delivery status check
  if (order.status !== OrderStatus.delivered || !order.deliveryDate) {
    const policyReason = `Order ${order.id} is currently '${order.status}' and has not been delivered yet, so it is not eligible for a refund.`;
    await recordAuditEvent({
      actorId,
      action: 'refund.rejected_policy',
      entityType: 'order',
      entityId: order.id,
      metadata: { reason: policyReason, ticketId },
    });
    return { outcome: 'rejected_policy', reason: policyReason };
  }

  // 4. Return window check
  const windowCheck = isWithinReturnWindow(order.deliveryDate, order.category);
  if (!windowCheck.eligible) {
    const policyReason = `Return window expired for ${order.category} (${windowCheck.daysSinceDelivery} days since delivery; policy allows ${windowCheck.windowDays} days).`;
    await recordAuditEvent({
      actorId,
      action: 'refund.rejected_policy',
      entityType: 'order',
      entityId: order.id,
      metadata: {
        reason: policyReason,
        daysSinceDelivery: windowCheck.daysSinceDelivery,
        windowDays: windowCheck.windowDays,
        ticketId,
      },
    });
    return { outcome: 'rejected_policy', reason: policyReason };
  }

  // 5. Refundable amount check
  if (!Number.isFinite(amount) || amount <= 0) {
    throw Errors.badRequest('Refund amount must be greater than 0.');
  }

  const alreadyRefunded = order.refunds
    .filter((r) => r.status !== RefundStatus.rejected)
    .reduce((sum, r) => sum + Number(r.amount), 0);

  const remainingRefundable = Number(order.totalAmount) - alreadyRefunded;
  if (amount > remainingRefundable) {
    const policyReason = `Requested refund ₹${amount.toFixed(2)} exceeds remaining refundable amount ₹${remainingRefundable.toFixed(2)} for order ${order.id}.`;
    await recordAuditEvent({
      actorId,
      action: 'refund.rejected_policy',
      entityType: 'order',
      entityId: order.id,
      metadata: { reason: policyReason, requestedAmount: amount, remainingRefundable, ticketId },
    });
    return { outcome: 'rejected_policy', reason: policyReason };
  }

  // 6. High-value threshold (> ₹5,000 -> escalate to human)
  if (amount > AUTO_REFUND_THRESHOLD_INR) {
    try {
      const result = await prisma.$transaction(async (tx) => {
        const refund = await tx.refund.create({
          data: {
            orderId: order.id,
            ticketId: ticket.id,
            amount,
            reason,
            status: RefundStatus.pending_review,
            idempotencyKey,
            requestedBy: order.customerId,
          },
        });

        const escalation = await tx.escalation.create({
          data: {
            ticketId: ticket.id,
            summary: `High-value refund request of ₹${amount.toFixed(2)} for order ${order.id} (${order.itemName}). Exceeds ₹${AUTO_REFUND_THRESHOLD_INR} auto-approval limit. Reason: ${reason}`,
            priority: TicketPriority.high,
            decision: EscalationDecision.pending,
          },
        });

        await tx.ticket.update({
          where: { id: ticket.id },
          data: { status: TicketStatus.escalated, priority: TicketPriority.high },
        });

        await recordAuditEvent(
          {
            actorId,
            action: 'refund.requested',
            entityType: 'refund',
            entityId: refund.id,
            metadata: { orderId: order.id, amount, status: RefundStatus.pending_review },
          },
          tx,
        );
        await recordAuditEvent(
          {
            actorId,
            action: 'escalation.created',
            entityType: 'escalation',
            entityId: escalation.id,
            metadata: { ticketId: ticket.id, refundId: refund.id, amount },
          },
          tx,
        );

        return { refund, escalation };
      });

      return {
        outcome: 'escalated',
        refund: result.refund,
        escalation: result.escalation,
        message: `Refund of ₹${amount.toFixed(2)} exceeds ₹${AUTO_REFUND_THRESHOLD_INR} and has been escalated for human support review.`,
      };
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
        const existing = await prisma.refund.findUnique({ where: { idempotencyKey } });
        if (existing) {
          return {
            outcome: 'duplicate',
            refund: existing,
            message: 'Duplicate refund request detected; returning existing refund record.',
          };
        }
      }
      throw err;
    }
  }

  // 7. Eligible auto-refund (≤ ₹5,000) -> simulated refund execution
  try {
    const refund = await prisma.$transaction(async (tx) => {
      const created = await tx.refund.create({
        data: {
          orderId: order.id,
          ticketId: ticket.id,
          amount,
          reason,
          status: RefundStatus.processed,
          idempotencyKey,
          requestedBy: order.customerId,
        },
      });

      await tx.ticket.update({
        where: { id: ticket.id },
        data: { status: TicketStatus.resolved },
      });

      await recordAuditEvent(
        {
          actorId,
          action: 'refund.requested',
          entityType: 'refund',
          entityId: created.id,
          metadata: { orderId: order.id, amount, status: RefundStatus.processed },
        },
        tx,
      );
      await recordAuditEvent(
        {
          actorId,
          action: 'refund.processed',
          entityType: 'refund',
          entityId: created.id,
          metadata: { orderId: order.id, amount, simulated: true },
        },
        tx,
      );

      return created;
    });

    return {
      outcome: 'processed',
      refund,
      message: `Refund of ₹${amount.toFixed(2)} for order ${order.id} has been processed.`,
    };
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
      const existing = await prisma.refund.findUnique({ where: { idempotencyKey } });
      if (existing) {
        return {
          outcome: 'duplicate',
          refund: existing,
          message: 'Duplicate refund request detected; returning existing refund record.',
        };
      }
    }
    throw err;
  }
}

export async function decideRefund(params: {
  refundId: string;
  reviewerId: string;
  decision: 'approved' | 'rejected';
  note?: string;
}): Promise<Refund> {
  const { refundId, reviewerId, decision, note } = params;

  const existing = await prisma.refund.findUnique({ where: { id: refundId } });
  if (!existing) {
    throw Errors.notFound('Refund not found.');
  }
  if (existing.status !== RefundStatus.pending_review) {
    throw Errors.conflict(`Refund is already '${existing.status}' and cannot be decided again.`);
  }

  const nextStatus = decision === 'approved' ? RefundStatus.processed : RefundStatus.rejected;

  return prisma.$transaction(async (tx) => {
    const updated = await tx.refund.update({
      where: { id: refundId },
      data: {
        status: nextStatus,
        reviewedBy: reviewerId,
      },
    });

    await tx.ticket.update({
      where: { id: existing.ticketId },
      data: {
        status: decision === 'approved' ? TicketStatus.resolved : TicketStatus.closed,
      },
    });

    await tx.escalation.updateMany({
      where: { ticketId: existing.ticketId, decision: EscalationDecision.pending },
      data: {
        decision: decision === 'approved' ? EscalationDecision.approved : EscalationDecision.rejected,
        assignedTo: reviewerId,
        ...(note ? { internalNote: note } : {}),
      },
    });

    await recordAuditEvent(
      {
        actorId: reviewerId,
        action: decision === 'approved' ? 'refund.approved' : 'refund.rejected',
        entityType: 'refund',
        entityId: updated.id,
        metadata: { note: note ?? null, previousStatus: existing.status, newStatus: nextStatus },
      },
      tx,
    );

    return updated;
  });
}
