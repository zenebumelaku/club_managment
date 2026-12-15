import { randomUUID } from 'crypto';
import type { Prisma, RegistrarSyncWarning, SyncActionLabel, SyncWarningType } from '@prisma/client';
import { prisma } from '../../config/database';
import { buildPaginationMeta, paginationArgs, type PaginationQuery } from '../../utils/apiResponse';
import { auditContext, recordAudit } from '../../utils/audit';
import { ApiError } from '../../utils/errors';
import { CsvRegistrarProvider } from './csvProvider';
import {
  RegistrarProviderError,
  type RegistrarProvider,
  type RegistrarStudent,
  type ResolveWarningInput,
  type RunSyncInput,
  type WarningsQuery,
} from './registrar.schema';

type Ctx = ReturnType<typeof auditContext>;

// ---------------------------------------------------------------------------
// Provider registry. To plug in a real registrar integration: implement
// RegistrarProvider, add it here, and extend the `source` enum in registrar.schema.ts.
// ---------------------------------------------------------------------------
const providers: Record<string, () => RegistrarProvider> = {
  csv: () => new CsvRegistrarProvider(),
};

function getProvider(source: string): RegistrarProvider {
  const factory = providers[source];
  if (!factory) throw ApiError.badRequest(`Unknown registrar source: ${source}`);
  return factory();
}

// ---------------------------------------------------------------------------
// Comparison
// ---------------------------------------------------------------------------
interface UserSnapshot {
  id: string;
  identifier: string;
  department: string;
  status: 'Active' | 'Inactive';
}

interface Finding {
  student: RegistrarStudent;
  userId: string | null;
  type: SyncWarningType;
  issue: string;
  actionLabel: SyncActionLabel;
}

const norm = (s: string) => s.trim().replace(/\s+/g, ' ').toLowerCase();

function evaluate(student: RegistrarStudent, user: UserSnapshot | undefined): Finding[] {
  const base = { student, userId: user?.id ?? null };

  if (!user) {
    return [
      {
        ...base,
        type: 'MISSING_STUDENT',
        issue: `Student ${student.studentId} exists in the Registrar but has no UniSphere account.`,
        actionLabel: 'UpdateRecord',
      },
    ];
  }

  const findings: Finding[] = [];

  if (norm(user.department) !== norm(student.department)) {
    findings.push({
      ...base,
      type: 'DEPARTMENT_MISMATCH',
      issue: `Department mismatch: Registrar shows ${student.department}, profile shows ${user.department}.`,
      actionLabel: 'UpdateRecord',
    });
  }
  if (student.status === 'Graduated' && user.status === 'Active') {
    findings.push({
      ...base,
      type: 'GRADUATED_ACTIVE',
      issue: 'Marked as Graduated in AAU Registrar but still active in UniSphere.',
      actionLabel: 'Deactivate',
    });
  }
  if (student.status === 'Withdrawn' && user.status === 'Active') {
    findings.push({
      ...base,
      type: 'WITHDRAWN_ACTIVE',
      issue: 'Academic withdrawal recorded in Registrar but the account is still active in UniSphere.',
      actionLabel: 'Deactivate',
    });
  }
  return findings;
}

/** DB enum value "UpdateRecord" is shown to clients as the frontend label "Update Record". */
function presentWarning<T extends Pick<RegistrarSyncWarning, 'actionLabel'>>(w: T) {
  return { ...w, actionLabel: w.actionLabel === 'UpdateRecord' ? 'Update Record' : w.actionLabel };
}

// ---------------------------------------------------------------------------
// Sync
// ---------------------------------------------------------------------------

/**
 * Dry run: compares and returns what WOULD be flagged. Stores only a job summary row + audit entry.
 * Real run: additionally persists the registrar records and warnings (skipping warnings that are
 * already open for the same student + type). Neither mode ever changes a User: deactivation or
 * record updates happen only when an admin explicitly resolves a warning as "Applied".
 */
