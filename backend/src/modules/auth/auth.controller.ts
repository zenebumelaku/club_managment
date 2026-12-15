import type { Request, Response } from 'express';
import { sendSuccess } from '../../utils/apiResponse';
import { login, getCurrentUser } from './auth.service';
import type { LoginInput } from './auth.validation';

export async function loginController(req: Request, res: Response) {
  const result = await login(req.body as LoginInput);

  return sendSuccess(res, result, {
    message: 'Login successful',
  });
}

export async function meController(req: Request, res: Response) {
  const user = await getCurrentUser(req.user!.id);
  return sendSuccess(res, user, { message: 'Current user retrieved' });
}