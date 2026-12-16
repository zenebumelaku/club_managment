import { z } from 'zod';
import { paginationQuerySchema } from '../../utils/apiResponse';
import { CATEGORY_LABELS, CLUB_STATUS_LABELS, REPORT_STATUS_LABELS } from './clubs.mappers';

const trimmed = (min: number, max: number) => z.string().trim().min(min).max(max);
const optionalText = (max: number) => z.string().trim().max(max).nullable().optional();

export const idParamSchema = z.object({ id: z.string().uuid('id must be a UUID') });
export const officerParamSchema = z.object({
  id: z.string().uuid('id must be a UUID'),
  officerId: z.string().uuid('officerId must be a UUID'),
});

const category = z.enum(CATEGORY_LABELS);
const currentYear = new Date().getUTCFullYear();

// ---------------- Clubs ----------------

export const listClubsQuerySchema = paginationQuerySchema.extend({
  search: z.string().trim().max(100).optional(),
  category: category.optional(),
  campus: z.string().trim().max(120).optional(),
  status: z.enum(CLUB_STATUS_LABELS).optional(),
  sortBy: z.enum(['name', 'memberCount', 'charteredYear']).default('name'),
  sortOrder: z.enum(['asc', 'desc']).default('asc'),
});

export const createClubSchema = z
  .object({
    name: trimmed(3, 120),
    category,
    campus: trimmed(2, 120),
    charteredYear: z.number().int().min(1950).max(currentYear + 1).default(currentYear),
    description: z.string().trim().max(2000).default(''),
    telegramUrl: z.string().trim().url().max(300).nullable().optional(),
    email: z.string().trim().email().max(200).nullable().optional(),
    iconName: trimmed(1, 60).optional(),
    meetingSchedule: optionalText(200),
    constitutionFile: optionalText(255),
    memberCount: z.number().int().min(0).default(0),
    officerUserId: z.string().uuid().optional(), // becomes primary "President"
  })
  .strict();

/** Fields a club's own officers may edit. */
export const OFFICER_EDITABLE_FIELDS = [
  'description',
  'telegramUrl',
  'email',
  'iconName',
  'meetingSchedule',
  'constitutionFile',
] as const;

/** Fields only an admin may edit. */
export const ADMIN_ONLY_FIELDS = ['name', 'category', 'campus', 'charteredYear', 'memberCount', 'constitutionVerified'] as const;

export const updateClubSchema = z
  .object({
    description: z.string().trim().max(2000).optional(),
    telegramUrl: z.string().trim().url().max(300).nullable().optional(),
    email: z.string().trim().email().max(200).nullable().optional(),
    iconName: trimmed(1, 60).optional(),
    meetingSchedule: optionalText(200),
    constitutionFile: optionalText(255),
    // admin-only (enforced in the service, 403 for officers)
    name: trimmed(3, 120).optional(),
    category: category.optional(),
    campus: trimmed(2, 120).optional(),
    charteredYear: z.number().int().min(1950).max(currentYear + 1).optional(),
    memberCount: z.number().int().min(0).optional(),
    constitutionVerified: z.boolean().optional(),
  })
  .strict()
  .refine((v) => Object.keys(v).length > 0, { message: 'Provide at least one field to update' });

export const changeStatusSchema = z
  .object({
    status: z.enum(['Active', 'Suspended']),
    reason: z.string().trim().min(3).max(500).optional(),
  })
  .strict()
  .refine((v) => v.status !== 'Suspended' || !!v.reason, {
    message: 'A reason is required when suspending a club',
    path: ['reason'],
  });

// ---------------- Officers ----------------

export const addOfficerSchema = z
  .object({
    userId: z.string().uuid(),
    role: trimmed(2, 80),
    isPrimary: z.boolean().default(false),
  })
  .strict();

// ---------------- Charters ----------------

export const createCharterSchema = z
  .object({
    clubName: trimmed(3, 120),
    campus: trimmed(2, 120),
    category,
    description: z.string().trim().max(2000).default(''),
    foundingMembers: z.number().int().min(1).max(10000),
    constitutionFile: optionalText(255),
  })
  .strict();

export const listChartersQuerySchema = paginationQuerySchema.extend({
  status: z.enum(['Pending', 'Approved', 'Rejected']).optional(),
});

export const decisionSchema = z
  .object({
    decision: z.enum(['Approved', 'Rejected']),
    note: z.string().trim().min(3).max(1000).optional(),
  })
  .strict()
  .refine((v) => v.decision !== 'Rejected' || !!v.note, {
    message: 'A note is required when rejecting',
    path: ['note'],
  });

// ---------------- Renewals ----------------

export const createRenewalSchema = z
  .object({
    clubId: z.string().uuid(),
    academicYearId: z.string().uuid().optional(), // defaults to the active academic year
    note: z.string().trim().max(1000).default(''),
  })
  .strict();

export const listRenewalsQuerySchema = paginationQuerySchema.extend({
  status: z.enum(['Pending', 'Approved', 'Rejected']).optional(),
  clubId: z.string().uuid().optional(),
});

// ---------------- Reports ----------------

export const createReportSchema = z
  .object({
    clubId: z.string().uuid(),
    fileName: trimmed(3, 255),
    reportType: trimmed(2, 120),
    periodOrEvent: trimmed(2, 200),
    summary: z.string().trim().max(3000).default(''),
  })
  .strict();

export const listReportsQuerySchema = paginationQuerySchema.extend({
  status: z.enum(REPORT_STATUS_LABELS).optional(),
  clubId: z.string().uuid().optional(),
});

export const reviewReportSchema = z
  .object({ note: z.string().trim().max(1000).optional() })
  .strict();

export type ListClubsQuery = z.infer<typeof listClubsQuerySchema>;
export type CreateClubInput = z.infer<typeof createClubSchema>;
export type UpdateClubInput = z.infer<typeof updateClubSchema>;
export type ChangeStatusInput = z.infer<typeof changeStatusSchema>;
export type AddOfficerInput = z.infer<typeof addOfficerSchema>;
export type CreateCharterInput = z.infer<typeof createCharterSchema>;
export type ListChartersQuery = z.infer<typeof listChartersQuerySchema>;
export type DecisionInput = z.infer<typeof decisionSchema>;
export type CreateRenewalInput = z.infer<typeof createRenewalSchema>;
export type ListRenewalsQuery = z.infer<typeof listRenewalsQuerySchema>;
export type CreateReportInput = z.infer<typeof createReportSchema>;
export type ListReportsQuery = z.infer<typeof listReportsQuerySchema>;
export type ReviewReportInput = z.infer<typeof reviewReportSchema>;
