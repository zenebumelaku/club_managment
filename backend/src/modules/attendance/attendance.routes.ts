import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { authorize } from '../../middleware/authorize';
import { validateRequest } from '../../middleware/validateRequest';
import { sendSuccess } from '../../utils/apiResponse';
import { asyncHandler } from '../../utils/asyncHandler';
import { auditContext } from '../../utils/audit';
import {
  codeCheckIn,
  listEventAttendance,
  listMyAttendance,
  manualCheckIn,
} from './attendance.service';
import {
  attendanceHistoryQuerySchema,
  codeCheckInSchema,
  eventIdParamSchema,
  manualCheckInSchema,
  type AttendanceHistoryQuery,
  type CodeCheckInInput,
  type ManualCheckInInput,
} from './attendance.validation';

const router = Router();
router.use(authenticate);

router.post(
  '/check-in/code',
  authorize('student'),
  validateRequest({ body: codeCheckInSchema }),
  asyncHandler(async (req, res) => {
    const record = await codeCheckIn(req.user!, req.body as CodeCheckInInput, auditContext(req));
    sendSuccess(res, record, { message: 'Attendance recorded', statusCode: 201 });
  }),
);

router.post(
  '/check-in/manual',
  authorize('officer', 'admin'),
  validateRequest({ body: manualCheckInSchema }),
  asyncHandler(async (req, res) => {
    const record = await manualCheckIn(req.user!, req.body as ManualCheckInInput, auditContext(req));
    sendSuccess(res, record, { message: 'Student attendance recorded', statusCode: 201 });
  }),
);

router.get(
  '/:eventId/attendance',
  validateRequest({ params: eventIdParamSchema, query: attendanceHistoryQuerySchema }),
  asyncHandler(async (req, res) => {
    const { items, meta } = await listEventAttendance(
      req.user!,
      req.params.eventId,
      req.query as unknown as AttendanceHistoryQuery,
    );
    sendSuccess(res, items, { message: 'Event attendance retrieved', meta });
  }),
);

export const myAttendanceRouter = Router();
myAttendanceRouter.use(authenticate);

myAttendanceRouter.get(
  '/attendance',
  validateRequest({ query: attendanceHistoryQuerySchema }),
  asyncHandler(async (req, res) => {
    const { items, meta } = await listMyAttendance(
      req.user!,
      req.query as unknown as AttendanceHistoryQuery,
    );
    sendSuccess(res, items, { message: 'My attendance history retrieved', meta });
  }),
);

export default router;
