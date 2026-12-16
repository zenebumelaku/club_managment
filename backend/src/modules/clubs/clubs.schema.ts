import { z } from 'zod';
import { paginationQuerySchema } from '../../utils/apiResponse';

const optionalText = (max: number) => z.string().trim().max(max).nullable().optional();

export const clubIdParamSchema = z.object({
  id: z.string().uuid('id must be a UUID'),
});

export const officerIdParamsSchema = z.object({
  id: z.string().uuid('Club ID must be a UUID'),
  officerId: z.string().uuid('Officer assignment ID must be a UUID'),
});

export const listClubsQuerySchema = paginationQuerySchema.extend({
  search: z.string().trim().max(100).optional(),
  category: z.string().trim().max(80).optional(),
  campus: z.string().trim().max(120).optional(),
  status: z.enum(['Active', 'PendingRenewal', 'Suspended']).optional(),
});

export const createClubSchema = z.object({
  name: z.string().trim().min(2).max(120),
  category: z.string().trim().min(2).max(80),
  campus: z.string().trim().min(2).max(120),
  description: z.string().trim().min(10).max(3000),
  email: z.string().trim().email().optional(),
  phone: optionalText(40),
  telegramUrl: z.string().url().optional(),
  meetingSchedule: optionalText(300),
  constitutionUrl: z.string().url().optional(),
}).strict();

export const updateClubSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  category: z.string().trim().min(2).max(80).optional(),
  campus: z.string().trim().min(2).max(120).optional(),
  description: z.string().trim().min(10).max(3000).optional(),
  email: z.string().trim().email().nullable().optional(),
  phone: optionalText(40),
  telegramUrl: z.string().url().nullable().optional(),
  meetingSchedule: optionalText(300),
  constitutionUrl: z.string().url().nullable().optional(),
}).strict().refine((value) => Object.keys(value).length > 0, {
  message: 'Provide at least one field to update',
});

export const updateClubStatusSchema = z.object({
  status: z.enum(['Active', 'Suspended', 'PendingRenewal']),
  reason: z.string().trim().min(3).max(500),
}).strict();

export const addClubOfficerSchema = z.object({
  userId: z.string().uuid('userId must be a valid UUID'),
  position: z.string().trim().min(2).max(80),
  isPrimary: z.boolean().default(false),
}).strict();

export type ListClubsQuery = z.infer<typeof listClubsQuerySchema>;
export type CreateClubInput = z.infer<typeof createClubSchema>;
export type UpdateClubInput = z.infer<typeof updateClubSchema>;
export type UpdateClubStatusInput = z.infer<typeof updateClubStatusSchema>;
export type AddClubOfficerInput = z.infer<typeof addClubOfficerSchema>;
