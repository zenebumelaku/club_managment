import { prisma } from '../../config/database';
import { buildPaginationMeta, paginationArgs, type PaginationQuery } from '../../utils/apiResponse';
import { auditContext, recordAudit } from '../../utils/audit';
import { ApiError } from '../../utils/errors';
import type { CreateAcademicYearInput, UpdateAcademicYearInput } from './academicYears.schema';

type Ctx = ReturnType<typeof auditContext>;

const toDate = (v: string) => new Date(`${v}T00:00:00Z`);
const toDateOnly = (d: Date) => d.toISOString().slice(0, 10);

export async function listAcademicYears(q: PaginationQuery) {
  const [items, total] = await Promise.all([
    prisma.academicYear.findMany({ orderBy: { startDate: 'desc' }, ...paginationArgs(q) }),
    prisma.academicYear.count(),
  ]);
  return { items, meta: buildPaginationMeta(q.page, q.pageSize, total) };
}

export async function getActiveAcademicYear() {
  const year = await prisma.academicYear.findFirst({ where: { isActive: true } });
  if (!year) throw ApiError.notFound('No active academic year is set');
  return year;
}

export async function createAcademicYear(input: CreateAcademicYearInput, ctx: Ctx) {
  return prisma.$transaction(async (tx) => {
    const exists = await tx.academicYear.findUnique({ where: { name: input.name }, select: { id: true } });
    if (exists) throw ApiError.conflict('An academic year with this name already exists');

    const year = await tx.academicYear.create({
      data: {
        name: input.name,
        startDate: toDate(input.startDate),
        endDate: toDate(input.endDate),
        createdById: ctx.actorId ?? null,
        updatedById: ctx.actorId ?? null,
      },
    });

    await recordAudit(
      {
        ...ctx,
        action: 'academic_year.create',
        entityType: 'AcademicYear',
        entityId: year.id,
        metadata: { name: year.name, startDate: input.startDate, endDate: input.endDate },
      },
      tx,
    );
    return year;
  });
}

export async function updateAcademicYear(id: string, input: UpdateAcademicYearInput, ctx: Ctx) {
  return prisma.$transaction(async (tx) => {
    const existing = await tx.academicYear.findUnique({ where: { id } });
    if (!existing) throw ApiError.notFound('Academic year not found');

    const startDate = input.startDate ?? toDateOnly(existing.startDate);
    const endDate = input.endDate ?? toDateOnly(existing.endDate);
    if (endDate <= startDate) {
      throw ApiError.validation('Validation failed', [
        { location: 'body', path: 'endDate', message: 'endDate must be after startDate' },
      ]);
    }

    if (input.name && input.name !== existing.name) {
      const clash = await tx.academicYear.findUnique({ where: { name: input.name }, select: { id: true } });
      if (clash) throw ApiError.conflict('An academic year with this name already exists');
    }

    const updated = await tx.academicYear.update({
      where: { id },
      data: {
        ...(input.name ? { name: input.name } : {}),
        startDate: toDate(startDate),
        endDate: toDate(endDate),
        updatedById: ctx.actorId ?? null,
      },
    });

    await recordAudit(
      {
        ...ctx,
        action: 'academic_year.update',
        entityType: 'AcademicYear',
        entityId: id,
        metadata: {
          before: { name: existing.name, startDate: toDateOnly(existing.startDate), endDate: toDateOnly(existing.endDate) },
          after: { name: updated.name, startDate, endDate },
        },
      },
      tx,
    );
    return updated;
  });
}

/**
 * Makes `id` the single active academic year. Deactivates the previous one first, inside the
 * same transaction. The partial unique index "AcademicYear_single_active_idx" is the DB-level
 * guarantee: if two activations race, one fails with P2002 (mapped to 409 by errorHandler).
 */
export async function activateAcademicYear(id: string, ctx: Ctx) {
  return prisma.$transaction(async (tx) => {
    const year = await tx.academicYear.findUnique({ where: { id } });
    if (!year) throw ApiError.notFound('Academic year not found');
    if (year.isActive) return year; // already active: idempotent no-op

    const previous = await tx.academicYear.findFirst({
      where: { isActive: true },
      select: { id: true, name: true },
    });
    if (previous) {
      await tx.academicYear.update({
        where: { id: previous.id },
        data: { isActive: false, updatedById: ctx.actorId ?? null },
      });
    }

    const activated = await tx.academicYear.update({
      where: { id },
      data: { isActive: true, updatedById: ctx.actorId ?? null },
    });

    await recordAudit(
      {
        ...ctx,
        action: 'academic_year.activate',
        entityType: 'AcademicYear',
        entityId: id,
        metadata: { name: activated.name, previousActiveId: previous?.id ?? null, previousActiveName: previous?.name ?? null },
      },
      tx,
    );
    return activated;
  });
}
