import type { Prisma } from '@prisma/client';
import { prisma } from '../../db/client';
import type { AuthUser } from '../../types/api.types';
import { buildPaginationMeta, paginationArgs } from '../../utils/apiResponse';
import { recordAudit, type AuditEntry } from '../../utils/audit';
import { ApiError } from '../../utils/errors';
import { assertCanManageClub } from '../clubs/clubs.access';
import type { CreateAnnouncementInput, ListAnnouncementsQuery } from './announcements.validation';

type AuditContext = Pick<AuditEntry, 'actorId' | 'actorRole' | 'requestId'>;

const announcementInclude = {
  club: { select: { id: true, name: true } },
  publishedBy: { select: { id: true, name: true, role: true } },
} satisfies Prisma.AnnouncementInclude;

type AnnouncementRow = Prisma.AnnouncementGetPayload<{ include: typeof announcementInclude }>;

function serializeAnnouncement(announcement: AnnouncementRow) {
  return {
    id: announcement.id,
    title: announcement.title,
    content: announcement.content,
    clubId: announcement.clubId,
    isUniversityWide: announcement.isUniversityWide,
    club: announcement.club,
    publishedBy: announcement.publishedBy,
    createdAt: announcement.createdAt,
    updatedAt: announcement.updatedAt,
  };
}

function visibleAnnouncementsWhere(user: AuthUser, clubId?: string): Prisma.AnnouncementWhereInput {
  const clubFilter: Prisma.AnnouncementWhereInput = clubId ? { clubId } : {};

  if (user.role === 'admin') return clubFilter;

  return {
    ...clubFilter,
    OR: [
      { isUniversityWide: true },
      {
        club: {
          OR: [
            { members: { some: { userId: user.id, status: { in: ['Active', 'Officer'] } } } },
            { officers: { some: { userId: user.id } } },
          ],
        },
      },
    ],
  };
}

export async function createAnnouncement(
  user: AuthUser,
  input: CreateAnnouncementInput,
  ctx: AuditContext,
) {
  return prisma.$transaction(async (tx) => {
    if (input.isUniversityWide) {
      if (user.role !== 'admin') {
        throw ApiError.forbidden('Only admins can publish university-wide announcements');
      }
    } else {
      if (user.role !== 'officer') {
        throw ApiError.forbidden('Only club officers can publish club announcements');
      }
      await assertCanManageClub(user, input.clubId!, tx);
    }

    const announcement = await tx.announcement.create({
      data: {
        title: input.title,
        content: input.content,
        clubId: input.isUniversityWide ? null : input.clubId!,
        isUniversityWide: input.isUniversityWide,
        publishedById: user.id,
      },
      include: announcementInclude,
    });

    await recordAudit(
      {
        ...ctx,
        action: 'announcement.publish',
        entityType: 'Announcement',
        entityId: announcement.id,
        metadata: {
          title: announcement.title,
          clubId: announcement.clubId,
          isUniversityWide: announcement.isUniversityWide,
        },
      },
      tx,
    );

    return serializeAnnouncement(announcement);
  });
}

export async function listAnnouncements(user: AuthUser, query: ListAnnouncementsQuery) {
  const where = visibleAnnouncementsWhere(user, query.clubId);
  const [rows, total] = await Promise.all([
    prisma.announcement.findMany({
      where,
      include: announcementInclude,
      orderBy: { createdAt: 'desc' },
      ...paginationArgs(query),
    }),
    prisma.announcement.count({ where }),
  ]);

  return {
    items: rows.map(serializeAnnouncement),
    meta: buildPaginationMeta(query.page, query.pageSize, total),
  };
}

export async function getAnnouncement(user: AuthUser, id: string) {
  const announcement = await prisma.announcement.findFirst({
    where: { id, ...visibleAnnouncementsWhere(user) },
    include: announcementInclude,
  });
  if (!announcement) throw ApiError.notFound('Announcement not found');
  return serializeAnnouncement(announcement);
}
