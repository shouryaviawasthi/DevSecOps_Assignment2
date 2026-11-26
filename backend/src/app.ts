import express, { NextFunction, Request, Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import swaggerUi from 'swagger-ui-express';
import { env } from './config/env';
import { logger } from './config/logger';
import { prisma } from './config/prisma';
import { openApiSpec } from './docs/openapi';
import { authRouter } from './routes/auth.routes';
import { ordersRouter } from './routes/orders.routes';
import { ticketsRouter } from './routes/tickets.routes';
import { refundsRouter } from './routes/refunds.routes';
import { escalationsRouter } from './routes/escalations.routes';
import { AppError } from './utils/errors';

export const app = express();

app.use(helmet());
app.use(
  cors({
    origin: env.CORS_ORIGIN,
    credentials: true,
  }),
);
app.use(express.json({ limit: '1mb' }));
if (env.NODE_ENV !== 'test') {
  app.use(
    morgan((tokens, req, res) =>
      JSON.stringify({
        timestamp: new Date().toISOString(),
        level: 'info',
        service: 'ecommerce-support-backend',
        method: tokens.method(req, res),
        url: tokens.url(req, res),
        status: Number(tokens.status(req, res)),
        responseTimeMs: Number(tokens['response-time'](req, res)),
      }),
    ),
  );
}

app.get('/api/health', async (_req: Request, res: Response) => {
  let dbStatus: 'connected' | 'unconfigured' | 'error' = 'unconfigured';
  if (env.DATABASE_URL) {
    try {
      await prisma.$queryRaw`SELECT 1`;
      dbStatus = 'connected';
    } catch {
      dbStatus = 'error';
    }
  }

  const httpStatus = dbStatus === 'error' ? 503 : 200;
  res.status(httpStatus).json({
    status: dbStatus === 'error' ? 'degraded' : 'ok',
    service: 'ecommerce-support-backend',
    database: dbStatus,
    timestamp: new Date().toISOString(),
  });
});

app.get('/api-docs.json', (_req: Request, res: Response) => {
  res.status(200).json(openApiSpec);
});
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(openApiSpec));

app.use('/api/auth', authRouter);
app.use('/api/orders', ordersRouter);
app.use('/api/tickets', ticketsRouter);
app.use('/api/refunds', refundsRouter);
app.use('/api/escalations', escalationsRouter);

app.use((_req: Request, res: Response) => {
  res.status(404).json({
    error: {
      code: 'NOT_FOUND',
      message: 'The requested endpoint does not exist.',
    },
  });
});

app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      error: {
        code: err.code,
        message: err.message,
        ...(err.details !== undefined ? { details: err.details } : {}),
      },
    });
    return;
  }

  logger.error({ err: err.message }, 'Unhandled server error');
  res.status(500).json({
    error: {
      code: 'INTERNAL_SERVER_ERROR',
      message: 'An unexpected error occurred.',
    },
  });
});
