import type { Request, Response } from 'express';
import { sendSuccess } from '../../utils/apiResponse';
import { login } from './auth.service';
import type { LoginInput } from './auth.validation';

export async function loginController(req: Request, res: Response) {
  const result = await login(req.body as LoginInput);

  return sendSuccess(res, result, {
    message: 'Login successful',
  });
}
