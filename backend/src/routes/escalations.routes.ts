import { Router } from 'express';
import { z } from 'zod';
import { EscalationDecision, Role, SenderType } from '@prisma/client';
import { prisma } from '../config/prisma';
import { authenticate, authorize } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { reviewEscalation } from '../services/escalation.service';
import { asyncHandler } from '../utils/asyncHandler';
import { Errors } from '../utils/errors';

export const escalationsRouter = Router();

escalationsRouter.use(authenticate, authorize(Role.support_agent, Role.admin));

const listQuerySchema = z.object({
  decision: z.nativeEnum(EscalationDecision).optional(),
});

const reviewSchema = z.object({
  decision: z.enum([
    EscalationDecision.approved,
    EscalationDecision.rejected,
    EscalationDecision.more_info_requested,
  ]),
  internalNote: z.string().trim().max(2000).optional(),
});

const internalNoteSchema = z.object({
  internalNote: z.string().trim().min(1).max(2000),
});

escalationsRouter.get(
  '/',
  validate(listQuerySchema, 'query'),
  asyncHandler(async (req, res) => {
    const { decision } = req.query as z.infer<typeof listQuerySchema>;

    const escalations = await prisma.escalation.findMany({
      where: decision ? { decision } : undefined,
      orderBy: { createdAt: 'desc' },
      include: {
        ticket: {
          include: {
            customer: { select: { id: true, name: true, email: true } },
            order: true,
            refunds: true,
          },
        },
        assignee: { select: { id: true, name: true, email: true } },
      },
    });

    res.status(200).json({ escalations });
  }),
);

escalationsRouter.post(
  '/:id/review',
  validate(reviewSchema),
  asyncHandler(async (req, res) => {
    const user = req.user!;
    const escalationId = String(req.params.id);
    const { decision, internalNote } = req.body as z.infer<typeof reviewSchema>;

    const escalation = await reviewEscalation({
      escalationId,
      reviewerId: user.id,
      decision,
      internalNote,
    });

    if (decision === EscalationDecision.more_info_requested) {
      await prisma.message.create({
        data: {
          ticketId: escalation.ticketId,
          senderType: SenderType.support_staff,
          content:
            internalNote ||
            'Our support team is reviewing your case and needs a bit more information. Please reply with any additional details.',
        },
      });
    }

    res.status(200).json({ escalation });
  }),
);

escalationsRouter.post(
  '/ticket/:ticketId/notes',
  validate(internalNoteSchema),
  asyncHandler(async (req, res) => {
    const user = req.user!;
    const ticketId = String(req.params.ticketId);
    const { internalNote } = req.body as z.infer<typeof internalNoteSchema>;

    const ticket = await prisma.ticket.findUnique({ where: { id: ticketId } });
    if (!ticket) {
      throw Errors.notFound('Ticket not found.');
    }

    const escalation = await prisma.escalation.create({
      data: {
        ticketId,
        summary: 'Internal staff note',
        priority: ticket.priority,
        assignedTo: user.id,
        decision: EscalationDecision.pending,
        internalNote,
      },
    });

    res.status(201).json({ escalation });
  }),
);
