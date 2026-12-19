import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { authorize } from '../../middleware/authorize';
import { validateRequest } from '../../middleware/validateRequest';
import { sendSuccess } from '../../utils/apiResponse';
import { asyncHandler } from '../../utils/asyncHandler';
import { auditContext } from '../../utils/audit';
import {
  announcementIdParamSchema,
  createAnnouncementSchema,
  listAnnouncementsQuerySchema,
  type CreateAnnouncementInput,
  type ListAnnouncementsQuery,
} from './announcements.validation';
import { createAnnouncement, getAnnouncement, listAnnouncements } from './announcements.service';

const router = Router();
router.use(authenticate);

router.post(
  '/',
  authorize('officer', 'admin'),
  validateRequest({ body: createAnnouncementSchema }),
  asyncHandler(async (req, res) => {
    const announcement = await createAnnouncement(
      req.user!,
      req.body as CreateAnnouncementInput,
      auditContext(req),
    );
    sendSuccess(res, announcement, { message: 'Announcement published', statusCode: 201 });
  }),
);

router.get(
  '/',
  validateRequest({ query: listAnnouncementsQuerySchema }),
  asyncHandler(async (req, res) => {
    const { items, meta } = await listAnnouncements(req.user!, req.query as unknown as ListAnnouncementsQuery);
    sendSuccess(res, items, { message: 'Announcements retrieved', meta });
  }),
);

router.get(
  '/:id',
  validateRequest({ params: announcementIdParamSchema }),
  asyncHandler(async (req, res) => {
    sendSuccess(res, await getAnnouncement(req.user!, req.params.id), { message: 'Announcement retrieved' });
  }),
);

export default router;
