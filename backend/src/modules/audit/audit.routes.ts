import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { requireAdmin } from '../../middleware/authorize';
import { validateRequest } from '../../middleware/validateRequest';
import { sendSuccess } from '../../utils/apiResponse';
import { asyncHandler } from '../../utils/asyncHandler';
import { auditListQuerySchema, listAuditLogs, type AuditListQuery } from './audit.service';

const router = Router();

// GET /api/v1/audit-logs  (admin only, paginated)
router.get(
  '/',
  authenticate,
  requireAdmin,
  validateRequest({ query: auditListQuerySchema }),
  asyncHandler(async (req, res) => {
    const { items, meta } = await listAuditLogs(req.query as unknown as AuditListQuery);
    sendSuccess(res, items, { message: 'Audit logs retrieved', meta });
  }),
);

export default router;
