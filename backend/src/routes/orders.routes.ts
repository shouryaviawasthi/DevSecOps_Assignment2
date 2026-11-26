import { Router } from 'express';
import { Role } from '@prisma/client';
import { prisma } from '../config/prisma';
import { authenticate } from '../middleware/auth';
import { asyncHandler } from '../utils/asyncHandler';
import { Errors } from '../utils/errors';

export const ordersRouter = Router();

ordersRouter.use(authenticate);

ordersRouter.get(
  '/',
  asyncHandler(async (req, res) => {
    const user = req.user!;
    const isStaff = user.role === Role.support_agent || user.role === Role.admin;

    const orders = await prisma.order.findMany({
      where: isStaff ? undefined : { customerId: user.id },
      orderBy: { createdAt: 'desc' },
      include: {
        refunds: {
          select: { id: true, amount: true, status: true, createdAt: true },
        },
      },
    });

    res.status(200).json({ orders });
  }),
);

ordersRouter.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const user = req.user!;
    const orderId = String(req.params.id);
    const isStaff = user.role === Role.support_agent || user.role === Role.admin;

    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: {
        refunds: {
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    // Return a safe 404 without exposing another customer's order existence/details
    if (!order || (!isStaff && order.customerId !== user.id)) {
      throw Errors.notFound('Order not found.');
    }

    res.status(200).json({ order });
  }),
);
