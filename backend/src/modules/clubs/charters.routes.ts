import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { authorize, requireAdmin } from '../../middleware/authorize';
import { validateRequest } from '../../middleware/validateRequest';
import { sendSuccess } from '../../utils/apiResponse';
import { asyncHandler } from '../../utils/asyncHandler';
import { auditContext } from '../../utils/audit';
import {
  createCharterSchema,
  decisionSchema,
  idParamSchema,
  listChartersQuerySchema,
  type CreateCharterInput,
  type DecisionInput,
  type ListChartersQuery,
} from './clubs.validation';
import { createCharter, decideCharter, listCharters } from './charters.service';

const router = Router();
router.use(authenticate);

// POST /api/v1/charters  (a student or officer proposes a new club)
router.post(
  '/',
  authorize('student', 'officer'),
  validateRequest({ body: createCharterSchema }),
  asyncHandler(async (req, res) => {
    const charter = await createCharter(req.user!, req.body as CreateCharterInput, auditContext(req));
    sendSuccess(res, charter, { message: 'Charter request submitted', statusCode: 201 });
  }),
);

// GET /api/v1/charters  (admin: all; others: their own)
router.get(
  '/',
  validateRequest({ query: listChartersQuerySchema }),
  asyncHandler(async (req, res) => {
    const { items, meta } = await listCharters(req.user!, req.query as unknown as ListChartersQuery);
    sendSuccess(res, items, { message: 'Charter requests retrieved', meta });
  }),
);

// PATCH /api/v1/charters/:id/decision  (admin only)
router.patch(
  '/:id/decision',
  requireAdmin,
  validateRequest({ params: idParamSchema, body: decisionSchema }),
  asyncHandler(async (req, res) => {
    const charter = await decideCharter(req.params.id, req.body as DecisionInput, auditContext(req));
    sendSuccess(res, charter, { message: `Charter request ${charter.status.toLowerCase()}` });
  }),
);

export default router;
