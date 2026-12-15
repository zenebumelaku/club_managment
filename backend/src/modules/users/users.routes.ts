
import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { requireAdmin } from '../../middleware/authorize';
import { validateRequest } from '../../middleware/validateRequest';
import { asyncHandler } from '../../utils/asyncHandler';
import {
  getUserController,
  requireSelfOrAdmin,
  updateProfileController,
  listUsersController,
  updateRoleController,
  updateStatusController
} from './users.controller';
import { userIdParamSchema, updateProfileSchema, listUsersQuerySchema, updateRoleSchema, updateStatusSchema } from './users.validation';

const router = Router();

router.use(authenticate);

router.get(
  '/:id',
  validateRequest({ params: userIdParamSchema }),
  requireSelfOrAdmin,
  asyncHandler(getUserController)
);

router.patch(
  '/:id',
  validateRequest({
    params: userIdParamSchema,
    body: updateProfileSchema,
  }),
  requireSelfOrAdmin,
  asyncHandler(updateProfileController),
);

// Only admins can list users.
router.get(
  '/',
  requireAdmin,
  validateRequest({ query: listUsersQuerySchema }),
  asyncHandler(listUsersController),
);

// Privileged operations are admin-only.
router.patch(
  '/:id/role',
  requireAdmin,
  validateRequest({ params: userIdParamSchema, body: updateRoleSchema }),
  asyncHandler(updateRoleController),
);

router.patch(
  '/:id/status',
  requireAdmin,
  validateRequest({ params: userIdParamSchema, body: updateStatusSchema }),
  asyncHandler(updateStatusController),
);

export default router;
