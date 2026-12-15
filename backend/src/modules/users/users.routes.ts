
import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { requireAdmin } from '../../middleware/authorize';
import { validateRequest } from '../../middleware/validateRequest';
import { asyncHandler } from '../../utils/asyncHandler';
import {
  getUserController,
  requireSelfOrAdmin,
  updateProfileController,
  listUsersController
} from './users.controller';
import { userIdParamSchema, updateProfileSchema, listUsersQuerySchema } from './users.validation';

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

export default router;
