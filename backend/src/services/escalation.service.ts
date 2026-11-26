import {
  Escalation,
  EscalationDecision,
  RefundStatus,
  TicketPriority,
  TicketStatus,
} from '@prisma/client';
import { prisma } from '../config/prisma';
import { Errors } from '../utils/errors';
import { recordAuditEvent } from './audit.service';

export async function createEscalation(params: {
  ticketId: string;
  actorId?: string;
  summary: string;
  priority?: TicketPriority;
}): Promise<Escalation> {
  const { ticketId, actorId, summary, priority = TicketPriority.high } = params;

  const ticket = await prisma.ticket.findUnique({ where: { id: ticketId } });
  if (!ticket) {
    throw Errors.notFound('Ticket not found.');
  }

  return prisma.$transaction(async (tx) => {
    const escalation = await tx.escalation.create({
      data: {
        ticketId,
        summary,
        priority,
        decision: EscalationDecision.pending,
      },
    });

    await tx.ticket.update({
      where: { id: ticketId },
      data: { status: TicketStatus.escalated, priority },
    });

    await recordAuditEvent(
      {
        actorId: actorId ?? null,
        action: 'escalation.created',
        entityType: 'escalation',
        entityId: escalation.id,
        metadata: { ticketId, priority, summary },
      },
      tx,
    );

    return escalation;
  });
}

export async function reviewEscalation(params: {
  escalationId: string;
  reviewerId: string;
  decision: EscalationDecision;
  internalNote?: string;
}): Promise<Escalation> {
  const { escalationId, reviewerId, decision, internalNote } = params;

  const existing = await prisma.escalation.findUnique({ where: { id: escalationId } });
  if (!existing) {
    throw Errors.notFound('Escalation not found.');
  }

  return prisma.$transaction(async (tx) => {
    const updated = await tx.escalation.update({
      where: { id: escalationId },
      data: {
        decision,
        assignedTo: reviewerId,
        ...(internalNote !== undefined ? { internalNote } : {}),
      },
    });

    if (decision === EscalationDecision.approved) {
      await tx.refund.updateMany({
        where: { ticketId: existing.ticketId, status: RefundStatus.pending_review },
        data: { status: RefundStatus.processed, reviewedBy: reviewerId },
      });
      await tx.ticket.update({
        where: { id: existing.ticketId },
        data: { status: TicketStatus.resolved },
      });
    } else if (decision === EscalationDecision.rejected) {
      await tx.refund.updateMany({
        where: { ticketId: existing.ticketId, status: RefundStatus.pending_review },
        data: { status: RefundStatus.rejected, reviewedBy: reviewerId },
      });
      await tx.ticket.update({
        where: { id: existing.ticketId },
        data: { status: TicketStatus.closed },
      });
    } else if (decision === EscalationDecision.more_info_requested) {
      await tx.ticket.update({
        where: { id: existing.ticketId },
        data: { status: TicketStatus.in_progress },
      });
    }

    await recordAuditEvent(
      {
        actorId: reviewerId,
        action: 'escalation.reviewed',
        entityType: 'escalation',
        entityId: updated.id,
        metadata: { decision, internalNote: internalNote ?? null, ticketId: existing.ticketId },
      },
      tx,
    );

    return updated;
  });
}
