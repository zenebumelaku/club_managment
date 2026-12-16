import type { Prisma } from '@prisma/client';
import { prisma } from '../../db/client';
import type { AuthUser } from '../../types/api.types';
import { buildPaginationMeta, paginationArgs } from '../../utils/apiResponse';
import { ApiError } from '../../utils/errors';
import { recordAudit, type AuditEntry } from '../../utils/audit';
import { assertCanManageClub, officerClubIds } from './clubs.access';
import type { CreateRenewalInput, DecisionInput, ListRenewalsQuery } from './clubs.validation';

type AuditContext = Pick<AuditEntry, 'actorId' | 'actorRole' | 'requestId'>;

const include = {
  club: { select: { id: true, name: true, status: true } },
  academicYear: { select: { id: true, name: true } },
} satisfies Prisma.ClubRenewalInclude;
type RenewalRow = Prisma.ClubRenewalGetPayload<{ include: typeof include }>;

function serialize(r: RenewalRow) {
  return {
    id: r.id,
    clubId: r.clubId,
    clubName: r.club.name,
    academicYearId: r.academicYearId,
    academicYear: r.academicYear.name,
    note: r.note,
    status: r.status,
    decisionNote: r.decisionNote,
    decidedAt: r.decidedAt,
    submittedOn: r.createdAt,
  };
}

/** Officer of the club submits a renewal for an academic year (default: the active one). */
export async function createRenewal(user: AuthUser, input: CreateRenewalInput, ctx: AuditContext) {
  return prisma.$transaction(async (tx) => {
    const club = await assertCanManageClub(user, input.clubId, tx);
    if (club.status === 'Suspended') {
      throw new ApiError(409, 'CLUB_SUSPENDED', 'A suspended club cannot request renewal; contact the Dean of Students Office');
    }

    const year = input.academicYearId
      ? await tx.academicYear.findUnique({ where: { id: input.academicYearId } })
      : await tx.academicYear.findFirst({ where: { isActive: true } });
    if (!year) {
      throw input.academicYearId
        ? ApiError.notFound('Academic year not found')
        : ApiError.conflict('There is no active academic year');
    }

    // Respect the admin switch from the academic-years module (setting "clubRenewalOpen").
    const setting = await tx.academicYearSetting.findUnique({
      where: { academicYearId_key: { academicYearId: year.id, key: 'clubRenewalOpen' } },
    });
    if (setting && setting.value === false) {
      throw new ApiError(409, 'RENEWAL_CLOSED', `Club renewal is closed for ${year.name}`);
    }

    const prior = await tx.clubRenewal.findFirst({
      where: { clubId: club.id, academicYearId: year.id, status: { in: ['Pending', 'Approved'] } },
      select: { status: true },
    });
    if (prior) throw ApiError.conflict(`A renewal for ${year.name} is already ${prior.status.toLowerCase()}`);

    const renewal = await tx.clubRenewal.create({
      data: { clubId: club.id, academicYearId: year.id, note: input.note, requestedById: user.id },
      include,
    });
    if (club.status === 'Active') {
      await tx.club.update({ where: { id: club.id }, data: { status: 'PendingRenewal' } });
    }
    await recordAudit(
      { ...ctx, action: 'renewal.create', entityType: 'ClubRenewal', entityId: renewal.id, metadata: { clubId: club.id, academicYear: year.name } },
      tx,
    );
    return serialize(renewal);
  });
}

/** Admins see all; officers only renewals of clubs they officer. */
export async function listRenewals(user: AuthUser, q: ListRenewalsQuery) {
  const where: Prisma.ClubRenewalWhereInput = { ...(q.status ? { status: q.status } : {}) };
  if (user.role === 'admin') {
    if (q.clubId) where.clubId = q.clubId;
  } else {
    const mine = await officerClubIds(user.id);
    where.clubId = { in: q.clubId ? mine.filter((id) => id === q.clubId) : mine };
  }
  const [total, rows] = await Promise.all([
    prisma.clubRenewal.count({ where }),
    prisma.clubRenewal.findMany({ where, include, orderBy: { createdAt: 'desc' }, ...paginationArgs(q) }),
  ]);
  return { items: rows.map(serialize), meta: buildPaginationMeta(q.page, q.pageSize, total) };
}

/**
 * Admin only (enforced by the route). Approved: a club in "Pending Renewal" becomes Active
 * (a Suspended club is NOT reactivated; only PATCH /clubs/:id/status does that).
 * Rejected: the club stays in "Pending Renewal" until it resubmits.
 */
export async function decideRenewal(id: string, input: DecisionInput, ctx: AuditContext) {
  return prisma.$transaction(async (tx) => {
    const claimed = await tx.clubRenewal.updateMany({
      where: { id, status: 'Pending' },
      data: {
        status: input.decision,
        decisionNote: input.note ?? null,
        decidedById: ctx.actorId ?? null,
        decidedAt: new Date(),
      },
    });
    if (claimed.count === 0) {
      const exists = await tx.clubRenewal.findUnique({ where: { id }, select: { id: true } });
      if (!exists) throw ApiError.notFound('Renewal request not found');
      throw ApiError.conflict('This renewal request has already been decided');
    }

    const renewal = await tx.clubRenewal.findUniqueOrThrow({ where: { id } });
    if (input.decision === 'Approved') {
      await tx.club.updateMany({ where: { id: renewal.clubId, status: 'PendingRenewal' }, data: { status: 'Active' } });
    }
    await recordAudit(
      {
        ...ctx,
        action: input.decision === 'Approved' ? 'renewal.approve' : 'renewal.reject',
        entityType: 'ClubRenewal',
        entityId: id,
        metadata: { clubId: renewal.clubId, note: input.note ?? null },
      },
      tx,
    );
    return serialize(await tx.clubRenewal.findUniqueOrThrow({ where: { id }, include }));
  });
}
