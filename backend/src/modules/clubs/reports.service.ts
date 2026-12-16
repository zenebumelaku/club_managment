import type { Prisma } from '@prisma/client';
import { prisma } from '../../db/client';
import type { AuthUser } from '../../types/api.types';
import { buildPaginationMeta, paginationArgs } from '../../utils/apiResponse';
import { ApiError } from '../../utils/errors';
import { recordAudit, type AuditEntry } from '../../utils/audit';
import { assertCanManageClub, officerClubIds } from './clubs.access';
import { reportStatusToDb, reportStatusToLabel } from './clubs.mappers';
import type { CreateReportInput, ListReportsQuery, ReviewReportInput } from './clubs.validation';

type AuditContext = Pick<AuditEntry, 'actorId' | 'actorRole' | 'requestId'>;

const include = {
  club: { select: { id: true, name: true } },
  submittedBy: { select: { id: true, name: true } },
} satisfies Prisma.ClubReportInclude;
type ReportRow = Prisma.ClubReportGetPayload<{ include: typeof include }>;

function serialize(r: ReportRow) {
  return {
    id: r.id,
    clubId: r.clubId,
    clubName: r.club.name,
    fileName: r.fileName,
    reportType: r.reportType,
    periodOrEvent: r.periodOrEvent,
    summary: r.summary,
    status: reportStatusToLabel(r.status),
    reviewNote: r.reviewNote,
    reviewedAt: r.reviewedAt,
    submittedBy: r.submittedBy,
    submittedOn: r.createdAt,
  };
}

/** Only an officer assigned to the club may submit (route allows the officer role only). */
export async function createReport(user: AuthUser, input: CreateReportInput, ctx: AuditContext) {
  return prisma.$transaction(async (tx) => {
    await assertCanManageClub(user, input.clubId, tx);
    const { clubId, ...rest } = input;
    const report = await tx.clubReport.create({
      data: { ...rest, clubId, submittedById: user.id },
      include,
    });
    await recordAudit(
      { ...ctx, action: 'report.submit', entityType: 'ClubReport', entityId: report.id, metadata: { clubId, reportType: input.reportType } },
      tx,
    );
    return serialize(report);
  });
}

/** Admins see all; officers only their clubs' reports. */
export async function listReports(user: AuthUser, q: ListReportsQuery) {
  const where: Prisma.ClubReportWhereInput = {
    ...(q.status ? { status: reportStatusToDb(q.status) } : {}),
  };
  if (user.role === 'admin') {
    if (q.clubId) where.clubId = q.clubId;
  } else {
    const mine = await officerClubIds(user.id);
    where.clubId = { in: q.clubId ? mine.filter((id) => id === q.clubId) : mine };
  }
  const [total, rows] = await Promise.all([
    prisma.clubReport.count({ where }),
    prisma.clubReport.findMany({ where, include, orderBy: { createdAt: 'desc' }, ...paginationArgs(q) }),
  ]);
  return { items: rows.map(serialize), meta: buildPaginationMeta(q.page, q.pageSize, total) };
}

/** Admin only (enforced by the route): marks a report as "Reviewed by Admin". */
export async function reviewReport(id: string, input: ReviewReportInput, ctx: AuditContext) {
  return prisma.$transaction(async (tx) => {
    const claimed = await tx.clubReport.updateMany({
      where: { id, status: 'PendingAdminReview' },
      data: {
        status: 'ReviewedByAdmin',
        reviewNote: input.note ?? null,
        reviewedById: ctx.actorId ?? null,
        reviewedAt: new Date(),
      },
    });
    if (claimed.count === 0) {
      const exists = await tx.clubReport.findUnique({ where: { id }, select: { id: true } });
      if (!exists) throw ApiError.notFound('Report not found');
      throw ApiError.conflict('This report has already been reviewed');
    }
    await recordAudit({ ...ctx, action: 'report.review', entityType: 'ClubReport', entityId: id, metadata: { note: input.note ?? null } }, tx);
    return serialize(await tx.clubReport.findUniqueOrThrow({ where: { id }, include }));
  });
}
