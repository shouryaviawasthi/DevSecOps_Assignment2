import { Router } from 'express';
import { z } from 'zod';
import { Prisma, Role, SenderType, TicketPriority, TicketStatus } from '@prisma/client';
import { prisma } from '../config/prisma';
import { authenticate, authorize } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { runSupportAgentTurn } from '../services/aiAgent.service';
import { asyncHandler } from '../utils/asyncHandler';
import { Errors } from '../utils/errors';

export const ticketsRouter = Router();

ticketsRouter.use(authenticate);

const createTicketSchema = z.object({
  category: z.string().trim().min(2).max(50),
  subject: z.string().trim().min(3).max(200),
  description: z.string().trim().min(5).max(3000),
  orderId: z.string().trim().min(1).optional(),
  priority: z.nativeEnum(TicketPriority).optional(),
});

const listTicketsQuerySchema = z.object({
  status: z.nativeEnum(TicketStatus).optional(),
  priority: z.nativeEnum(TicketPriority).optional(),
  q: z.string().trim().max(100).optional(),
});

const updateTicketSchema = z.object({
  status: z.nativeEnum(TicketStatus).optional(),
  priority: z.nativeEnum(TicketPriority).optional(),
});

const createMessageSchema = z.object({
  content: z.string().trim().min(1).max(4000),
});

ticketsRouter.post(
  '/',
  validate(createTicketSchema),
  asyncHandler(async (req, res) => {
    const user = req.user!;
    const { category, subject, description, orderId, priority } = req.body as z.infer<
      typeof createTicketSchema
    >;

    if (orderId) {
      const order = await prisma.order.findUnique({ where: { id: orderId } });
      if (!order || order.customerId !== user.id) {
        throw Errors.notFound('Selected order was not found.');
      }
    }

    const ticket = await prisma.ticket.create({
      data: {
        customerId: user.id,
        orderId: orderId ?? null,
        category,
        subject,
        description,
        priority: priority ?? TicketPriority.medium,
        messages: {
          create: {
            senderType: SenderType.customer,
            content: description,
          },
        },
      },
      include: {
        order: true,
        messages: true,
      },
    });

    res.status(201).json({ ticket });
  }),
);

ticketsRouter.get(
  '/',
  validate(listTicketsQuerySchema, 'query'),
  asyncHandler(async (req, res) => {
    const user = req.user!;
    const isStaff = user.role === Role.support_agent || user.role === Role.admin;
    const { status, priority, q } = req.query as z.infer<typeof listTicketsQuerySchema>;

    const where: Prisma.TicketWhereInput = {
      ...(isStaff ? {} : { customerId: user.id }),
      ...(status ? { status } : {}),
      ...(priority ? { priority } : {}),
      ...(q
        ? {
            OR: [
              { subject: { contains: q, mode: 'insensitive' } },
              { description: { contains: q, mode: 'insensitive' } },
              { orderId: { contains: q, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const tickets = await prisma.ticket.findMany({
      where,
      orderBy: { updatedAt: 'desc' },
      include: {
        customer: { select: { id: true, name: true, email: true } },
        order: { select: { id: true, status: true, totalAmount: true, itemName: true, category: true } },
        refunds: { select: { id: true, amount: true, status: true } },
        escalations: { select: { id: true, decision: true, priority: true } },
      },
    });

    res.status(200).json({ tickets });
  }),
);

ticketsRouter.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const user = req.user!;
    const ticketId = String(req.params.id);
    const isStaff = user.role === Role.support_agent || user.role === Role.admin;

    const ticket = await prisma.ticket.findUnique({
      where: { id: ticketId },
      include: {
        customer: { select: { id: true, name: true, email: true } },
        order: true,
        messages: { orderBy: { createdAt: 'asc' } },
        refunds: { orderBy: { createdAt: 'desc' } },
        escalations: { orderBy: { createdAt: 'desc' } },
      },
    });

    if (!ticket || (!isStaff && ticket.customerId !== user.id)) {
      throw Errors.notFound('Ticket not found.');
    }

    res.status(200).json({ ticket });
  }),
);

ticketsRouter.patch(
  '/:id',
  authorize(Role.support_agent, Role.admin),
  validate(updateTicketSchema),
  asyncHandler(async (req, res) => {
    const ticketId = String(req.params.id);
    const { status, priority } = req.body as z.infer<typeof updateTicketSchema>;

    const existing = await prisma.ticket.findUnique({ where: { id: ticketId } });
    if (!existing) {
      throw Errors.notFound('Ticket not found.');
    }

    const ticket = await prisma.ticket.update({
      where: { id: ticketId },
      data: {
        ...(status ? { status } : {}),
        ...(priority ? { priority } : {}),
      },
    });

    res.status(200).json({ ticket });
  }),
);

ticketsRouter.get(
  '/:id/messages',
  asyncHandler(async (req, res) => {
    const user = req.user!;
    const ticketId = String(req.params.id);
    const isStaff = user.role === Role.support_agent || user.role === Role.admin;

    const ticket = await prisma.ticket.findUnique({
      where: { id: ticketId },
      select: { id: true, customerId: true },
    });

    if (!ticket || (!isStaff && ticket.customerId !== user.id)) {
      throw Errors.notFound('Ticket not found.');
    }

    const messages = await prisma.message.findMany({
      where: { ticketId },
      orderBy: { createdAt: 'asc' },
    });

    res.status(200).json({ messages });
  }),
);

ticketsRouter.post(
  '/:id/messages',
  validate(createMessageSchema),
  asyncHandler(async (req, res) => {
    const user = req.user!;
    const ticketId = String(req.params.id);
    const isStaff = user.role === Role.support_agent || user.role === Role.admin;
    const { content } = req.body as z.infer<typeof createMessageSchema>;

    const ticket = await prisma.ticket.findUnique({
      where: { id: ticketId },
      select: { id: true, customerId: true },
    });

    if (!ticket || (!isStaff && ticket.customerId !== user.id)) {
      throw Errors.notFound('Ticket not found.');
    }

    const senderType = isStaff ? SenderType.support_staff : SenderType.customer;
    const message = await prisma.message.create({
      data: {
        ticketId,
        senderType,
        content,
      },
    });

    if (senderType === SenderType.customer) {
      const agentTurn = await runSupportAgentTurn({
        ticketId,
        customerId: user.id,
      });

      const agentMessage = await prisma.message.create({
        data: {
          ticketId,
          senderType: SenderType.ai_agent,
          content: agentTurn.reply,
        },
      });

      res.status(201).json({
        message,
        agentMessage,
        actionsTaken: agentTurn.actionsTaken,
      });
      return;
    }

    res.status(201).json({ message });
  }),
);
