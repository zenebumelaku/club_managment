import { Router } from 'express';
import { ReportStatus, RequestStatus } from '@prisma/client';
import { z } from 'zod';
import { authenticate } from '../../middleware/authenticate';
import { authorize, requireAdmin } from '../../middleware/authorize';
import { validateRequest } from '../../middleware/validateRequest';
import { asyncHandler } from '../../utils/asyncHandler';
import { auditContext } from '../../utils/audit';
import { sendSuccess } from '../../utils/apiResponse';
import {
  getClubStatistics, listCharters, listRenewals, listReports, reviewCharter,
  reviewRenewal, reviewReport, submitCharter, submitRenewal, submitReport,
} from './clubs.workflow';
import { categoryToDb, type CategoryLabel } from './clubs.mappers';

const router = Router();
router.use(authenticate);
const idParam = z.object({ id: z.string().uuid() });
const clubParam = z.object({ clubId: z.string().uuid() });
const pageQuery = z.object({ page: z.coerce.number().int().min(1).default(1), pageSize: z.coerce.number().int().min(1).max(100).default(20), status: z.string().optional() });
const charterBody = z.object({ clubName: z.string().trim().min(3).max(100), category: z.enum(['Technology', 'Academic', 'Volunteer', 'Arts & Culture', 'Sports']), campus: z.string().trim().min(2).max(100), description: z.string().trim().min(10).max(3000), foundingMembers: z.coerce.number().int().min(1).max(500) });
const decisionBody = z.object({ decision: z.enum(['Approved', 'Rejected']), decisionNote: z.string().trim().max(1000).optional() });
const renewalBody = z.object({ academicYearId: z.string().uuid(), note: z.string().trim().max(2000).optional() });
const reportBody = z.object({ reportType: z.string().trim().min(2).max(80), fileName: z.string().trim().max(255).optional(), fileUrl: z.string().url().optional(), periodOrEvent: z.string().trim().min(2).max(150), summary: z.string().trim().min(10).max(5000) });
const reviewReportBody = z.object({ reviewNote: z.string().trim().max(1000).optional() });

// Charter requests: any authenticated student may submit; only admins may decide.
router.post('/charters', authorize('student'), validateRequest({ body: charterBody }), asyncHandler(async (req, res) => {
  const result = await submitCharter({ ...req.body, category: categoryToDb(req.body.category as CategoryLabel) }, auditContext(req));
  sendSuccess(res, result, { statusCode: 201, message: 'Charter request submitted' });
}));
router.get('/charters', validateRequest({ query: pageQuery }), asyncHandler(async (req, res) => {
  const q = req.query as unknown as z.infer<typeof pageQuery>;
  if (req.user!.role !== 'admin') {
    const own = await listCharters(undefined, q.page, q.pageSize, req.user!.id);
    sendSuccess(res, own.items, { message: 'Your charter requests retrieved', meta: own.meta }); return;
  }
  const status = q.status ? z.nativeEnum(RequestStatus).parse(q.status) : undefined;
  const result = await listCharters(status, q.page, q.pageSize);
  sendSuccess(res, result.items, { message: 'Charter requests retrieved', meta: result.meta });
}));
router.patch('/charters/:id/review', requireAdmin, validateRequest({ params: idParam, body: decisionBody }), asyncHandler(async (req, res) => {
  const result = await reviewCharter(req.params.id, req.body.decision, req.body.decisionNote, auditContext(req));
  sendSuccess(res, result, { message: 'Charter request reviewed' });
}));

// Renewals: active club officers submit; administrators review.
router.post('/:clubId/renewals', authorize('officer'), validateRequest({ params: clubParam, body: renewalBody }), asyncHandler(async (req, res) => {
  const result = await submitRenewal(req.params.clubId, req.body.academicYearId, req.body.note, auditContext(req));
  sendSuccess(res, result, { statusCode: 201, message: 'Renewal request submitted' });
}));
router.get('/renewals', validateRequest({ query: pageQuery }), asyncHandler(async (req, res) => {
  const q = req.query as unknown as z.infer<typeof pageQuery>;
  const status = q.status ? z.nativeEnum(RequestStatus).parse(q.status) : undefined;
  const result = await listRenewals(status, q.page, q.pageSize, undefined, req.user!.role === 'admin' ? undefined : req.user!.id);
  sendSuccess(res, result.items, { message: 'Renewal requests retrieved', meta: result.meta });
}));
router.patch('/renewals/:id/review', requireAdmin, validateRequest({ params: idParam, body: decisionBody }), asyncHandler(async (req, res) => {
  const result = await reviewRenewal(req.params.id, req.body.decision, req.body.decisionNote, auditContext(req));
  sendSuccess(res, result, { message: 'Renewal request reviewed' });
}));

// Reports: club officers submit; admins review. Officers only see their own submissions.
router.post('/:clubId/reports', authorize('officer'), validateRequest({ params: clubParam, body: reportBody }), asyncHandler(async (req, res) => {
  const result = await submitReport(req.params.clubId, req.body, auditContext(req));
  sendSuccess(res, result, { statusCode: 201, message: 'Club report submitted' });
}));
router.get('/reports', validateRequest({ query: pageQuery }), asyncHandler(async (req, res) => {
  const q = req.query as unknown as z.infer<typeof pageQuery>;
  const status = q.status ? z.nativeEnum(ReportStatus).parse(q.status) : undefined;
  const result = await listReports(status, q.page, q.pageSize, undefined, req.user!.role === 'admin' ? undefined : req.user!.id);
  sendSuccess(res, result.items, { message: 'Club reports retrieved', meta: result.meta });
}));
router.patch('/reports/:id/review', requireAdmin, validateRequest({ params: idParam, body: reviewReportBody }), asyncHandler(async (req, res) => {
  const result = await reviewReport(req.params.id, req.body.reviewNote, auditContext(req));
  sendSuccess(res, result, { message: 'Club report reviewed' });
}));

router.get('/statistics', requireAdmin, asyncHandler(async (_req, res) => {
  const result = await getClubStatistics();
  sendSuccess(res, result, { message: 'Club statistics retrieved' });
}));

export default router;
