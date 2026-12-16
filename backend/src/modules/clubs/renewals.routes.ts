import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { authorize, requireAdmin, requireOfficer } from '../../middleware/authorize';
import { validateRequest } from '../../middleware/validateRequest';
import { sendSuccess } from '../../utils/apiResponse';
import { asyncHandler } from '../../utils/asyncHandler';
import { auditContext } from '../../utils/audit';
import {
  createRenewalSchema,
  decisionSchema,
  idParamSchema,
  listRenewalsQuerySchema,
  type CreateRenewalInput,
  type DecisionInput,
  type ListRenewalsQuery,
} from './clubs.validation';
import { createRenewal, decideRenewal, listRenewals } from './renewals.service';

const router = Router();
router.use(authenticate);

// POST /api/v1/renewals  (officer of the club)
router.post(
  '/',
  requireOfficer,
  validateRequest({ body: createRenewalSchema }),
  asyncHandler(async (req, res) => {
    const renewal = await createRenewal(req.user!, req.body as CreateRenewalInput, auditContext(req));
    sendSuccess(res, renewal, { message: 'Renewal request submitted', statusCode: 201 });
  }),
);

// GET /api/v1/renewals  (admin: all; officer: own clubs)
router.get(
  '/',
  authorize('officer', 'admin'),
  validateRequest({ query: listRenewalsQuerySchema }),
  asyncHandler(async (req, res) => {
    const { items, meta } = await listRenewals(req.user!, req.query as unknown as ListRenewalsQuery);
    sendSuccess(res, items, { message: 'Renewal requests retrieved', meta });
  }),
);

// PATCH /api/v1/renewals/:id/decision  (admin only)
router.patch(
  '/:id/decision',
  requireAdmin,
  validateRequest({ params: idParamSchema, body: decisionSchema }),
  asyncHandler(async (req, res) => {
    const renewal = await decideRenewal(req.params.id, req.body as DecisionInput, auditContext(req));
    sendSuccess(res, renewal, { message: `Renewal request ${renewal.status.toLowerCase()}` });
  }),
);

export default router;
