
import type { Request, Response, NextFunction } from 'express';
import { sendSuccess } from '../../utils/apiResponse';
import { ApiError } from '../../utils/errors';
import { getUserById } from './users.service';

export function requireSelfOrAdmin(
  req: Request,
  _res: Response,
  next: NextFunction
) {
  if (!req.user) return next(ApiError.unauthorized());

  if (req.user.role !== 'admin' && req.user.id !== req.params.id) {
    return next(ApiError.forbidden('You can only access your own profile'));
  }

  return next();
}

export async function getUserController(req: Request, res: Response) {
  const user = await getUserById(req.params.id);

  return sendSuccess(res, user, {
    message: 'User retrieved',
  });
}
