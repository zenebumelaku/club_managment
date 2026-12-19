import { ClubCategory, RequestStatus, ReportStatus, ClubStatus, Prisma } from '@prisma/client';
import { prisma } from '../../db/client';
import type { AuditEntry } from '../../utils/audit';
import { recordAudit } from '../../utils/audit';
import { ApiError } from '../../utils/errors';

export type AuditContext = Pick<AuditEntry, 'actorId' | 'actorRole' | 'requestId'>;
const requestInclude = {
  submittedBy: { select: { id: true, name: true, email: true, department: true } },
  reviewedBy: { select: { id: true, name: true } },
} satisfies Prisma.CharterRequestInclude;
const renewalInclude = {
  club: { select: { id: true, name: true, status: true } },
  academicYear: { select: { id: true, name: true, isActive: true } },
  submittedBy: { select: { id: true, name: true, email: true } },
  reviewedBy: { select: { id: true, name: true } },
} satisfies Prisma.RenewalRequestInclude;
const reportInclude = {
  club: { select: { id: true, name: true } },
  submittedBy: { select: { id: true, name: true, email: true } },
  reviewedBy: { select: { id: true, name: true } },
} satisfies Prisma.ClubReportInclude;

function actorId(actor: AuditContext): string {
  if (!actor.actorId) throw ApiError.unauthorized();
  return actor.actorId;
}
function audit(actor: AuditContext, action: string, entityType: string, entityId: string, metadata: Record<string, unknown>, tx: Prisma.TransactionClient) {
  return recordAudit({ ...actor, action, entityType, entityId, metadata }, tx);
}
async function requireOfficerForClub(clubId: string, userId: string) {
  const assignment = await prisma.clubOfficer.findFirst({ where: { clubId, userId, endedAt: null }, select: { id: true } });
  if (!assignment) throw ApiError.forbidden('You are not assigned as an active officer of this club');
}

// ----------------------------- Charter workflow -----------------------------
export async function submitCharter(input: { clubName: string; category: ClubCategory; campus: string; description: string; foundingMembers: number }, actor: AuditContext) {
  const submittedById = actorId(actor);
  const existingClub = await prisma.club.findFirst({ where: { name: { equals: input.clubName, mode: 'insensitive' } }, select: { id: true } });
  if (existingClub) throw ApiError.conflict('A club with this name already exists');
  try {
    return await prisma.$transaction(async (tx) => {
      const request = await tx.charterRequest.create({ data: { ...input, submittedById }, include: requestInclude });
      await audit(actor, 'club.charter.submit', 'CharterRequest', request.id, { clubName: input.clubName }, tx);
      return request;
    });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') throw ApiError.conflict('A pending charter request for this club name already exists');
    throw e;
  }
}
export async function listCharters(status?: RequestStatus, page = 1, pageSize = 20, submitterId?: string) {
  const where: Prisma.CharterRequestWhereInput = { ...(status ? { status } : {}), ...(submitterId ? { submittedById: submitterId } : {}) };
  const [items, total] = await prisma.$transaction([
    prisma.charterRequest.findMany({ where, include: requestInclude, orderBy: { createdAt: 'desc' }, skip: (page - 1) * pageSize, take: pageSize }),
    prisma.charterRequest.count({ where }),
  ]);
  return { items, meta: { page, pageSize, total, totalPages: Math.max(1, Math.ceil(total / pageSize)) } };
}
export async function reviewCharter(id: string, decision: 'Approved' | 'Rejected', decisionNote: string | undefined, actor: AuditContext) {
  const reviewerId = actorId(actor);
  return prisma.$transaction(async (tx) => {
    const request = await tx.charterRequest.findUnique({ where: { id } });
    if (!request) throw ApiError.notFound('Charter request not found');
    if (request.status !== RequestStatus.Pending) throw ApiError.conflict('This charter request has already been reviewed');
    let createdClubId: string | null = null;
    if (decision === 'Approved') {
      const duplicate = await tx.club.findFirst({ where: { name: { equals: request.clubName, mode: 'insensitive' } }, select: { id: true } });
      if (duplicate) throw ApiError.conflict('A club with this name already exists');
      const club = await tx.club.create({ data: { name: request.clubName, category: request.category, campus: request.campus, description: request.description, createdById: request.submittedById, status: ClubStatus.Active, charteredAt: new Date() } });
      createdClubId = club.id;
    }
    const updated = await tx.charterRequest.update({ where: { id }, data: { status: decision, decisionNote: decisionNote ?? null, reviewedById: reviewerId, reviewedAt: new Date(), ...(createdClubId ? { createdClubId } : {}) }, include: requestInclude });
    await audit(actor, `club.charter.${decision.toLowerCase()}`, 'CharterRequest', id, { createdClubId, decisionNote }, tx);
    return updated;
  });
}

