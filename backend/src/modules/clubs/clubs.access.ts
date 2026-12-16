import type { Prisma } from '@prisma/client';
import { prisma } from '../../db/client';
import type { AuthUser } from '../../types/api.types';
import { ApiError } from '../../utils/errors';

type Db = Prisma.TransactionClient;

export async function isOfficerOfClub(userId: string, clubId: string, db: Db = prisma): Promise<boolean> {
  const row = await db.clubOfficer.findUnique({
    where: { clubId_userId: { clubId, userId } },
    select: { id: true },
  });
  return row !== null;
}

/** Ids of the clubs a user is an executive officer of. */
export async function officerClubIds(userId: string, db: Db = prisma): Promise<string[]> {
  const rows = await db.clubOfficer.findMany({ where: { userId }, select: { clubId: true } });
  return rows.map((r) => r.clubId);
}

/**
 * Club-scoped permission: admins may manage any club; officers only a club they are
 * assigned to (a ClubOfficer row). Throws 404 if the club does not exist, 403 otherwise.
 * Runs AFTER `authenticate` (needs req.user).
 */
export async function assertCanManageClub(user: AuthUser, clubId: string, db: Db = prisma) {
  const club = await db.club.findUnique({ where: { id: clubId } });
  if (!club) throw ApiError.notFound('Club not found');
  if (user.role === 'admin') return club;
  if (user.role !== 'officer' || !(await isOfficerOfClub(user.id, clubId, db))) {
    throw ApiError.forbidden('You are not an officer of this club');
  }
  return club;
}

/**
 * Shared guard for OTHER modules (memberships, events).
 * A suspended club must not accept new memberships or publish new events:
 *
 *   import { assertClubNotSuspended } from '../clubs/clubs.access';
 *   await assertClubNotSuspended(clubId);          // in join-request / event-publish services
 *
 * Throws 404 if the club does not exist, 409 CLUB_SUSPENDED if it is suspended.
 */
export async function assertClubNotSuspended(clubId: string, db: Db = prisma): Promise<void> {
  const club = await db.club.findUnique({ where: { id: clubId }, select: { status: true } });
  if (!club) throw ApiError.notFound('Club not found');
  if (club.status === 'Suspended') {
    throw new ApiError(409, 'CLUB_SUSPENDED', 'This club is suspended and cannot perform this action');
  }
}

/**
 * Read access to one club. Admins see everything; everyone else sees Active clubs plus
 * clubs they officer. Hidden clubs return 404 so their existence is not revealed.
 */
export async function getVisibleClubOrThrow(user: AuthUser, id: string, db: Db = prisma) {
  const club = await db.club.findUnique({ where: { id } });
  if (!club) throw ApiError.notFound('Club not found');
  if (user.role !== 'admin' && club.status !== 'Active' && !(await isOfficerOfClub(user.id, id, db))) {
    throw ApiError.notFound('Club not found');
  }
  return club;
}
