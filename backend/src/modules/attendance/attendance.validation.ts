import { z } from 'zod';
import { paginationQuerySchema } from '../../utils/apiResponse';

export const eventIdParamSchema = z.object({
  eventId: z.string().uuid('eventId must be a valid UUID'),
});

export const codeCheckInSchema = z
  .object({
    code: z.string().trim().min(1).max(80).optional(),
    eventCode: z.string().trim().min(1).max(80).optional(),
  })
  .strict()
  .refine((value) => Boolean(value.code || value.eventCode), {
    message: 'A valid event code is required',
  });

export const manualCheckInSchema = z
  .object({
    eventId: z.string().uuid('eventId must be a valid UUID'),
    studentId: z.string().trim().min(1).max(120).optional(),
    studentName: z.string().trim().min(1).max(120).optional(),
    studentQuery: z.string().trim().min(1).max(120).optional(),
  })
  .strict()
  .refine((value) => Boolean(value.studentId || value.studentName || value.studentQuery), {
    message: 'Student ID or name is required',
  });

export const attendanceHistoryQuerySchema = paginationQuerySchema;

export type CodeCheckInInput = z.infer<typeof codeCheckInSchema>;
export type ManualCheckInInput = z.infer<typeof manualCheckInSchema>;
export type AttendanceHistoryQuery = z.infer<typeof attendanceHistoryQuerySchema>;