export async function runSync(input: RunSyncInput, ctx: Ctx) {
  const source = input.source ?? 'csv';
  const provider = getProvider(source);

  const job = await prisma.registrarSyncJob.create({
    data: { source, dryRun: input.dryRun, triggeredById: ctx.actorId ?? null },
  });

  try {
    const students = await provider.fetchStudents();

    const users = await prisma.user.findMany({
      where: { identifier: { in: students.map((s) => s.studentId) } },
      select: { id: true, identifier: true, department: true, status: true },
    });
    const byIdentifier = new Map<string, UserSnapshot>(users.map((u) => [u.identifier, u]));

    const findings = students.flatMap((s) => evaluate(s, byIdentifier.get(s.studentId)));

    const open = await prisma.registrarSyncWarning.findMany({
      where: { resolved: false, studentId: { in: students.map((s) => s.studentId) } },
      select: { studentId: true, type: true },
    });
    const openKeys = new Set(open.map((w) => `${w.studentId}|${w.type}`));
    const isOpen = (f: Finding) => openKeys.has(`${f.student.studentId}|${f.type}`);
    const fresh = findings.filter((f) => !isOpen(f));

    return await prisma.$transaction(
      async (tx) => {
        let warnings: unknown[];

        if (input.dryRun) {
          warnings = findings.map((f) => ({
            studentId: f.student.studentId,
            studentName: f.student.fullName,
            type: f.type,
            issue: f.issue,
            ...presentWarning({ actionLabel: f.actionLabel }),
            alreadyOpen: isOpen(f),
          }));
        } else {
          const recordIds = new Map<string, string>();
          await tx.registrarSyncRecord.createMany({
            data: students.map((s) => {
              const id = randomUUID();
              recordIds.set(s.studentId, id);
              return {
                id,
                jobId: job.id,
                studentId: s.studentId,
                fullName: s.fullName,
                department: s.department,
                email: s.email,
                registrarStatus: s.status,
                matchedUserId: byIdentifier.get(s.studentId)?.id ?? null,
              };
            }),
          });
          await tx.registrarSyncWarning.createMany({
            data: fresh.map((f) => ({
              jobId: job.id,
              recordId: recordIds.get(f.student.studentId) ?? null,
              studentId: f.student.studentId,
              studentName: f.student.fullName,
              type: f.type,
              issue: f.issue,
              actionLabel: f.actionLabel,
            })),
          });
          const created = await tx.registrarSyncWarning.findMany({
            where: { jobId: job.id },
            orderBy: { createdAt: 'asc' },
          });
          warnings = created.map(presentWarning);
        }

        const warningCount = input.dryRun ? findings.length : fresh.length;
        const completed = await tx.registrarSyncJob.update({
          where: { id: job.id },
          data: { status: 'Completed', completedAt: new Date(), totalRecords: students.length, warningCount },
        });

        await recordAudit(
          {
            ...ctx,
            action: input.dryRun ? 'registrar.sync.dry_run' : 'registrar.sync.run',
            entityType: 'RegistrarSyncJob',
            entityId: job.id,
            metadata: {
              source,
              dryRun: input.dryRun,
              totalRecords: students.length,
              warningsFound: findings.length,
              warningsCreated: input.dryRun ? 0 : fresh.length,
              skippedAlreadyOpen: findings.length - fresh.length,
            },
          },
          tx,
        );

        return {
          job: completed,
          summary: {
            totalRecords: students.length,
            warningsFound: findings.length,
            warningsCreated: input.dryRun ? 0 : fresh.length,
            skippedAlreadyOpen: findings.length - fresh.length,
          },
          warnings,
        };
      },
      { timeout: 60_000 },
    );
  } catch (err) {
    const message = err instanceof RegistrarProviderError ? err.message : 'Unexpected error during sync';
    await prisma.registrarSyncJob
      .update({ where: { id: job.id }, data: { status: 'Failed', completedAt: new Date(), errorMessage: message.slice(0, 500) } })
      .catch(() => undefined);
    await recordAudit({
      ...ctx,
      action: 'registrar.sync.failed',
      entityType: 'RegistrarSyncJob',
      entityId: job.id,
      metadata: { source, dryRun: input.dryRun, error: message.slice(0, 500) },
    }).catch(() => undefined);

    if (err instanceof ApiError) throw err;
    if (err instanceof RegistrarProviderError) {
      throw new ApiError(502, 'REGISTRAR_SYNC_FAILED', 'Registrar sync failed', [message]);
    }
    throw err;
  }
}

