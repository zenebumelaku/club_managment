import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { authorize, requireAdmin } from '../../middleware/authorize';
import { validateRequest } from '../../middleware/validateRequest';
import { sendSuccess } from '../../utils/apiResponse';
import { asyncHandler } from '../../utils/asyncHandler';
import { auditContext } from '../../utils/audit';
import {
  addOfficerSchema,
  changeStatusSchema,
  createClubSchema,
  idParamSchema,
  listClubsQuerySchema,
  officerParamSchema,
  updateClubSchema,
  type AddOfficerInput,
  type ChangeStatusInput,
  type CreateClubInput,
  type ListClubsQuery,
  type UpdateClubInput,
} from './clubs.validation';
import { changeClubStatus, createClub, getClub, getClubStats, listClubs, updateClub } from './clubs.service';
import { addOfficer, listOfficers, removeOfficer } from './officers.service';

const router = Router();

// All routes use Tsion's authentication middleware; role guards come from middleware/authorize.
router.use(authenticate);

// GET /api/v1/clubs  (directory, search, filter). Students see Active clubs only.
router.get(
  '/',
  validateRequest({ query: listClubsQuerySchema }),
  asyncHandler(async (req, res) => {
    const { items, meta } = await listClubs(req.user!, req.query as unknown as ListClubsQuery);
    sendSuccess(res, items, { message: 'Clubs retrieved', meta });
  }),
);

// POST /api/v1/clubs  (admin creates a club directly, bypassing the charter flow)
router.post(
  '/',
  requireAdmin,
  validateRequest({ body: createClubSchema }),
  asyncHandler(async (req, res) => {
    const club = await createClub(req.body as CreateClubInput, auditContext(req));
    sendSuccess(res, club, { message: 'Club created', statusCode: 201 });
  }),
);

// GET /api/v1/clubs/stats  (declared before "/:id")
router.get(
  '/stats',
  requireAdmin,
  asyncHandler(async (_req, res) => {
    sendSuccess(res, await getClubStats(), { message: 'Club statistics retrieved' });
  }),
);

router.get(
  '/:id',
  validateRequest({ params: idParamSchema }),
  asyncHandler(async (req, res) => {
    sendSuccess(res, await getClub(req.user!, req.params.id), { message: 'Club retrieved' });
  }),
);

// PATCH /api/v1/clubs/:id  (assigned officer, or admin)
router.patch(
  '/:id',
  authorize('officer', 'admin'),
  validateRequest({ params: idParamSchema, body: updateClubSchema }),
  asyncHandler(async (req, res) => {
    const club = await updateClub(req.user!, req.params.id, req.body as UpdateClubInput, auditContext(req));
    sendSuccess(res, club, { message: 'Club updated' });
  }),
);

// PATCH /api/v1/clubs/:id/status  (admin: suspend / reactivate)
router.patch(
  '/:id/status',
  requireAdmin,
  validateRequest({ params: idParamSchema, body: changeStatusSchema }),
  asyncHandler(async (req, res) => {
    const club = await changeClubStatus(req.params.id, req.body as ChangeStatusInput, auditContext(req));
    sendSuccess(res, club, { message: 'Club status updated' });
  }),
);

// ---- Executive officers ----

router.get(
  '/:id/officers',
  validateRequest({ params: idParamSchema }),
  asyncHandler(async (req, res) => {
    sendSuccess(res, await listOfficers(req.user!, req.params.id), { message: 'Officers retrieved' });
  }),
);

router.post(
  '/:id/officers',
  authorize('officer', 'admin'),
  validateRequest({ params: idParamSchema, body: addOfficerSchema }),
  asyncHandler(async (req, res) => {
    const officer = await addOfficer(req.user!, req.params.id, req.body as AddOfficerInput, auditContext(req));
    sendSuccess(res, officer, { message: 'Officer added', statusCode: 201 });
  }),
);

router.delete(
  '/:id/officers/:officerId',
  authorize('officer', 'admin'),
  validateRequest({ params: officerParamSchema }),
  asyncHandler(async (req, res) => {
    const result = await removeOfficer(req.user!, req.params.id, req.params.officerId, auditContext(req));
    sendSuccess(res, result, { message: 'Officer removed' });
  }),
);

export default router;
