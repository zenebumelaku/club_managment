import type { Prisma, UserRole } from '@prisma/client';
import type { Request } from 'express';
import { prisma } from '../config/database';
import { getRequestId } from './apiResponse';

const SENSITIVE_KEY = /password|passwordhash|token|secret|authorization|cookie|jwt/i;
const MAX_DEPTH = 6;

function clean(value: unknown, depth: number): unknown {
  if (value === null || value === undefined) return null;
  if (depth > MAX_DEPTH) return '[truncated]';
  if (value instanceof Date) return value.toISOString();
  if (typeof value === 'bigint') return value.toString();
  if (Array.isArray(value)) return value.map((v) => clean(v, depth + 1));
  if (typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v === undefined) continue;
      out[k] = SENSITIVE_KEY.test(k) ? '[REDACTED]' : clean(v, depth + 1);
    }
    return out;
  }
  return value;
}

/** Strips anything that looks like a secret before it is persisted. */
export function sanitizeMetadata(metadata: Record<string, unknown> | undefined): Prisma.InputJsonValue {
  return (clean(metadata ?? {}, 0) ?? {}) as Prisma.InputJsonValue;
}

export interface AuditEntry {
  actorId?: string | null;
  actorRole?: UserRole | null;
  action: string; // e.g. "academic_year.activate"
  entityType: string; // e.g. "AcademicYear"
  entityId?: string | null;
  metadata?: Record<string, unknown>;
  requestId?: string | null;
}

type Db = Prisma.TransactionClient;

function toData(entry: AuditEntry) {
  return {
    actorId: entry.actorId ?? null,
    actorRole: entry.actorRole ?? null,
    action: entry.action,
    entityType: entry.entityType,
    entityId: entry.entityId ?? null,
    metadata: sanitizeMetadata(entry.metadata),
    requestId: entry.requestId ?? null,
  };
}

/**
 * Append-only audit record. Pass a transaction client (`tx`) as the second argument
 * to make the audit row commit/rollback together with the change it describes.
 */
export async function recordAudit(entry: AuditEntry, db: Db = prisma): Promise<void> {
  await db.auditLog.create({ data: toData(entry) });
}

/** Append-only activity record (user-facing activity feed). Same shape as recordAudit. */
export async function recordActivity(entry: AuditEntry, db: Db = prisma): Promise<void> {
  await db.activityLog.create({ data: toData(entry) });
}

/** Convenience: actor + request id pulled from an authenticated request. */
export function auditContext(req: Request): Pick<AuditEntry, 'actorId' | 'actorRole' | 'requestId'> {
  return {
    actorId: req.user?.id ?? null,
    actorRole: req.user?.role ?? null,
    requestId: getRequestId(req) ?? null,
  };
}
