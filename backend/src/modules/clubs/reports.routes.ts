import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { authorize, requireAdmin, requireOfficer } from '../../middleware/authorize';
import { validateRequest } from '../../middleware/validateRequest';
import { sendSuccess } from '../../utils/apiResponse';
import { asyncHandler } from '../../utils/asyncHandler';
import { auditContext } from '../../utils/audit';
import {
  createReportSchema,
  idParamSchema,
  listReportsQuerySchema,
  reviewReportSchema,
  type CreateReportInput,
  type ListReportsQuery,
  type ReviewReportInput,
} from './clubs.validation';
import { createReport, listReports, reviewReport } from './reports.service';

const router = Router();
router.use(authenticate);

// POST /api/v1/reports  (only officers assigned to the club)
router.post(
  '/',
  requireOfficer,
  validateRequest({ body: createReportSchema }),
  asyncHandler(async (req, res) => {
    const report = await createReport(req.user!, req.body as CreateReportInput, auditContext(req));
    sendSuccess(res, report, { message: 'Report submitted', statusCode: 201 });
  }),
);

// GET /api/v1/reports  (admin: all; officer: own clubs)
router.get(
  '/',
  authorize('officer', 'admin'),
  validateRequest({ query: listReportsQuerySchema }),
  asyncHandler(async (req, res) => {
    const { items, meta } = await listReports(req.user!, req.query as unknown as ListReportsQuery);
    sendSuccess(res, items, { message: 'Reports retrieved', meta });
  }),
);

// PATCH /api/v1/reports/:id/review  (admin only)
router.patch(
  '/:id/review',
  requireAdmin,
  validateRequest({ params: idParamSchema, body: reviewReportSchema }),
  asyncHandler(async (req, res) => {
    const report = await reviewReport(req.params.id, req.body as ReviewReportInput, auditContext(req));
    sendSuccess(res, report, { message: 'Report reviewed' });
  }),
);

export default router;
