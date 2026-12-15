import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { requireAdmin } from '../../middleware/authorize';
import { validateRequest } from '../../middleware/validateRequest';
import { sendSuccess, type PaginationQuery } from '../../utils/apiResponse';
import { asyncHandler } from '../../utils/asyncHandler';
import { auditContext } from '../../utils/audit';
import {
  createAcademicYearSchema,
  idParamSchema,
  listAcademicYearsQuerySchema,
  updateAcademicYearSchema,
  type CreateAcademicYearInput,
  type UpdateAcademicYearInput,
} from './academicYears.schema';
import {
  activateAcademicYear,
  createAcademicYear,
  getActiveAcademicYear,
  listAcademicYears,
  updateAcademicYear,
} from './academicYears.service';

const router = Router();

// All routes require a valid JWT. Reads: any role. Writes: admin only.
router.use(authenticate);

// GET /api/v1/academic-years
router.get(
  '/',
  validateRequest({ query: listAcademicYearsQuerySchema }),
  asyncHandler(async (req, res) => {
    const { items, meta } = await listAcademicYears(req.query as unknown as PaginationQuery);
    sendSuccess(res, items, { message: 'Academic years retrieved', meta });
  }),
);

// GET /api/v1/academic-years/active   (declared before "/:id" routes)
router.get(
  '/active',
  asyncHandler(async (_req, res) => {
    sendSuccess(res, await getActiveAcademicYear(), { message: 'Active academic year retrieved' });
  }),
);

// POST /api/v1/academic-years
router.post(
  '/',
  requireAdmin,
  validateRequest({ body: createAcademicYearSchema }),
  asyncHandler(async (req, res) => {
    const year = await createAcademicYear(req.body as CreateAcademicYearInput, auditContext(req));
    sendSuccess(res, year, { statusCode: 201, message: 'Academic year created' });
  }),
);

// PATCH /api/v1/academic-years/:id
router.patch(
  '/:id',
  requireAdmin,
  validateRequest({ params: idParamSchema, body: updateAcademicYearSchema }),
  asyncHandler(async (req, res) => {
    const year = await updateAcademicYear(req.params.id, req.body as UpdateAcademicYearInput, auditContext(req));
    sendSuccess(res, year, { message: 'Academic year updated' });
  }),
);

// PATCH /api/v1/academic-years/:id/activate
router.patch(
  '/:id/activate',
  requireAdmin,
  validateRequest({ params: idParamSchema }),
  asyncHandler(async (req, res) => {
    const year = await activateAcademicYear(req.params.id, auditContext(req));
    sendSuccess(res, year, { message: 'Academic year activated' });
  }),
);

export default router;
