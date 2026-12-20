import { Router } from 'express';
import academicYearsRouter from '../modules/academic-years/academicYears.routes';
import auditRouter from '../modules/audit/audit.routes';
import healthRouter from '../modules/health/health.routes';
import registrarRouter from '../modules/registrar-sync/registrar.routes';
import authRouter from '../modules/auth/auth.routes';
import usersRouter from '../modules/users/users.routes';
import clubsRouter from '../modules/clubs/clubs.routes';
import chartersRouter from '../modules/clubs/charters.routes';
import renewalsRouter from '../modules/clubs/renewals.routes';
import reportsRouter from '../modules/clubs/reports.routes';
import {
  clubJoinRequestsRouter,
  joinRequestsRouter,
  myJoinRequestsRouter,
} from '../modules/join-requests/joinRequests.routes';
import {
  clubMembersRouter,
  membersRouter,
  myMembershipsRouter,
} from '../modules/memberships/memberships.routes';
import announcementsRouter from '../modules/announcements/announcements.routes';
import notificationsRouter from '../modules/notifications/notifications.routes';
import eventsRouter from '../modules/events/events.routes';
import facilitiesRouter from '../modules/facilities/facilities.routes';
import attendanceRouter, { myAttendanceRouter } from '../modules/attendance/attendance.routes';
const router = Router();

// Register every module here. Mounted by app.ts under API_PREFIX (default /api/v1).
router.use('/health', healthRouter);
router.use('/audit-logs', auditRouter);
router.use('/academic-years', academicYearsRouter);
router.use('/registrar', registrarRouter);
router.use('/auth', authRouter);
router.use('/users', usersRouter);
router.use('/clubs', clubsRouter);
router.use('/clubs/:clubId/join-requests', clubJoinRequestsRouter);
router.use('/join-requests', joinRequestsRouter);
router.use('/clubs/:clubId/members', clubMembersRouter);
router.use('/members', membersRouter);
router.use('/me/join-requests', myJoinRequestsRouter);
router.use('/me/memberships', myMembershipsRouter);
router.use('/charters', chartersRouter);
router.use('/renewals', renewalsRouter);
router.use('/reports', reportsRouter);
router.use('/announcements', announcementsRouter);
router.use('/notifications', notificationsRouter);
router.use('/events', eventsRouter);
router.use('/events', attendanceRouter);
router.use('/facilities', facilitiesRouter);
router.use('/attendance', attendanceRouter);
router.use('/me', myAttendanceRouter);

export default router;
