import type { Request, Response } from 'express';
import { z } from 'zod';
import type { ApiErrorBody, ApiSuccessBody, PaginationMeta } from '../types/api.types';

/** pino-http assigns req.id; we read it defensively so this file has no hard dependency on its typings. */
export function getRequestId(req: Request): string | undefined {
  const id = (req as unknown as { id?: unknown }).id;
  return id === undefined || id === null ? undefined : String(id);
}

export interface SuccessOptions {
  message?: string;
  statusCode?: number;
  meta?: PaginationMeta | Record<string, unknown> | null;
}

export function sendSuccess<T>(res: Response, data: T, options: SuccessOptions = {}): Response {
  const body: ApiSuccessBody<T> = {
    success: true,
    message: options.message ?? 'Request completed successfully',
    data,
    meta: options.meta ?? null,
  };
  return res.status(options.statusCode ?? 200).json(body);
}

export interface ErrorOptions {
  statusCode: number;
  code: string;
  message?: string;
  details?: unknown[];
  requestId?: string;
}

export function sendError(res: Response, options: ErrorOptions): Response {
  const body: ApiErrorBody = {
    success: false,
    message: options.message ?? 'An error occurred',
    error: { code: options.code, details: options.details ?? [] },
    ...(options.requestId ? { requestId: options.requestId } : {}),
  };
  return res.status(options.statusCode).json(body);
}

// ---- Pagination helpers (reusable by every module) ----

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

export type PaginationQuery = z.infer<typeof paginationQuerySchema>;

export function buildPaginationMeta(page: number, pageSize: number, total: number): PaginationMeta {
  return { page, pageSize, total, totalPages: Math.max(1, Math.ceil(total / pageSize)) };
}

export function paginationArgs(q: PaginationQuery): { skip: number; take: number } {
  return { skip: (q.page - 1) * q.pageSize, take: q.pageSize };
}