// ---------------------------------------------------------------------------
// Reads
// ---------------------------------------------------------------------------

export async function getSyncStatus() {
  const [lastJob, lastCompletedRun, openWarnings] = await Promise.all([
    prisma.registrarSyncJob.findFirst({ orderBy: { createdAt: 'desc' } }),
    prisma.registrarSyncJob.findFirst({
      where: { dryRun: false, status: 'Completed' },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.registrarSyncWarning.count({ where: { resolved: false } }),
  ]);
  return { availableSources: Object.keys(providers), lastJob, lastCompletedRun, openWarnings };
}

export async function getSyncHistory(q: PaginationQuery) {
  const [items, total] = await Promise.all([
    prisma.registrarSyncJob.findMany({
      orderBy: { createdAt: 'desc' },
      include: { triggeredBy: { select: { id: true, name: true, role: true } } },
      ...paginationArgs(q),
    }),
    prisma.registrarSyncJob.count(),
  ]);
  return { items, meta: buildPaginationMeta(q.page, q.pageSize, total) };
}

export async function listWarnings(q: WarningsQuery) {
  const where: Prisma.RegistrarSyncWarningWhereInput = {
    ...(q.resolved !== undefined ? { resolved: q.resolved } : {}),
    ...(q.jobId ? { jobId: q.jobId } : {}),
    ...(q.studentId ? { studentId: q.studentId } : {}),
  };
  const [items, total] = await Promise.all([
    prisma.registrarSyncWarning.findMany({ where, orderBy: { createdAt: 'desc' }, ...paginationArgs(q) }),
    prisma.registrarSyncWarning.count({ where }),
  ]);
  return { items: items.map(presentWarning), meta: buildPaginationMeta(q.page, q.pageSize, total) };
}

// ---------------------------------------------------------------------------
// Resolution (always an explicit admin decision)
// ---------------------------------------------------------------------------

export async function resolveWarning(id: string, input: ResolveWarningInput, ctx: Ctx) {
  return prisma.$transaction(async (tx) => {
    const warning = await tx.registrarSyncWarning.findUnique({ where: { id }, include: { record: true } });
    if (!warning) throw ApiError.notFound('Warning not found');
    if (warning.resolved) throw ApiError.conflict('Warning is already resolved');

    const effects: Record<string, unknown> = {};

    if (input.resolution === 'Applied') {
      if (warning.type === 'MISSING_STUDENT') {
        throw ApiError.badRequest(
          'No local user exists for this student. Dismiss the warning, or create the user first and re-run the sync.',
        );
      }
      const user = await tx.user.findUnique({ where: { identifier: warning.studentId } });
      if (!user) throw ApiError.notFound('The local user for this warning no longer exists');

      if (warning.actionLabel === 'Deactivate') {
        if (user.role === 'admin') {
          throw ApiError.badRequest('Admin accounts cannot be deactivated through registrar warnings');
        }
        await tx.user.update({ where: { id: user.id }, data: { status: 'Inactive' } }); // soft only, never delete
        effects.userDeactivated = user.id;
      } else {
        if (!warning.record) throw ApiError.badRequest('The registrar record for this warning is no longer available');
        await tx.user.update({ where: { id: user.id }, data: { department: warning.record.department } });
        effects.departmentUpdated = { userId: user.id, from: user.department, to: warning.record.department };
      }
    }

    const updated = await tx.registrarSyncWarning.update({
      where: { id },
      data: {
        resolved: true,
        resolution: input.resolution,
        resolutionNote: input.note ?? null,
        resolvedAt: new Date(),
        resolvedById: ctx.actorId ?? null,
      },
    });

    await recordAudit(
      {
        ...ctx,
        action: 'registrar.warning.resolve',
        entityType: 'RegistrarSyncWarning',
        entityId: id,
        metadata: {
          resolution: input.resolution,
          type: warning.type,
          studentId: warning.studentId,
          note: input.note ?? null,
          effects,
        },
      },
      tx,
    );

    return presentWarning(updated);
  });
}
