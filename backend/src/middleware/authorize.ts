import type { UserRole } from '@prisma/client';
import type { RequestHandler } from 'express';
import { ApiError } from '../utils/errors';

/**
 * Role guard. Must run AFTER `authenticate`.
 * Matching is exact: requireOfficer allows ONLY officers. To allow several roles
 * use authorize('officer', 'admin').
 */
export function authorize(...roles: UserRole[]): RequestHandler {
  return (req, _res, next) => {
    if (!req.user) {
      next(ApiError.unauthorized());
      return;
    }
    if (!roles.includes(req.user.role)) {
      next(ApiError.forbidden());
      return;
    }
    next();
  };
}

export const requireStudent = authorize('student');
export const requireOfficer = authorize('officer');
export const requireAdmin = authorize('admin');
