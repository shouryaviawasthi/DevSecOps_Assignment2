import crypto from 'crypto';
import { Router } from 'express';
import { z } from 'zod';
import { Role } from '@prisma/client';
import { prisma } from '../config/prisma';
import { authenticate, authorize } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { decideRefund, requestRefund } from '../services/refund.service';
import { asyncHandler } from '../utils/asyncHandler';

export const refundsRouter = Router();

refundsRouter.use(authenticate);

const createRefundSchema = z.object({
  orderId: z.string().trim().min(1),
  ticketId: z.string().uuid(),
  amount: z.coerce.number().positive(),
  reason: z.string().trim().min(3).max(500),
  idempotencyKey: z.string().trim().min(4).max(128).optional(),
});

const decideRefundSchema = z.object({
  decision: z.enum(['approved', 'rejected']),
  note: z.string().trim().max(1000).optional(),
});

refundsRouter.get(
  '/',
  asyncHandler(async (req, res) => {
    const user = req.user!;
    const isStaff = user.role === Role.support_agent || user.role === Role.admin;

    const refunds = await prisma.refund.findMany({
      where: isStaff ? undefined : { requestedBy: user.id },
      orderBy: { createdAt: 'desc' },
      include: {
        order: { select: { id: true, itemName: true, category: true, totalAmount: true } },
        ticket: { select: { id: true, subject: true, status: true } },
      },
    });

    res.status(200).json({ refunds });
  }),
);

refundsRouter.post(
  '/',
  validate(createRefundSchema),
  asyncHandler(async (req, res) => {
    const user = req.user!;
    const isStaff = user.role === Role.support_agent || user.role === Role.admin;
    const { orderId, ticketId, amount, reason, idempotencyKey } = req.body as z.infer<
      typeof createRefundSchema
    >;

    const headerKey = req.header('Idempotency-Key')?.trim();
    const resolvedKey =
      headerKey ||
      idempotencyKey ||
      crypto.createHash('sha256').update(`${user.id}:${orderId}:${ticketId}:${amount}:${reason}`).digest('hex');

    const result = await requestRefund({
      actorId: user.id,
      isStaff,
      orderId,
      ticketId,
      amount,
      reason,
      idempotencyKey: resolvedKey,
    });

    if (result.outcome === 'rejected_policy') {
      res.status(422).json({
        outcome: result.outcome,
        error: {
          code: 'POLICY_REJECTED',
          message: result.reason,
        },
      });
      return;
    }

    const statusCode = result.outcome === 'duplicate' ? 200 : 201;
    res.status(statusCode).json(result);
  }),
);

refundsRouter.post(
  '/:id/decision',
  authorize(Role.support_agent, Role.admin),
  validate(decideRefundSchema),
  asyncHandler(async (req, res) => {
    const user = req.user!;
    const refundId = String(req.params.id);
    const { decision, note } = req.body as z.infer<typeof decideRefundSchema>;

    const refund = await decideRefund({
      refundId,
      reviewerId: user.id,
      decision,
      note,
    });

    res.status(200).json({ refund });
  }),
);
