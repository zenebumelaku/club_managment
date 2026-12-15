import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { requireAdmin } from '../../middleware/authorize';
import { validateRequest } from '../../middleware/validateRequest';
import { sendSuccess, type PaginationQuery } from '../../utils/apiResponse';
import { asyncHandler } from '../../utils/asyncHandler';
import { auditContext } from '../../utils/audit';
import {
  historyQuerySchema,
  resolveWarningBodySchema,
  runSyncBodySchema,
  warningIdParamSchema,
  warningsQuerySchema,
  type ResolveWarningInput,
  type RunSyncInput,
  type WarningsQuery,
} from './registrar.schema';
import { getSyncHistory, getSyncStatus, listWarnings, resolveWarning, runSync } from './registrar.service';

const router = Router();

// Registrar tools are admin-only (the frontend has no separate "registrar" role).
router.use(authenticate, requireAdmin);

// GET /api/v1/registrar/sync/status
router.get(
  '/sync/status',
  asyncHandler(async (_req, res) => {
    sendSuccess(res, await getSyncStatus(), { message: 'Registrar sync status retrieved' });
  }),
);

// GET /api/v1/registrar/sync/history
router.get(
  '/sync/history',
  validateRequest({ query: historyQuerySchema }),
  asyncHandler(async (req, res) => {
    const { items, meta } = await getSyncHistory(req.query as unknown as PaginationQuery);
    sendSuccess(res, items, { message: 'Registrar sync history retrieved', meta });
  }),
);

// POST /api/v1/registrar/sync   body: { dryRun: boolean, source?: "csv" }
router.post(
  '/sync',
  validateRequest({ body: runSyncBodySchema }),
  asyncHandler(async (req, res) => {
    const input = req.body as RunSyncInput;
    const result = await runSync(input, auditContext(req));
    sendSuccess(res, result, {
      statusCode: 201,
      message: input.dryRun ? 'Dry run completed (nothing was stored except the job summary)' : 'Registrar sync completed',
    });
  }),
);

// GET /api/v1/registrar/warnings?resolved=false&page=1&pageSize=20
router.get(
  '/warnings',
  validateRequest({ query: warningsQuerySchema }),
  asyncHandler(async (req, res) => {
    const { items, meta } = await listWarnings(req.query as unknown as WarningsQuery);
    sendSuccess(res, items, { message: 'Registrar warnings retrieved', meta });
  }),
);

// PATCH /api/v1/registrar/warnings/:id/resolve   body: { resolution: "Applied" | "Dismissed", note?: string }
router.patch(
  '/warnings/:id/resolve',
  validateRequest({ params: warningIdParamSchema, body: resolveWarningBodySchema }),
  asyncHandler(async (req, res) => {
    const warning = await resolveWarning(req.params.id, req.body as ResolveWarningInput, auditContext(req));
    sendSuccess(res, warning, { message: 'Warning resolved' });
  }),
);

export default router;
