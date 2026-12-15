import { z } from 'zod';

export const userIdParamSchema = z.object({
  id: z.string().uuid('id must be a UUID'),
});

export const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  department: z.string().trim().min(2).max(120).optional(),
}).strict().refine((value) => Object.keys(value).length > 0, {
  message: 'Provide at least one field to update',
});

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;