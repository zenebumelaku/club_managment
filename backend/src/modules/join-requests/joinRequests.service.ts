import type { Prisma } from '@prisma/client';
import { prisma } from '../../db/client';
import type { AuthUser } from '../../types/api.types';
import { buildPaginationMeta, paginationArgs } from '../../utils/apiResponse';
import { recordActivity, recordAudit, type AuditEntry } from '../../utils/audit';
import { ApiError } from '../../utils/errors';
import { assertCanManageClub, assertClubNotSuspended, isOfficerOfClub } from '../clubs/clubs.access';
import { joinRequestInclude, serializeJoinRequest } from './joinRequests.mappers';
import type {
  CreateJoinRequestInput,
  DecideJoinRequestInput,
  ListJoinRequestsQuery,
  ListMyJoinRequestsQuery,
} from './joinRequests.validation';

type AuditContext = Pick<AuditEntry, 'actorId' | 'actorRole' | 'requestId'>;

/**
 * Submits a student's request to join a club.
 * Prevents duplicate pending requests, already-active memberships, and requests for suspended/non-active clubs.
 */
export async function createJoinRequest(
  user: AuthUser,
  clubId: string,
  input: CreateJoinRequestInput,
  ctx: AuditContext,
) {
  return prisma.$transaction(async (tx) => {
    await assertClubNotSuspended(clubId, tx);

    const club = await tx.club.findUnique({
      where: { id: clubId },
      select: { id: true, name: true, status: true },
    });
    if (!club) throw ApiError.notFound('Club not found');
    if (club.status !== 'Active') {
      throw new ApiError(409, 'CLUB_NOT_ACTIVE', 'This club is not currently active and cannot accept join requests');
    }

    const applicant = await tx.user.findUnique({
      where: { id: user.id },
      select: { id: true, status: true },
    });
    if (!applicant || applicant.status !== 'Active') {
      throw new ApiError(403, 'ACCOUNT_INACTIVE', 'Only active students can request club membership');
    }

    const existingMember = await tx.clubMember.findUnique({
      where: { clubId_userId: { clubId, userId: user.id } },
      select: { id: true, status: true },
    });
    if (existingMember && existingMember.status !== 'Inactive') {
      throw ApiError.conflict('You are already a member of this club');
    }

    const existingPending = await tx.joinRequest.findFirst({
      where: { clubId, userId: user.id, status: 'Pending' },
      select: { id: true },
    });
    if (existingPending) {
      throw ApiError.conflict('You already have a pending join request for this club');
    }

    const created = await tx.joinRequest.create({
      data: {
        clubId,
        userId: user.id,
        year: input.year ?? 'Year 1',
        note: input.note ?? null,
      },
      include: joinRequestInclude,
    });

    const auditEntry: AuditEntry = {
      ...ctx,
      action: 'join_request.create',
      entityType: 'JoinRequest',
      entityId: created.id,
      metadata: { clubId, clubName: club.name },
    };
    await recordAudit(auditEntry, tx);
    await recordActivity(auditEntry, tx);

    return serializeJoinRequest(created);
  });
}

/**
 * Lists join requests for a club. Accessible to the club's officers and admins.
 * Defaults to Pending requests unless another status (or 'all') is requested.
 */
export async function listClubJoinRequests(user: AuthUser, clubId: string, query: ListJoinRequestsQuery) {
  await assertCanManageClub(user, clubId);

  const search = query.search?.trim();
  const where: Prisma.JoinRequestWhereInput = {
    clubId,
    ...(query.status !== 'all' ? { status: query.status } : {}),
    ...(search
      ? {
          user: {
            OR: [
              { name: { contains: search, mode: 'insensitive' } },
              { identifier: { contains: search, mode: 'insensitive' } },
              { department: { contains: search, mode: 'insensitive' } },
            ],
          },
        }
      : {}),
  };

  const [items, total] = await Promise.all([
    prisma.joinRequest.findMany({
      where,
      include: joinRequestInclude,
      orderBy: [{ createdAt: 'desc' }],
      ...paginationArgs(query),
    }),
    prisma.joinRequest.count({ where }),
  ]);

  return {
    items: items.map(serializeJoinRequest),
    meta: buildPaginationMeta(query.page, query.pageSize, total),
  };
}

