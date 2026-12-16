import type { Prisma } from '@prisma/client';
import { prisma } from '../../db/client';
import type { AuthUser } from '../../types/api.types';
import { buildPaginationMeta, paginationArgs } from '../../utils/apiResponse';
import { ApiError } from '../../utils/errors';
import { recordAudit, type AuditEntry } from '../../utils/audit';
import { assertCanManageClub, getVisibleClubOrThrow, officerClubIds } from './clubs.access';
import { addOfficerTx } from './officers.service';
import {
  categoryToDb,
  categoryToLabel,
  clubStatusToDb,
  clubStatusToLabel,
  officerInclude,
  serializeClub,
} from './clubs.mappers';
import {
  ADMIN_ONLY_FIELDS,
  type ChangeStatusInput,
  type CreateClubInput,
  type ListClubsQuery,
  type UpdateClubInput,
} from './clubs.validation';

type AuditContext = Pick<AuditEntry, 'actorId' | 'actorRole' | 'requestId'>;

async function assertNameFree(name: string, excludeId?: string, db: Prisma.TransactionClient = prisma) {
  const clash = await db.club.findFirst({
    where: { name: { equals: name, mode: 'insensitive' }, ...(excludeId ? { id: { not: excludeId } } : {}) },
    select: { id: true },
  });
  if (clash) throw ApiError.conflict('A club with this name already exists');
}

/**
 * Visibility: admins see every club. Everyone else sees ACTIVE clubs, plus any club
 * they are an officer of (so officers can still manage a suspended / renewing club).
 */
async function visibilityWhere(user: AuthUser): Promise<Prisma.ClubWhereInput> {
  if (user.role === 'admin') return {};
  const mine = await officerClubIds(user.id);
  return { OR: [{ status: 'Active' }, ...(mine.length ? [{ id: { in: mine } }] : [])] };
}

export async function listClubs(user: AuthUser, q: ListClubsQuery) {
  const and: Prisma.ClubWhereInput[] = [await visibilityWhere(user)];

  if (q.search) {
    and.push({
      OR: [
        { name: { contains: q.search, mode: 'insensitive' } },
        { description: { contains: q.search, mode: 'insensitive' } },
        { campus: { contains: q.search, mode: 'insensitive' } },
      ],
    });
  }
  if (q.category) and.push({ category: categoryToDb(q.category) });
  if (q.campus) and.push({ campus: { equals: q.campus, mode: 'insensitive' } });
  if (q.status) and.push({ status: clubStatusToDb(q.status) });

  const where: Prisma.ClubWhereInput = { AND: and };
  const [total, rows, mine] = await Promise.all([
    prisma.club.count({ where }),
    prisma.club.findMany({
      where,
      orderBy: [{ [q.sortBy]: q.sortOrder }, { name: 'asc' }] as Prisma.ClubOrderByWithRelationInput[],
      ...paginationArgs(q),
    }),
    user.role === 'admin' ? Promise.resolve([] as string[]) : officerClubIds(user.id),
  ]);

  return {
    items: rows.map((c) => serializeClub(c, { canSeePrivate: user.role === 'admin' || mine.includes(c.id) })),
    meta: buildPaginationMeta(q.page, q.pageSize, total),
  };
}

export async function getClub(user: AuthUser, id: string) {
  const club = await getVisibleClubOrThrow(user, id);
  const officers = await prisma.clubOfficer.findMany({
    where: { clubId: id },
    include: officerInclude,
    orderBy: [{ isPrimary: 'desc' }, { createdAt: 'asc' }],
  });
  const canSeePrivate = user.role === 'admin' || officers.some((o) => o.userId === user.id);
  return serializeClub(club, { officers, canSeePrivate });
}

export async function createClub(input: CreateClubInput, ctx: AuditContext) {
  const { officerUserId, category, ...rest } = input;

  return prisma.$transaction(async (tx) => {
    await assertNameFree(rest.name, undefined, tx);
    const club = await tx.club.create({ data: { ...rest, category: categoryToDb(category) } });
    if (officerUserId) {
      await addOfficerTx(tx, club.id, { userId: officerUserId, role: 'President', isPrimary: true });
    }
    await recordAudit(
      { ...ctx, action: 'club.create', entityType: 'Club', entityId: club.id, metadata: { name: club.name } },
      tx,
    );
    return serializeClub(club, { canSeePrivate: true });
  });
}

