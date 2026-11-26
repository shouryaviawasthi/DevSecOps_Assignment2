import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { Role } from '@prisma/client';
import { env } from '../config/env';
import { prisma } from '../config/prisma';
import { Errors } from '../utils/errors';

interface JwtPayload {
  sub: string;
  role: Role;
}

export async function authenticate(req: Request, _res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next(Errors.unauthorized('Missing or invalid Authorization header.'));
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    return next(Errors.unauthorized('Missing authentication token.'));
  }

  try {
    const decoded = jwt.verify(token, env.JWT_SECRET) as JwtPayload;
    const user = await prisma.user.findUnique({
      where: { id: decoded.sub },
      select: { id: true, email: true, name: true, role: true },
    });

    if (!user) {
      return next(Errors.unauthorized('User account no longer exists.'));
    }

    req.user = user;
    return next();
  } catch {
    return next(Errors.unauthorized('Invalid or expired authentication token.'));
  }
}

export function authorize(...allowedRoles: Role[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) {
      return next(Errors.unauthorized());
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(Errors.forbidden());
    }
    return next();
  };
}