/** Lists the authenticated student's own join requests. */
export async function listMyJoinRequests(user: AuthUser, query: ListMyJoinRequestsQuery) {
  const where: Prisma.JoinRequestWhereInput = {
    userId: user.id,
    ...(query.status ? { status: query.status } : {}),
  };

  const [items, total] = await Promise.all([
    prisma.joinRequest.findMany({
      where,
      include: joinRequestInclude,
      orderBy: [{ createdAt: 'desc' }],
      ...paginationArgs(query),
    }),
    prisma.joinRequest.count({ where }),
  ]);

  return {
    items: items.map(serializeJoinRequest),
    meta: buildPaginationMeta(query.page, query.pageSize, total),
  };
}

/**
 * Approves or rejects a pending join request inside a single transaction.
 * Only an assigned officer of that club may decide; approving creates/reactivates
 * the ClubMember record and increments the club's memberCount.
 */
export async function decideJoinRequest(
  user: AuthUser,
  id: string,
  input: DecideJoinRequestInput,
  ctx: AuditContext,
) {
  return prisma.$transaction(async (tx) => {
    const existing = await tx.joinRequest.findUnique({
      where: { id },
      include: joinRequestInclude,
    });
    if (!existing) throw ApiError.notFound('Join request not found');

    if (user.role !== 'officer' || !(await isOfficerOfClub(user.id, existing.clubId, tx))) {
      throw ApiError.forbidden('You are not an officer of this club');
    }

    if (input.decision === 'Approved') {
      await assertClubNotSuspended(existing.clubId, tx);
      if (existing.club.status !== 'Active') {
        throw new ApiError(409, 'CLUB_NOT_ACTIVE', 'This club is not currently active and cannot approve memberships');
      }
      if (existing.user.status !== 'Active') {
        throw new ApiError(409, 'ACCOUNT_INACTIVE', 'Cannot approve a join request for an inactive student account');
      }
    }

    // Atomic claim prevents concurrent double-approvals from incrementing memberCount twice.
    const claimed = await tx.joinRequest.updateMany({
      where: { id, status: 'Pending' },
      data: {
        status: input.decision,
        decisionNote: input.note ?? null,
        decidedById: user.id,
        decidedAt: new Date(),
      },
    });
    if (claimed.count === 0) {
      throw ApiError.conflict('Join request has already been decided');
    }

    let memberId: string | null = null;
    if (input.decision === 'Approved') {
      const existingMember = await tx.clubMember.findUnique({
        where: { clubId_userId: { clubId: existing.clubId, userId: existing.userId } },
        select: { id: true, status: true },
      });

      if (!existingMember) {
        const createdMember = await tx.clubMember.create({
          data: {
            clubId: existing.clubId,
            userId: existing.userId,
            year: existing.year,
            status: 'Active',
          },
          select: { id: true },
        });
        memberId = createdMember.id;
      } else if (existingMember.status === 'Inactive') {
        const reactivated = await tx.clubMember.update({
          where: { id: existingMember.id },
          data: {
            status: 'Active',
            year: existing.year,
            joinedAt: new Date(),
            deactivatedAt: null,
            deactivatedById: null,
          },
          select: { id: true },
        });
        memberId = reactivated.id;
      } else {
        throw ApiError.conflict('Student is already an active member of this club');
      }

      await tx.club.update({
        where: { id: existing.clubId },
        data: { memberCount: { increment: 1 } },
      });
    }

    const updated = await tx.joinRequest.findUniqueOrThrow({
      where: { id },
      include: joinRequestInclude,
    });

    const auditEntry: AuditEntry = {
      ...ctx,
      action: input.decision === 'Approved' ? 'join_request.approve' : 'join_request.reject',
      entityType: 'JoinRequest',
      entityId: id,
      metadata: {
        clubId: existing.clubId,
        applicantId: existing.userId,
        decision: input.decision,
        memberId,
      },
    };
    await recordAudit(auditEntry, tx);
    await recordActivity(auditEntry, tx);

    return {
      ...serializeJoinRequest(updated),
      ...(memberId ? { memberId } : {}),
    };
  });
}
