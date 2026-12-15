import { Router } from 'express';
import { prisma } from '../../config/database';
import { logger } from '../../config/logger';
import { getRequestId, sendError, sendSuccess } from '../../utils/apiResponse';
import { asyncHandler } from '../../utils/asyncHandler';

const router = Router();

// GET /api/v1/health  (public)
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const timestamp = new Date().toISOString();
    const version = process.env.npm_package_version ?? '1.0.0';

    try {
      await prisma.$queryRaw`SELECT 1`;
    } catch (err) {
      logger.error({ err }, 'Health check: database unreachable');
      sendError(res, {
        statusCode: 503,
        code: 'SERVICE_UNAVAILABLE',
        message: 'Database unavailable',
        details: [{ status: 'degraded', db: 'down', timestamp, version }],
        requestId: getRequestId(req),
      });
      return;
    }

    sendSuccess(res, { status: 'ok', db: 'up', timestamp, version }, { message: 'Service healthy' });
  }),
);

export default router;
