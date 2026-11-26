import express, { NextFunction, Request, Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './config/env';
import { logger } from './config/logger';
import { prisma } from './config/prisma';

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

app.use((_req: Request, res: Response) => {
  res.status(404).json({
    error: {
      code: 'NOT_FOUND',
      message: 'The requested endpoint does not exist.',
    },
  });
});

app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  logger.error({ err: err.message }, 'Unhandled server error');
  res.status(500).json({
    error: {
      code: 'INTERNAL_SERVER_ERROR',
      message: 'An unexpected error occurred.',
    },
  });
});
