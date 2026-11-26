import crypto from 'crypto';
import { TicketPriority } from '@prisma/client';
import { prisma } from '../config/prisma';
import { createEscalation } from './escalation.service';
import { searchReturnPolicy } from './policyRag.service';
import { requestRefund } from './refund.service';

export interface AgentToolContext {
  customerId: string;
  ticketId: string;
}

export async function toolGetOrderDetails(ctx: AgentToolContext, orderId: string) {
  const cleanId = orderId.trim().toUpperCase();
  const order = await prisma.order.findUnique({
    where: { id: cleanId },
    include: {
      refunds: {
        select: { id: true, amount: true, status: true, createdAt: true },
      },
    },
  });

  if (!order || order.customerId !== ctx.customerId) {
    return {
      found: false,
      error: `Order ${cleanId} was not found for your account.`,
    };
  }

  return {
    found: true,
    order: {
      id: order.id,
      status: order.status,
      deliveryDate: order.deliveryDate ? order.deliveryDate.toISOString() : null,
      totalAmount: Number(order.totalAmount),
      itemName: order.itemName,
      category: order.category,
      existingRefunds: order.refunds.map((r) => ({
        id: r.id,
        amount: Number(r.amount),
        status: r.status,
      })),
    },
  };
}

export function toolSearchReturnPolicy(category: string) {
  return searchReturnPolicy(category);
}

export async function toolProcessRefund(
  ctx: AgentToolContext,
  params: { orderId: string; amount: number; reason: string },
) {
  const cleanOrderId = params.orderId.trim().toUpperCase();
  const idempotencyKey = crypto
    .createHash('sha256')
    .update(`agent:${ctx.customerId}:${ctx.ticketId}:${cleanOrderId}:${params.amount}`)
    .digest('hex');

  try {
    const result = await requestRefund({
      actorId: ctx.customerId,
      isStaff: false,
      orderId: cleanOrderId,
      ticketId: ctx.ticketId,
      amount: params.amount,
      reason: params.reason,
      idempotencyKey,
    });

    if (result.outcome === 'rejected_policy') {
      return { success: false, outcome: 'rejected_policy', reason: result.reason };
    }

    if (result.outcome === 'escalated') {
      return {
        success: true,
        outcome: 'escalated',
        refundId: result.refund.id,
        escalationId: result.escalation.id,
        message: result.message,
      };
    }

    return {
      success: true,
      outcome: result.outcome,
      refundId: result.refund.id,
      status: result.refund.status,
      message: result.message,
    };
  } catch (err) {
    return {
      success: false,
      outcome: 'error',
      error: err instanceof Error ? err.message : 'Unable to process refund.',
    };
  }
}

export async function toolEscalateToHuman(
  ctx: AgentToolContext,
  params: { summary: string; priority?: string },
) {
  const validPriority =
    params.priority && Object.values(TicketPriority).includes(params.priority as TicketPriority)
      ? (params.priority as TicketPriority)
      : TicketPriority.high;

  const escalation = await createEscalation({
    ticketId: ctx.ticketId,
    actorId: ctx.customerId,
    summary: params.summary,
    priority: validPriority,
  });

  return {
    success: true,
    escalationId: escalation.id,
    priority: escalation.priority,
    message: 'Case has been escalated to a human support specialist.',
  };
}
