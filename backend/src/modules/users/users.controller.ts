
import type { Request, Response, NextFunction } from 'express';
import { sendSuccess, PaginationQuery } from '../../utils/apiResponse';
import { ApiError } from '../../utils/errors';
import { getUserById, updateProfile , listUsers, updateUserRole, updateUserStatus} from './users.service';
import type { UpdateProfileInput, ListUsersQuery, UpdateRoleInput, UpdateStatusInput } from './users.validation';
import { auditContext } from '../../utils/audit';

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

export async function updateProfileController(req: Request, res: Response) {
  const user = await updateProfile(
    req.params.id,
    req.body as UpdateProfileInput,
    auditContext(req),
  );

  return sendSuccess(res, user, {
    message: 'Profile updated',
  });
}

export async function updateRoleController(req: Request, res: Response) {
  return sendSuccess(
    res,
    await updateUserRole(req.params.id, req.body as UpdateRoleInput, auditContext(req)),
    { message: 'User role updated' },
  );
}

export async function listUsersController(req: Request, res: Response) {
  const result = await listUsers(req.query as unknown as ListUsersQuery & PaginationQuery);
  return sendSuccess(res, result.items, { message: 'Users retrieved', meta: result.meta });
}

export async function updateStatusController(req: Request, res: Response) {
  return sendSuccess(
    res,
    await updateUserStatus(req.params.id, req.body as UpdateStatusInput, auditContext(req)),
    { message: 'User status updated' },
  );
}
