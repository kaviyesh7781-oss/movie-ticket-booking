import type { NextFunction, Request, Response } from 'express';
import { Prisma } from '@prisma/client';
import { ZodError } from 'zod';
import { env } from '../config/env';
import { ApiError } from '../utils/apiResponse';

export function notFoundHandler(req: Request, _res: Response, next: NextFunction) {
  next(ApiError.notFound(`Route ${req.method} ${req.originalUrl} was not found.`, 'ROUTE_NOT_FOUND'));
}

export function errorHandler(
  error: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  let status = 500;
  let message = 'Something went wrong. Please try again.';
  let errorCode = 'INTERNAL_ERROR';
  let details: unknown;

  if (error instanceof ApiError) {
    status = error.status;
    message = error.message;
    errorCode = error.errorCode;
    details = error.details;
  } else if (error instanceof ZodError) {
    status = 422;
    message = 'Validation failed';
    errorCode = 'VALIDATION_ERROR';
    details = error.issues.map((issue) => ({
      path: issue.path.join('.'),
      message: issue.message,
    }));
  } else if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === 'P2002') {
      status = 409;
      message = 'A record with these details already exists.';
      errorCode = 'DUPLICATE_RECORD';
      details = error.meta?.target;
    } else if (error.code === 'P2025') {
      status = 404;
      message = 'The requested record was not found.';
      errorCode = 'NOT_FOUND';
    } else if (error.code === 'P2003') {
      status = 409;
      message = 'This record is still referenced by other data and cannot be removed.';
      errorCode = 'RECORD_IN_USE';
    } else {
      status = 400;
      message = 'The database rejected this request.';
      errorCode = 'DATABASE_REQUEST_FAILED';
    }
  } else if (error instanceof SyntaxError && 'body' in error) {
    status = 400;
    message = 'Malformed JSON body.';
    errorCode = 'INVALID_JSON';
  }

  if (status >= 500) {
    // Keep server logs useful but never leak internals to clients.
    // eslint-disable-next-line no-console
    console.error('[error]', error);
  }

  res.status(status).json({
    success: false,
    message,
    errorCode,
    ...(details !== undefined && !env.isProduction ? { details } : {}),
  });
}
