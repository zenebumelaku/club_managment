import { z } from 'zod';
import { paginationQuerySchema } from '../../utils/apiResponse';

// ---- Provider contract (swap implementations without touching the service) ----

export type RegistrarStatus = 'Enrolled' | 'Graduated' | 'Withdrawn';

export interface RegistrarStudent {
  studentId: string; // matches User.identifier, e.g. UGR/4821/15
  fullName: string;
  department: string;
  email: string | null;
  status: RegistrarStatus;
}

export interface RegistrarProvider {
  readonly name: string;
  fetchStudents(): Promise<RegistrarStudent[]>;
}

/** Thrown by providers for problems the admin should see (bad file, bad row, upstream down). */
export class RegistrarProviderError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'RegistrarProviderError';
  }
}

const STATUS_MAP = { enrolled: 'Enrolled', graduated: 'Graduated', withdrawn: 'Withdrawn' } as const;

/** Validates one registrar row (used by the CSV provider; reuse it for other providers). */
export const registrarStudentSchema = z.object({
  studentId: z.string().trim().min(1, 'studentId is required'),
  fullName: z.string().trim().min(1, 'fullName is required'),
  department: z.string().trim().min(1, 'department is required'),
  status: z
    .preprocess((v) => (typeof v === 'string' ? v.trim().toLowerCase() : v), z.enum(['enrolled', 'graduated', 'withdrawn']))
    .transform((v) => STATUS_MAP[v]),
  email: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v ? v : null))
    .pipe(z.string().email().nullable()),
});

// ---- Request validation ----

export const runSyncBodySchema = z
  .object({
    dryRun: z.boolean({ required_error: 'dryRun is required (true or false)' }),
    source: z.enum(['csv']).optional(),
  })
  .strict();

export const historyQuerySchema = paginationQuerySchema;

export const warningsQuerySchema = paginationQuerySchema.extend({
  resolved: z
    .enum(['true', 'false'])
    .transform((v) => v === 'true')
    .optional(),
  jobId: z.string().uuid().optional(),
  studentId: z.string().trim().min(1).max(100).optional(),
});

export const warningIdParamSchema = z.object({ id: z.string().uuid('id must be a UUID') });

export const resolveWarningBodySchema = z
  .object({
    resolution: z.enum(['Applied', 'Dismissed']),
    note: z.string().trim().max(500).optional(),
  })
  .strict();

export type RunSyncInput = z.infer<typeof runSyncBodySchema>;
export type WarningsQuery = z.infer<typeof warningsQuerySchema>;
export type ResolveWarningInput = z.infer<typeof resolveWarningBodySchema>;
