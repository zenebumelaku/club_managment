import type { ClubCharter, Prisma } from '@prisma/client';
import { prisma } from '../../db/client';
import type { AuthUser } from '../../types/api.types';
import { buildPaginationMeta, paginationArgs } from '../../utils/apiResponse';
import { ApiError } from '../../utils/errors';
import { recordAudit, type AuditEntry } from '../../utils/audit';
import { categoryToDb, categoryToLabel } from './clubs.mappers';
import { addOfficerTx } from './officers.service';
import type { CreateCharterInput, DecisionInput, ListChartersQuery } from './clubs.validation';

type AuditContext = Pick<AuditEntry, 'actorId' | 'actorRole' | 'requestId'>;

const include = { requestedBy: { select: { id: true, name: true, identifier: true } } } satisfies Prisma.ClubCharterInclude;
type CharterRow = Prisma.ClubCharterGetPayload<{ include: typeof include }>;

function serialize(c: CharterRow) {
  return {
    id: c.id,
    clubName: c.clubName,
    campus: c.campus,
    category: categoryToLabel(c.category),
    description: c.description,
    foundingMembers: c.foundingMembers,
    constitutionFile: c.constitutionFile,
    status: c.status,
    decisionNote: c.decisionNote,
    decidedAt: c.decidedAt,
    clubId: c.clubId,
    requestedBy: c.requestedBy,
    submittedOn: c.createdAt,
  };
}

export async function createCharter(user: AuthUser, input: CreateCharterInput, ctx: AuditContext) {
  const nameTaken = await prisma.club.findFirst({
    where: { name: { equals: input.clubName, mode: 'insensitive' } },
    select: { id: true },
  });
  if (nameTaken) throw ApiError.conflict('A club with this name already exists');

  const duplicate = await prisma.clubCharter.findFirst({
    where: { clubName: { equals: input.clubName, mode: 'insensitive' }, status: 'Pending' },
    select: { id: true },
  });
  if (duplicate) throw ApiError.conflict('A charter request for this club name is already pending');

  return prisma.$transaction(async (tx) => {
    const charter = await tx.clubCharter.create({
      data: { ...input, category: categoryToDb(input.category), requestedById: user.id },
      include,
    });
    await recordAudit(
      { ...ctx, action: 'charter.create', entityType: 'ClubCharter', entityId: charter.id, metadata: { clubName: charter.clubName } },
      tx,
    );
    return serialize(charter);
  });
}

/** Admins see all requests; everyone else only the ones they submitted. */
export async function listCharters(user: AuthUser, q: ListChartersQuery) {
  const where: Prisma.ClubCharterWhereInput = {
    ...(user.role === 'admin' ? {} : { requestedById: user.id }),
    ...(q.status ? { status: q.status } : {}),
  };
  const [total, rows] = await Promise.all([
    prisma.clubCharter.count({ where }),
    prisma.clubCharter.findMany({ where, include, orderBy: { createdAt: 'desc' }, ...paginationArgs(q) }),
  ]);
  return { items: rows.map(serialize), meta: buildPaginationMeta(q.page, q.pageSize, total) };
}

/**
 * Admin only (enforced by the route). Approve creates the club, makes the requester its
 * primary "President" officer (promoting student -> officer) and links the charter to it.
 * Deciding twice is a 409; the UPDATE ... WHERE status = 'Pending' makes it race-safe.
 */
export async function decideCharter(id: string, input: DecisionInput, ctx: AuditContext) {
  return prisma.$transaction(async (tx) => {
    const claimed = await tx.clubCharter.updateMany({
      where: { id, status: 'Pending' },
      data: {
        status: input.decision,
        decisionNote: input.note ?? null,
        decidedById: ctx.actorId ?? null,
        decidedAt: new Date(),
      },
    });
    if (claimed.count === 0) {
      const exists = await tx.clubCharter.findUnique({ where: { id }, select: { id: true } });
      if (!exists) throw ApiError.notFound('Charter request not found');
      throw ApiError.conflict('This charter request has already been decided');
    }

    const charter = (await tx.clubCharter.findUniqueOrThrow({ where: { id } })) as ClubCharter;
    let clubId: string | null = null;

    if (input.decision === 'Approved') {
      const clash = await tx.club.findFirst({
        where: { name: { equals: charter.clubName, mode: 'insensitive' } },
        select: { id: true },
      });
      if (clash) throw ApiError.conflict('A club with this name already exists');

      const club = await tx.club.create({
        data: {
          name: charter.clubName,
          category: charter.category,
          campus: charter.campus,
          description: charter.description,
          memberCount: charter.foundingMembers,
          charteredYear: new Date().getUTCFullYear(),
          constitutionFile: charter.constitutionFile,
          status: 'Active',
        },
      });
      clubId = club.id;
      await addOfficerTx(tx, club.id, { userId: charter.requestedById, role: 'President', isPrimary: true });
      await tx.clubCharter.update({ where: { id }, data: { clubId } });
    }

    await recordAudit(
      {
        ...ctx,
        action: input.decision === 'Approved' ? 'charter.approve' : 'charter.reject',
        entityType: 'ClubCharter',
        entityId: id,
        metadata: { clubName: charter.clubName, clubId, note: input.note ?? null },
      },
      tx,
    );
    return serialize(await tx.clubCharter.findUniqueOrThrow({ where: { id }, include }));
  });
}
