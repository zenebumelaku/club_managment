import { z } from 'zod';
import { paginationQuerySchema } from '../../utils/apiResponse';

const announcementText = (max: number) => z.string().trim().min(1).max(max);

export const announcementIdParamSchema = z.object({
  id: z.string().uuid('id must be a UUID'),
});

export const listAnnouncementsQuerySchema = paginationQuerySchema.extend({
  clubId: z.string().uuid('clubId must be a UUID').optional(),
});

/**
 * `content` is the canonical request field. `body` is accepted as a small
 * compatibility convenience for clients that use that common announcement term.
 */
export const createAnnouncementSchema = z
  .object({
    title: announcementText(200),
    content: announcementText(10000).optional(),
    body: announcementText(10000).optional(),
    clubId: z.string().uuid('clubId must be a UUID').nullable().optional(),
    isUniversityWide: z.boolean().default(false),
  })
  .strict()
  .superRefine((value, ctx) => {
    if (!value.content && !value.body) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['content'], message: 'content is required' });
    }
    if (value.content && value.body) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['content'], message: 'Use either content or body, not both' });
    }
    if (value.isUniversityWide && value.clubId) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['clubId'], message: 'University-wide announcements cannot target a club' });
    }
    if (!value.isUniversityWide && !value.clubId) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['clubId'], message: 'clubId is required for club announcements' });
    }
  })
  .transform((value) => ({
    title: value.title,
    content: value.content ?? value.body!,
    clubId: value.clubId ?? undefined,
    isUniversityWide: value.isUniversityWide,
  }));

export type CreateAnnouncementInput = z.infer<typeof createAnnouncementSchema>;
export type ListAnnouncementsQuery = z.infer<typeof listAnnouncementsQuerySchema>;
