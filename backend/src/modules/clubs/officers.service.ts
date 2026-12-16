import type { Prisma } from '@prisma/client';
import { prisma } from '../../db/client';
import type { AuthUser } from '../../types/api.types';
import { ApiError } from '../../utils/errors';
import { recordAudit, type AuditEntry } from '../../utils/audit';
import { assertCanManageClub, getVisibleClubOrThrow } from './clubs.access';
import { officerInclude, serializeOfficer } from './clubs.mappers';
import type { AddOfficerInput } from './clubs.validation';

type AuditContext = Pick<AuditEntry, 'actorId' | 'actorRole' | 'requestId'>;
type Tx = Prisma.TransactionClient;

/**
 * Adds a user as an officer of a club inside an existing transaction.
 * - target must be an Active student/officer (admins cannot be club officers)
 * - students are promoted to the `officer` role
 * - the first officer of a club is always primary; a new primary demotes the previous one
 */
export async function addOfficerTx(tx: Tx, clubId: string, input: AddOfficerInput) {
  const target = await tx.user.findUnique({
    where: { id: input.userId },
    select: { id: true, role: true, status: true },
  });
  if (!target) throw ApiError.notFound('User not found');
  if (target.status !== 'Active') throw ApiError.badRequest('Inactive users cannot be made officers');
  if (target.role === 'admin') throw ApiError.badRequest('Admins cannot be club officers');

  const existing = await tx.clubOfficer.findUnique({
    where: { clubId_userId: { clubId, userId: input.userId } },
    select: { id: true },
  });
  if (existing) throw ApiError.conflict('User is already an officer of this club');

  const count = await tx.clubOfficer.count({ where: { clubId } });
  const isPrimary = count === 0 ? true : input.isPrimary;

  if (isPrimary) {
    await tx.clubOfficer.updateMany({ where: { clubId, isPrimary: true }, data: { isPrimary: false } });
  }

  const officer = await tx.clubOfficer.create({
    data: { clubId, userId: input.userId, role: input.role, isPrimary },
    include: officerInclude,
  });

  if (target.role === 'student') {
    await tx.user.update({ where: { id: target.id }, data: { role: 'officer' } });
  }
  return officer;
}

export async function listOfficers(user: AuthUser, clubId: string) {
  await getVisibleClubOrThrow(user, clubId);
  const officers = await prisma.clubOfficer.findMany({
    where: { clubId },
    include: officerInclude,
    orderBy: [{ isPrimary: 'desc' }, { createdAt: 'asc' }],
  });
  return officers.map(serializeOfficer);
}

export async function addOfficer(user: AuthUser, clubId: string, input: AddOfficerInput, ctx: AuditContext) {
  return prisma.$transaction(async (tx) => {
    await assertCanManageClub(user, clubId, tx);
    const officer = await addOfficerTx(tx, clubId, input);
    await recordAudit(
      {
        ...ctx,
        action: 'club.officer.add',
        entityType: 'Club',
        entityId: clubId,
        metadata: { officerUserId: input.userId, role: input.role, isPrimary: officer.isPrimary },
      },
      tx,
    );
    return serializeOfficer(officer);
  });
}

export async function removeOfficer(user: AuthUser, clubId: string, officerId: string, ctx: AuditContext) {
  return prisma.$transaction(async (tx) => {
    await assertCanManageClub(user, clubId, tx);

    const officer = await tx.clubOfficer.findFirst({ where: { id: officerId, clubId } });
    if (!officer) throw ApiError.notFound('Officer not found in this club');

    const count = await tx.clubOfficer.count({ where: { clubId } });
    if (count <= 1) throw ApiError.conflict('A club must keep at least one officer');

    await tx.clubOfficer.delete({ where: { id: officer.id } });

    // keep exactly one primary officer
    if (officer.isPrimary) {
      const next = await tx.clubOfficer.findFirst({ where: { clubId }, orderBy: { createdAt: 'asc' } });
      if (next) await tx.clubOfficer.update({ where: { id: next.id }, data: { isPrimary: true } });
    }

    // no longer an officer anywhere -> back to a regular student account
    const stillOfficer = await tx.clubOfficer.count({ where: { userId: officer.userId } });
    if (stillOfficer === 0) {
      await tx.user.updateMany({ where: { id: officer.userId, role: 'officer' }, data: { role: 'student' } });
    }

    await recordAudit(
      {
        ...ctx,
        action: 'club.officer.remove',
        entityType: 'Club',
        entityId: clubId,
        metadata: { officerUserId: officer.userId, role: officer.role },
      },
      tx,
    );
    return { id: officer.id, removed: true };
  });
}
