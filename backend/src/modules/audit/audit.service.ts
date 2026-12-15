import type { Prisma } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '../../config/database';
import { buildPaginationMeta, paginationArgs, paginationQuerySchema } from '../../utils/apiResponse';

export const auditListQuerySchema = paginationQuerySchema.extend({
  action: z.string().trim().min(1).max(100).optional(),
  entityType: z.string().trim().min(1).max(100).optional(),
  entityId: z.string().trim().min(1).max(200).optional(),
  actorId: z.string().uuid().optional(),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
});

export type AuditListQuery = z.infer<typeof auditListQuerySchema>;

/** Read-only. Audit rows are append-only: there is intentionally no update/delete here. */
export async function listAuditLogs(q: AuditListQuery) {
  const where: Prisma.AuditLogWhereInput = {
    ...(q.action ? { action: q.action } : {}),
    ...(q.entityType ? { entityType: q.entityType } : {}),
    ...(q.entityId ? { entityId: q.entityId } : {}),
    ...(q.actorId ? { actorId: q.actorId } : {}),
    ...(q.from || q.to ? { createdAt: { ...(q.from ? { gte: q.from } : {}), ...(q.to ? { lte: q.to } : {}) } } : {}),
  };

  const [items, total] = await Promise.all([
    prisma.auditLog.findMany({ where, orderBy: { createdAt: 'desc' }, ...paginationArgs(q) }),
    prisma.auditLog.count({ where }),
  ]);

  return { items, meta: buildPaginationMeta(q.page, q.pageSize, total) };
}
