import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { prisma } from '../config/database';
import { env } from '../config/env';
import { ApiError } from '../utils/apiResponse';

export interface JwtPayload {
  sub: number;
  role: string;
  tokenVersion: number;
  jti: string;
}

export function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header) return null;
  const [scheme, token] = header.split(' ');
  if (!token || scheme.toLowerCase() !== 'bearer') return null;
  return token;
}

async function resolveUser(token: string) {
  let payload: JwtPayload;
  try {
    payload = jwt.verify(token, env.JWT_SECRET) as unknown as JwtPayload;
  } catch {
    throw ApiError.unauthorized('Your session has expired. Please sign in again.', 'AUTH_TOKEN_INVALID');
  }

  const user = await prisma.user.findUnique({
    where: { id: Number(payload.sub) },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      role: true,
      tokenVersion: true,
      isActive: true,
    },
  });

  if (!user || !user.isActive) {
    throw ApiError.unauthorized('Account is not available.', 'AUTH_ACCOUNT_DISABLED');
  }
  if (user.tokenVersion !== payload.tokenVersion) {
    throw ApiError.unauthorized('Your session has expired. Please sign in again.', 'AUTH_TOKEN_REVOKED');
  }

  const { isActive: _isActive, ...safeUser } = user;
  return safeUser;
}

export async function authenticate(req: Request, _res: Response, next: NextFunction) {
  try {
    const token = extractBearerToken(req);
    if (!token) throw ApiError.unauthorized();
    req.user = await resolveUser(token);
    next();
  } catch (error) {
    next(error);
  }
}

/** Populates req.user when a valid token is supplied, but never rejects. */
export async function optionalAuth(req: Request, _res: Response, next: NextFunction) {
  try {
    const token = extractBearerToken(req);
    if (token) req.user = await resolveUser(token);
  } catch {
    // An invalid optional token is treated as anonymous.
  }
  next();
}

export function requireAdmin(req: Request, _res: Response, next: NextFunction) {
  if (!req.user) return next(ApiError.unauthorized());
  if (req.user.role !== 'ADMIN') {
    return next(ApiError.forbidden('Administrator access is required.', 'ADMIN_ONLY'));
  }
  return next();
}
