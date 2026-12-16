import { z } from 'zod';
import { paginationQuerySchema } from '../../utils/apiResponse';

export const clubIdParamSchema = z.object({
  clubId: z.string().uuid('clubId must be a valid UUID'),
});

export const joinRequestIdParamSchema = z.object({
  id: z.string().uuid('id must be a valid UUID'),
});

export const createJoinRequestSchema = z
  .object({
    year: z.string().trim().min(1).max(40).optional(),
    note: z.string().trim().max(500).optional(),
  })
  .strict()
  .default({});

export const listJoinRequestsQuerySchema = paginationQuerySchema.extend({
  status: z.enum(['Pending', 'Approved', 'Rejected', 'all']).default('Pending'),
  search: z.string().trim().max(120).optional(),
});

export const listMyJoinRequestsQuerySchema = paginationQuerySchema.extend({
  status: z.enum(['Pending', 'Approved', 'Rejected']).optional(),
});

export const decideJoinRequestSchema = z
  .object({
    decision: z.enum(['Approved', 'Rejected']),
    note: z.string().trim().max(1000).optional(),
  })
  .strict();

export type CreateJoinRequestInput = z.infer<typeof createJoinRequestSchema>;
export type ListJoinRequestsQuery = z.infer<typeof listJoinRequestsQuerySchema>;
export type ListMyJoinRequestsQuery = z.infer<typeof listMyJoinRequestsQuerySchema>;
export type DecideJoinRequestInput = z.infer<typeof decideJoinRequestSchema>;
