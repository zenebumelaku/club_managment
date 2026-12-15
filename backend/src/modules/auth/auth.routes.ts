import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { validateRequest } from '../../middleware/validateRequest';
import { asyncHandler } from '../../utils/asyncHandler';
import { loginController} from './auth.controller';
import { loginSchema } from './auth.validation';

const router = Router();

router.post('/login', validateRequest({ body: loginSchema }), asyncHandler(loginController));

export default router;
