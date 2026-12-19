import { z } from 'zod';
import { paginationQuerySchema } from '../../utils/apiResponse';

export const idParamSchema = z.object({ id: z.string().uuid() });
export const eventQuerySchema = paginationQuerySchema.extend({ upcoming: z.enum(['true', 'false']).transform((v) => v === 'true').optional() });
export const createEventSchema = z.object({
  clubId: z.string().uuid(), title: z.string().trim().min(3).max(160),
  description: z.string().trim().min(1).max(5000), location: z.string().trim().min(1).max(240),
  startsAt: z.string().datetime(), endsAt: z.string().datetime(), capacity: z.number().int().positive().max(100000),
}).strict().refine((v) => new Date(v.endsAt) > new Date(v.startsAt), { path: ['endsAt'], message: 'endsAt must follow startsAt' });
export const updateEventSchema = z.object({ title: z.string().trim().min(3).max(160).optional(), description: z.string().trim().min(1).max(5000).optional(), location: z.string().trim().min(1).max(240).optional(), startsAt: z.string().datetime().optional(), endsAt: z.string().datetime().optional(), capacity: z.number().int().positive().max(100000).optional() }).strict().refine((v) => Object.keys(v).length > 0, 'Provide fields to update');
export const approvalSchema = z.object({ decision: z.enum(['approve', 'reject']), note: z.string().trim().max(1000).optional() }).strict();
export type CreateEventInput = z.infer<typeof createEventSchema>;
