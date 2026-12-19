import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { validateRequest } from '../../middleware/validateRequest';
import { sendSuccess } from '../../utils/apiResponse';
import { asyncHandler } from '../../utils/asyncHandler';
import { notificationIdParamSchema, listNotificationsQuerySchema, type ListNotificationsQuery } from './notifications.validation';
import { listNotifications, markAllNotificationsRead, markNotificationRead } from './notifications.service';

const router = Router();
router.use(authenticate);

router.get(
  '/',
  validateRequest({ query: listNotificationsQuerySchema }),
  asyncHandler(async (req, res) => {
    const { items, meta } = await listNotifications(req.user!, req.query as unknown as ListNotificationsQuery);
    sendSuccess(res, items, { message: 'Notifications retrieved', meta });
  }),
);

router.patch(
  '/read-all',
  asyncHandler(async (req, res) => {
    sendSuccess(res, await markAllNotificationsRead(req.user!), { message: 'Notifications marked as read' });
  }),
);

router.patch(
  '/:id/read',
  validateRequest({ params: notificationIdParamSchema }),
  asyncHandler(async (req, res) => {
    sendSuccess(res, await markNotificationRead(req.user!, req.params.id), { message: 'Notification marked as read' });
  }),
);

export default router;
