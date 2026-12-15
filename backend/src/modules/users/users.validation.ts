import { z } from 'zod';
import { paginationQuerySchema } from '../../utils/apiResponse';
import { UserRole } from '@prisma/client';

export const userIdParamSchema = z.object({
  id: z.string().uuid('id must be a UUID'),
});

export const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  department: z.string().trim().min(2).max(120).optional(),
}).strict().refine((value) => Object.keys(value).length > 0, {
  message: 'Provide at least one field to update',
});

export const listUsersQuerySchema = paginationQuerySchema.extend({
  role: z.nativeEnum(UserRole).optional(),
  search: z.string().trim().max(100).optional(),
});

export const updateRoleSchema = z.object({
  role: z.nativeEnum(UserRole),
}).strict();

export const updateStatusSchema = z.object({
  status: z.enum(['Active', 'Inactive']),
}).strict();

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
export type ListUsersQuery = z.infer<typeof listUsersQuerySchema>;
export type UpdateRoleInput = z.infer<typeof updateRoleSchema>;
export type UpdateStatusInput = z.infer<typeof updateStatusSchema>;