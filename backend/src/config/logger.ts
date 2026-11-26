import { env } from './env';

const SENSITIVE_KEYS = new Set([
  'password',
  'passwordHash',
  'token',
  'jwt',
  'apiKey',
  'secret',
  'authorization',
  'cookie',
]);

function redact(meta?: Record<string, unknown>): Record<string, unknown> | undefined {
  if (!meta) return undefined;
  const sanitized: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(meta)) {
    sanitized[key] = SENSITIVE_KEYS.has(key) ? '[REDACTED]' : value;
  }
  return sanitized;
}

function log(level: 'info' | 'warn' | 'error', message: string, meta?: Record<string, unknown>) {
  if (env.NODE_ENV === 'test') return;
  const entry = {
    timestamp: new Date().toISOString(),
    level,
    service: 'ecommerce-support-backend',
    message,
    ...(meta ? { meta: redact(meta) } : {}),
  };
  const output = JSON.stringify(entry);
  if (level === 'error') {
    console.error(output);
  } else {
    console.log(output);
  }
}

export const logger = {
  info: (metaOrMessage: Record<string, unknown> | string, message?: string) => {
    if (typeof metaOrMessage === 'string') {
      log('info', metaOrMessage);
    } else {
      log('info', message ?? 'info', metaOrMessage);
    }
  },
  warn: (metaOrMessage: Record<string, unknown> | string, message?: string) => {
    if (typeof metaOrMessage === 'string') {
      log('warn', metaOrMessage);
    } else {
      log('warn', message ?? 'warn', metaOrMessage);
    }
  },
  error: (metaOrMessage: Record<string, unknown> | string, message?: string) => {
    if (typeof metaOrMessage === 'string') {
      log('error', metaOrMessage);
    } else {
      log('error', message ?? 'error', metaOrMessage);
    }
  },
};
