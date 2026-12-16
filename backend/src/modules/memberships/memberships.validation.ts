import { z } from 'zod';
import { paginationQuerySchema } from '../../utils/apiResponse';

export const clubIdParamSchema = z.object({
  clubId: z.string().uuid('clubId must be a valid UUID'),
});

export const memberIdParamSchema = z.object({
  id: z.string().uuid('id must be a valid UUID'),
});

export const listMembersQuerySchema = paginationQuerySchema.extend({
  search: z.string().trim().max(120).optional(),
  status: z.enum(['Active', 'Officer', 'Inactive']).optional(),
  department: z.string().trim().max(120).optional(),
  year: z.string().trim().max(40).optional(),
});

export const listMyMembershipsQuerySchema = paginationQuerySchema.extend({
  status: z.enum(['Active', 'Officer', 'Inactive']).optional(),
});

export const updateMemberStatusSchema = z
  .object({
    status: z.enum(['Active', 'Inactive']),
  })
  .strict();

export type ListMembersQuery = z.infer<typeof listMembersQuerySchema>;
export type ListMyMembershipsQuery = z.infer<typeof listMyMembershipsQuerySchema>;
export type UpdateMemberStatusInput = z.infer<typeof updateMemberStatusSchema>;
