import { z } from 'zod';
import { paginationQuerySchema } from '../../utils/apiResponse';

const dateOnly = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD')
  .refine((v) => {
    const d = new Date(`${v}T00:00:00Z`);
    return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
  }, 'Invalid calendar date');

const name = z
  .string()
  .trim()
  .regex(/^\d{4}\/\d{2}$/, 'Use the format YYYY/YY, e.g. 2026/27');

export const idParamSchema = z.object({ id: z.string().uuid('id must be a UUID') });

export const listAcademicYearsQuerySchema = paginationQuerySchema;

export const createAcademicYearSchema = z
  .object({ name, startDate: dateOnly, endDate: dateOnly })
  .strict()
  .refine((v) => v.endDate > v.startDate, { message: 'endDate must be after startDate', path: ['endDate'] });

export const updateAcademicYearSchema = z
  .object({ name: name.optional(), startDate: dateOnly.optional(), endDate: dateOnly.optional() })
  .strict()
  .refine((v) => Object.keys(v).length > 0, { message: 'Provide at least one field to update' });

export type CreateAcademicYearInput = z.infer<typeof createAcademicYearSchema>;
export type UpdateAcademicYearInput = z.infer<typeof updateAcademicYearSchema>;
