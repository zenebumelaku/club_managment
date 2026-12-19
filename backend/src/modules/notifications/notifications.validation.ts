import { z } from 'zod';
import { paginationQuerySchema } from '../../utils/apiResponse';

export const notificationIdParamSchema = z.object({
  id: z.string().uuid('id must be a UUID'),
});

export const listNotificationsQuerySchema = paginationQuerySchema.extend({
  unreadOnly: z
    .enum(['true', 'false'])
    .transform((value) => value === 'true')
    .optional(),
});

export type ListNotificationsQuery = z.infer<typeof listNotificationsQuerySchema>;
