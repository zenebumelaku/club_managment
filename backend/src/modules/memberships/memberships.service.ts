import type { Prisma } from '@prisma/client';
import { prisma } from '../../db/client';
import type { AuthUser } from '../../types/api.types';
import { buildPaginationMeta, paginationArgs } from '../../utils/apiResponse';
import { recordActivity, recordAudit, type AuditEntry } from '../../utils/audit';
import { ApiError } from '../../utils/errors';
import { assertCanManageClub, assertClubNotSuspended } from '../clubs/clubs.access';
import { memberInclude, serializeMember } from './memberships.mappers';
import type {
  ListMembersQuery,
  ListMyMembershipsQuery,
  UpdateMemberStatusInput,
} from './memberships.validation';

type AuditContext = Pick<AuditEntry, 'actorId' | 'actorRole' | 'requestId'>;

/**
 * Lists, searches, and filters members of a club.
 * Accessible to the club's officers and admins.
 */
export async function listClubMembers(user: AuthUser, clubId: string, query: ListMembersQuery) {
  await assertCanManageClub(user, clubId);

  const userConditions: Prisma.UserWhereInput[] = [];
  if (query.department?.trim()) {
    userConditions.push({ department: { equals: query.department.trim(), mode: 'insensitive' } });
  }
  if (query.search?.trim()) {
    const q = query.search.trim();
    userConditions.push({
      OR: [
        { name: { contains: q, mode: 'insensitive' } },
        { identifier: { contains: q, mode: 'insensitive' } },
        { department: { contains: q, mode: 'insensitive' } },
        { email: { contains: q, mode: 'insensitive' } },
      ],
    });
  }

  const where: Prisma.ClubMemberWhereInput = {
    clubId,
    ...(query.status ? { status: query.status } : {}),
    ...(query.year?.trim() ? { year: query.year.trim() } : {}),
    ...(userConditions.length > 0 ? { user: { AND: userConditions } } : {}),
  };

  const [items, total] = await Promise.all([
    prisma.clubMember.findMany({
      where,
      include: memberInclude,
      orderBy: [{ status: 'asc' }, { joinedAt: 'desc' }],
      ...paginationArgs(query),
    }),
    prisma.clubMember.count({ where }),
  ]);

  return {
    items: items.map(serializeMember),
    meta: buildPaginationMeta(query.page, query.pageSize, total),
  };
}

/** Lists the authenticated user's own club memberships. */
export async function listMyMemberships(user: AuthUser, query: ListMyMembershipsQuery) {
  const where: Prisma.ClubMemberWhereInput = {
    userId: user.id,
    ...(query.status ? { status: query.status } : {}),
  };

  const [items, total] = await Promise.all([
    prisma.clubMember.findMany({
      where,
      include: memberInclude,
      orderBy: [{ joinedAt: 'desc' }],
      ...paginationArgs(query),
    }),
    prisma.clubMember.count({ where }),
  ]);

  return {
    items: items.map(serializeMember),
    meta: buildPaginationMeta(query.page, query.pageSize, total),
  };
}

/**
 * Activates or deactivates a club member inside a transaction and keeps Club.memberCount accurate.
 * Reactivating a member of a suspended club is blocked.
 */
export async function updateMemberStatus(
  user: AuthUser,
  id: string,
  input: UpdateMemberStatusInput,
  ctx: AuditContext,
) {
  return prisma.$transaction(async (tx) => {
    const existing = await tx.clubMember.findUnique({
      where: { id },
      include: memberInclude,
    });
    if (!existing) throw ApiError.notFound('Membership record not found');

    await assertCanManageClub(user, existing.clubId, tx);

    if (existing.status === input.status) {
      throw ApiError.conflict(`Member is already ${input.status}`);
    }

    if (input.status === 'Active') {
      await assertClubNotSuspended(existing.clubId, tx);
      if (existing.club.status !== 'Active') {
        throw new ApiError(409, 'CLUB_NOT_ACTIVE', 'This club is not currently active');
      }

      const updated = await tx.clubMember.update({
        where: { id },
        data: {
          status: 'Active',
          deactivatedAt: null,
          deactivatedById: null,
        },
        include: memberInclude,
      });

      await tx.club.update({
        where: { id: existing.clubId },
        data: { memberCount: { increment: 1 } },
      });

      const auditEntry: AuditEntry = {
        ...ctx,
        action: 'membership.activate',
        entityType: 'ClubMember',
        entityId: id,
        metadata: { clubId: existing.clubId, memberUserId: existing.userId, from: existing.status, to: 'Active' },
      };
      await recordAudit(auditEntry, tx);
      await recordActivity(auditEntry, tx);

      return serializeMember(updated);
    }

    // Deactivating (Active or Officer -> Inactive): clamp memberCount >= 0 atomically.
    const updated = await tx.clubMember.update({
      where: { id },
      data: {
        status: 'Inactive',
        deactivatedAt: new Date(),
        deactivatedById: user.id,
      },
      include: memberInclude,
    });

    await tx.$executeRaw`
      UPDATE "Club"
      SET "memberCount" = GREATEST("memberCount" - 1, 0),
          "updatedAt" = NOW()
      WHERE "id" = ${existing.clubId}::uuid
    `;

    const auditEntry: AuditEntry = {
      ...ctx,
      action: 'membership.deactivate',
      entityType: 'ClubMember',
      entityId: id,
      metadata: { clubId: existing.clubId, memberUserId: existing.userId, from: existing.status, to: 'Inactive' },
    };
    await recordAudit(auditEntry, tx);
    await recordActivity(auditEntry, tx);

    return serializeMember(updated);
  });
}

/**
 * Permanently removes an Inactive member record.
 * Active/Officer members must be deactivated first so memberCount remains accurate and non-negative.
 */
export async function removeMember(user: AuthUser, id: string, ctx: AuditContext) {
  return prisma.$transaction(async (tx) => {
    const existing = await tx.clubMember.findUnique({
      where: { id },
      include: memberInclude,
    });
    if (!existing) throw ApiError.notFound('Membership record not found');

    await assertCanManageClub(user, existing.clubId, tx);

    if (existing.status !== 'Inactive') {
      throw ApiError.conflict('Only inactive members can be removed. Deactivate the member first.');
    }

    await tx.clubMember.delete({ where: { id } });

    const auditEntry: AuditEntry = {
      ...ctx,
      action: 'membership.remove',
      entityType: 'ClubMember',
      entityId: id,
      metadata: { clubId: existing.clubId, memberUserId: existing.userId, studentId: existing.user.identifier },
    };
    await recordAudit(auditEntry, tx);
    await recordActivity(auditEntry, tx);

    return { id: existing.id, clubId: existing.clubId, removed: true };
  });
}
