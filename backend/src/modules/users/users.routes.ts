
import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { validateRequest } from '../../middleware/validateRequest';
import { asyncHandler } from '../../utils/asyncHandler';
import {
  getUserController,
  requireSelfOrAdmin,
} from './users.controller';
import { userIdParamSchema } from './users.validation';

const router = Router();

router.use(authenticate);

router.get(
  '/:id',
  validateRequest({ params: userIdParamSchema }),
  requireSelfOrAdmin,
  asyncHandler(getUserController)
);

export default router;
