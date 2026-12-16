import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { authorize, requireOfficer, requireStudent } from '../../middleware/authorize';
import { validateRequest } from '../../middleware/validateRequest';
import { sendSuccess } from '../../utils/apiResponse';
import { asyncHandler } from '../../utils/asyncHandler';
import { auditContext } from '../../utils/audit';
import {
  createJoinRequest,
  decideJoinRequest,
  listClubJoinRequests,
  listMyJoinRequests,
} from './joinRequests.service';
import {
  clubIdParamSchema,
  createJoinRequestSchema,
  decideJoinRequestSchema,
  joinRequestIdParamSchema,
  listJoinRequestsQuerySchema,
  listMyJoinRequestsQuerySchema,
  type CreateJoinRequestInput,
  type DecideJoinRequestInput,
  type ListJoinRequestsQuery,
  type ListMyJoinRequestsQuery,
} from './joinRequests.validation';

/** Mounted at /api/v1/clubs/:clubId/join-requests */
export const clubJoinRequestsRouter = Router({ mergeParams: true });
clubJoinRequestsRouter.use(authenticate);

clubJoinRequestsRouter.post(
  '/',
  requireStudent,
  validateRequest({ params: clubIdParamSchema, body: createJoinRequestSchema }),
  asyncHandler(async (req, res) => {
    const joinRequest = await createJoinRequest(
      req.user!,
      req.params.clubId,
      req.body as CreateJoinRequestInput,
      auditContext(req),
    );
    sendSuccess(res, joinRequest, { message: 'Join request submitted', statusCode: 201 });
  }),
);

clubJoinRequestsRouter.get(
  '/',
  authorize('officer', 'admin'),
  validateRequest({ params: clubIdParamSchema, query: listJoinRequestsQuerySchema }),
  asyncHandler(async (req, res) => {
    const { items, meta } = await listClubJoinRequests(
      req.user!,
      req.params.clubId,
      req.query as unknown as ListJoinRequestsQuery,
    );
    sendSuccess(res, items, { message: 'Join requests retrieved', meta });
  }),
);

/** Mounted at /api/v1/join-requests */
export const joinRequestsRouter = Router();
joinRequestsRouter.use(authenticate);

joinRequestsRouter.patch(
  '/:id/decision',
  requireOfficer,
  validateRequest({ params: joinRequestIdParamSchema, body: decideJoinRequestSchema }),
  asyncHandler(async (req, res) => {
    const result = await decideJoinRequest(
      req.user!,
      req.params.id,
      req.body as DecideJoinRequestInput,
      auditContext(req),
    );
    sendSuccess(res, result, { message: `Join request ${result.status.toLowerCase()}` });
  }),
);

/** Mounted at /api/v1/me/join-requests */
export const myJoinRequestsRouter = Router();
myJoinRequestsRouter.use(authenticate);

myJoinRequestsRouter.get(
  '/',
  validateRequest({ query: listMyJoinRequestsQuerySchema }),
  asyncHandler(async (req, res) => {
    const { items, meta } = await listMyJoinRequests(
      req.user!,
      req.query as unknown as ListMyJoinRequestsQuery,
    );
    sendSuccess(res, items, { message: 'My join requests retrieved', meta });
  }),
);
