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
const router = Router();

// Register every module here. Mounted by app.ts under API_PREFIX (default /api/v1).
router.use('/health', healthRouter);
router.use('/audit-logs', auditRouter);
router.use('/academic-years', academicYearsRouter);
router.use('/registrar', registrarRouter);
router.use('/auth', authRouter);
router.use('/users', usersRouter);
router.use('/clubs', clubsRouter);
router.use('/charters', chartersRouter);
router.use('/renewals', renewalsRouter);
router.use('/reports', reportsRouter);

export default router;
