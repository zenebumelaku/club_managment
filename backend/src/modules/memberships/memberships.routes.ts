import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { authorize } from '../../middleware/authorize';
import { validateRequest } from '../../middleware/validateRequest';
import { sendSuccess } from '../../utils/apiResponse';
import { asyncHandler } from '../../utils/asyncHandler';
import { auditContext } from '../../utils/audit';
import {
  listClubMembers,
  listMyMemberships,
  removeMember,
  updateMemberStatus,
} from './memberships.service';
import {
  clubIdParamSchema,
  listMembersQuerySchema,
  listMyMembershipsQuerySchema,
  memberIdParamSchema,
  updateMemberStatusSchema,
  type ListMembersQuery,
  type ListMyMembershipsQuery,
  type UpdateMemberStatusInput,
} from './memberships.validation';

/** Mounted at /api/v1/clubs/:clubId/members */
export const clubMembersRouter = Router({ mergeParams: true });
clubMembersRouter.use(authenticate);

clubMembersRouter.get(
  '/',
  authorize('officer', 'admin'),
  validateRequest({ params: clubIdParamSchema, query: listMembersQuerySchema }),
  asyncHandler(async (req, res) => {
    const { items, meta } = await listClubMembers(
      req.user!,
      req.params.clubId,
      req.query as unknown as ListMembersQuery,
    );
    sendSuccess(res, items, { message: 'Club members retrieved', meta });
  }),
);

/** Mounted at /api/v1/members */
export const membersRouter = Router();
membersRouter.use(authenticate);

membersRouter.patch(
  '/:id/status',
  authorize('officer', 'admin'),
  validateRequest({ params: memberIdParamSchema, body: updateMemberStatusSchema }),
  asyncHandler(async (req, res) => {
    const updated = await updateMemberStatus(
      req.user!,
      req.params.id,
      req.body as UpdateMemberStatusInput,
      auditContext(req),
    );
    sendSuccess(res, updated, { message: 'Member status updated' });
  }),
);

membersRouter.delete(
  '/:id',
  authorize('officer', 'admin'),
  validateRequest({ params: memberIdParamSchema }),
  asyncHandler(async (req, res) => {
    const result = await removeMember(req.user!, req.params.id, auditContext(req));
    sendSuccess(res, result, { message: 'Inactive member removed' });
  }),
);

/** Mounted at /api/v1/me/memberships */
export const myMembershipsRouter = Router();
myMembershipsRouter.use(authenticate);

myMembershipsRouter.get(
  '/',
  validateRequest({ query: listMyMembershipsQuerySchema }),
  asyncHandler(async (req, res) => {
    const { items, meta } = await listMyMemberships(
      req.user!,
      req.query as unknown as ListMyMembershipsQuery,
    );
    sendSuccess(res, items, { message: 'My memberships retrieved', meta });
  }),
);
