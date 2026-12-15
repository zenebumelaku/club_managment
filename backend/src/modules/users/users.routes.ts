
import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { validateRequest } from '../../middleware/validateRequest';
import { asyncHandler } from '../../utils/asyncHandler';
import {
  getUserController,
  requireSelfOrAdmin,
  updateProfileController,
} from './users.controller';
import { userIdParamSchema, updateProfileSchema } from './users.validation';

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


export default router;