export async function updateClub(user: AuthUser, id: string, input: UpdateClubInput, ctx: AuditContext) {
  return prisma.$transaction(async (tx) => {
    const existing = await assertCanManageClub(user, id, tx);

    if (user.role !== 'admin') {
      const forbidden = ADMIN_ONLY_FIELDS.filter((f) => input[f] !== undefined);
      if (forbidden.length > 0) {
        throw ApiError.forbidden(`Only an admin can change: ${forbidden.join(', ')}`);
      }
    }

    const { category, ...rest } = input;
    const data: Prisma.ClubUpdateInput = { ...rest };
    if (category) data.category = categoryToDb(category);
    if (input.name && input.name.toLowerCase() !== existing.name.toLowerCase()) {
      await assertNameFree(input.name, id, tx);
    }
    // A replaced constitution has to be re-verified by an admin.
    if (input.constitutionFile !== undefined && input.constitutionFile !== existing.constitutionFile) {
      if (input.constitutionVerified === undefined) data.constitutionVerified = false;
    }

    const club = await tx.club.update({ where: { id }, data });
    await recordAudit(
      {
        ...ctx,
        action: 'club.update',
        entityType: 'Club',
        entityId: id,
        metadata: { fields: Object.keys(input) },
      },
      tx,
    );
    return serializeClub(club, { canSeePrivate: true });
  });
}

/** Admin only (enforced by the route). Suspend or reactivate. */
export async function changeClubStatus(id: string, input: ChangeStatusInput, ctx: AuditContext) {
  return prisma.$transaction(async (tx) => {
    const club = await tx.club.findUnique({ where: { id } });
    if (!club) throw ApiError.notFound('Club not found');

    const target = clubStatusToDb(input.status);
    if (club.status === target) throw ApiError.conflict(`Club is already ${input.status}`);

    const updated = await tx.club.update({
      where: { id },
      data: {
        status: target,
        suspensionReason: target === 'Suspended' ? (input.reason ?? null) : null,
        statusChangedAt: new Date(),
        statusChangedById: ctx.actorId ?? null,
      },
    });
    await recordAudit(
      {
        ...ctx,
        action: target === 'Suspended' ? 'club.suspend' : 'club.reactivate',
        entityType: 'Club',
        entityId: id,
        metadata: { from: club.status, to: target, reason: input.reason ?? null },
      },
      tx,
    );
    return serializeClub(updated, { canSeePrivate: true });
  });
}

/** Admin only. Basic dashboard numbers. */
export async function getClubStats() {
  const [byStatus, byCategory, totals, pendingCharters, pendingRenewals, pendingReports, officers] =
    await Promise.all([
      prisma.club.groupBy({ by: ['status'], _count: { _all: true } }),
      prisma.club.groupBy({ by: ['category'], _count: { _all: true } }),
      prisma.club.aggregate({ _count: { _all: true }, _sum: { memberCount: true } }),
      prisma.clubCharter.count({ where: { status: 'Pending' } }),
      prisma.clubRenewal.count({ where: { status: 'Pending' } }),
      prisma.clubReport.count({ where: { status: 'PendingAdminReview' } }),
      prisma.clubOfficer.count(),
    ]);

  const statusCounts: Record<string, number> = { Active: 0, 'Pending Renewal': 0, Suspended: 0 };
  for (const r of byStatus) statusCounts[clubStatusToLabel(r.status)] = r._count._all;
  const categoryCounts: Record<string, number> = {};
  for (const r of byCategory) categoryCounts[categoryToLabel(r.category)] = r._count._all;

  return {
    totalClubs: totals._count._all,
    totalMembers: totals._sum.memberCount ?? 0,
    totalOfficers: officers,
    byStatus: statusCounts,
    byCategory: categoryCounts,
    pending: { charters: pendingCharters, renewals: pendingRenewals, reports: pendingReports },
  };
}
