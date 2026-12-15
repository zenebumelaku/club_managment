import { Prisma } from '@prisma/client';
import type { ErrorRequestHandler } from 'express';
import { ZodError } from 'zod';
import { env } from '../config/env';
import { logger } from '../config/logger';
import { getRequestId, sendError } from '../utils/apiResponse';
import { ApiError } from '../utils/errors';

export const errorHandler: ErrorRequestHandler = (err, req, res, next) => {
  if (res.headersSent) {
    next(err);
    return;
  }

  const requestId = getRequestId(req);
  const log = (req as unknown as { log?: typeof logger }).log ?? logger;

  if (err instanceof ApiError) {
    if (err.statusCode >= 500) log.error({ err }, err.message);
    sendError(res, {
      statusCode: err.statusCode,
      code: err.code,
      message: err.message,
      details: err.details,
      requestId,
    });
    return;
  }

  if (err instanceof ZodError) {
    sendError(res, {
      statusCode: 400,
      code: 'VALIDATION_ERROR',
      message: 'Validation failed',
      details: err.issues.map((i) => ({ path: i.path.join('.'), message: i.message })),
      requestId,
    });
    return;
  }

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === 'P2002') {
      sendError(res, {
        statusCode: 409,
        code: 'CONFLICT',
        message: 'A record with these unique values already exists',
        requestId,
      });
      return;
    }
    if (err.code === 'P2025') {
      sendError(res, { statusCode: 404, code: 'NOT_FOUND', message: 'Resource not found', requestId });
      return;
    }
    if (err.code === 'P2003') {
      sendError(res, {
        statusCode: 409,
        code: 'CONFLICT',
        message: 'The operation violates a relationship constraint',
        requestId,
      });
      return;
    }
  }

  // body-parser errors (malformed JSON, payload too large)
  const httpErr = err as { type?: string } | null;
  if (httpErr?.type === 'entity.parse.failed') {
    sendError(res, { statusCode: 400, code: 'BAD_REQUEST', message: 'Malformed JSON body', requestId });
    return;
  }
  if (httpErr?.type === 'entity.too.large') {
    sendError(res, { statusCode: 413, code: 'PAYLOAD_TOO_LARGE', message: 'Request body too large', requestId });
    return;
  }

  log.error({ err }, 'Unhandled error');
  sendError(res, {
    statusCode: 500,
    code: 'INTERNAL_ERROR',
    message: 'Internal server error',
    // Never expose stack traces in production (or test).
    details: env.isProduction || env.isTest ? [] : [{ stack: err instanceof Error ? err.stack : String(err) }],
    requestId,
  });
};