// ----------------------------- Renewal workflow -----------------------------
export async function submitRenewal(clubId: string, academicYearId: string, note: string | undefined, actor: AuditContext) {
  const submittedById = actorId(actor);
  await requireOfficerForClub(clubId, submittedById);
  const year = await prisma.academicYear.findUnique({ where: { id: academicYearId }, select: { id: true } });
  if (!year) throw ApiError.notFound('Academic year not found');
  const club = await prisma.club.findUnique({ where: { id: clubId }, select: { id: true } });
  if (!club) throw ApiError.notFound('Club not found');
  try {
    return await prisma.$transaction(async (tx) => {
      const request = await tx.renewalRequest.create({ data: { clubId, academicYearId, note, submittedById }, include: renewalInclude });
      await tx.club.update({ where: { id: clubId }, data: { status: ClubStatus.PendingRenewal } });
      await audit(actor, 'club.renewal.submit', 'RenewalRequest', request.id, { clubId, academicYearId }, tx);
      return request;
    });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') throw ApiError.conflict('A renewal request already exists for this club and academic year');
    throw e;
  }
}
export async function listRenewals(status?: RequestStatus, page = 1, pageSize = 20, clubId?: string, submittedById?: string) {
  const where: Prisma.RenewalRequestWhereInput = { ...(status ? { status } : {}), ...(clubId ? { clubId } : {}), ...(submittedById ? { submittedById } : {}) };
  const [items, total] = await prisma.$transaction([
    prisma.renewalRequest.findMany({ where, include: renewalInclude, orderBy: { createdAt: 'desc' }, skip: (page - 1) * pageSize, take: pageSize }),
    prisma.renewalRequest.count({ where }),
  ]);
  return { items, meta: { page, pageSize, total, totalPages: Math.max(1, Math.ceil(total / pageSize)) } };
}
export async function reviewRenewal(id: string, decision: 'Approved' | 'Rejected', decisionNote: string | undefined, actor: AuditContext) {
  const reviewerId = actorId(actor);
  return prisma.$transaction(async (tx) => {
    const request = await tx.renewalRequest.findUnique({ where: { id } });
    if (!request) throw ApiError.notFound('Renewal request not found');
    if (request.status !== RequestStatus.Pending) throw ApiError.conflict('This renewal request has already been reviewed');
    const updated = await tx.renewalRequest.update({ where: { id }, data: { status: decision, decisionNote: decisionNote ?? null, reviewedById: reviewerId, reviewedAt: new Date() }, include: renewalInclude });
    await tx.club.update({ where: { id: request.clubId }, data: { status: decision === 'Approved' ? ClubStatus.Active : ClubStatus.Suspended, statusReason: decision === 'Rejected' ? (decisionNote ?? 'Renewal rejected') : null } });
    await audit(actor, `club.renewal.${decision.toLowerCase()}`, 'RenewalRequest', id, { clubId: request.clubId, decisionNote }, tx);
    return updated;
  });
}

// -------------------------------- Reports ------------------------------------
export async function submitReport(clubId: string, input: { reportType: string; fileName?: string; fileUrl?: string; periodOrEvent: string; summary: string }, actor: AuditContext) {
  const submittedById = actorId(actor);
  await requireOfficerForClub(clubId, submittedById);
  const club = await prisma.club.findUnique({ where: { id: clubId }, select: { id: true, status: true } });
  if (!club) throw ApiError.notFound('Club not found');
  if (club.status !== ClubStatus.Active) throw ApiError.forbidden('Only active clubs can submit reports');
  return prisma.$transaction(async (tx) => {
    const report = await tx.clubReport.create({ data: { clubId, submittedById, ...input }, include: reportInclude });
    await audit(actor, 'club.report.submit', 'ClubReport', report.id, { clubId, reportType: input.reportType }, tx);
    return report;
  });
}
export async function listReports(status?: ReportStatus, page = 1, pageSize = 20, clubId?: string, submittedById?: string) {
  const where: Prisma.ClubReportWhereInput = { ...(status ? { status } : {}), ...(clubId ? { clubId } : {}), ...(submittedById ? { submittedById } : {}) };
  const [items, total] = await prisma.$transaction([
    prisma.clubReport.findMany({ where, include: reportInclude, orderBy: { createdAt: 'desc' }, skip: (page - 1) * pageSize, take: pageSize }),
    prisma.clubReport.count({ where }),
  ]);
  return { items, meta: { page, pageSize, total, totalPages: Math.max(1, Math.ceil(total / pageSize)) } };
}
export async function reviewReport(id: string, reviewNote: string | undefined, actor: AuditContext) {
  const reviewerId = actorId(actor);
  return prisma.$transaction(async (tx) => {
    const report = await tx.clubReport.findUnique({ where: { id } });
    if (!report) throw ApiError.notFound('Report not found');
    if (report.status === ReportStatus.ReviewedByAdmin || report.status === ReportStatus.Reviewed) throw ApiError.conflict('This report has already been reviewed');
    const updated = await tx.clubReport.update({ where: { id }, data: { status: ReportStatus.ReviewedByAdmin, reviewNote: reviewNote ?? null, reviewedById: reviewerId, reviewedAt: new Date() }, include: reportInclude });
    await audit(actor, 'club.report.review', 'ClubReport', id, { reviewNote }, tx);
    return updated;
  });
}

// -------------------------------- Statistics ---------------------------------
export async function getClubStatistics() {
  const [total, active, pendingRenewal, suspended, pendingCharters, pendingRenewals, pendingReports, byCategory, byCampus] = await Promise.all([
    prisma.club.count(), prisma.club.count({ where: { status: ClubStatus.Active } }),
    prisma.club.count({ where: { status: ClubStatus.PendingRenewal } }), prisma.club.count({ where: { status: ClubStatus.Suspended } }),
    prisma.charterRequest.count({ where: { status: RequestStatus.Pending } }),
    prisma.renewalRequest.count({ where: { status: RequestStatus.Pending } }),
    prisma.clubReport.count({ where: { status: { in: [ReportStatus.PendingAdminReview, ReportStatus.PendingReview] } } }),
    prisma.club.groupBy({ by: ['category'], _count: { _all: true }, orderBy: { category: 'asc' } }),
    prisma.club.groupBy({ by: ['campus'], _count: { _all: true }, orderBy: { campus: 'asc' } }),
  ]);
  return { total, active, pendingRenewal, suspended, pendingCharters, pendingRenewals, pendingReports,
    byCategory: byCategory.map((x) => ({ category: x.category, count: x._count._all })),
    byCampus: byCampus.map((x) => ({ campus: x.campus, count: x._count._all })) };
}
