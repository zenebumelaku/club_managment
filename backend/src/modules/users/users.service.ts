import { prisma } from '../../db/client';
import { ApiError } from '../../utils/errors';
import {
  buildPaginationMeta,
  paginationArgs,
} from '../../utils/apiResponse';
import { recordAudit, type AuditEntry } from '../../utils/audit';
import type { UpdateProfileInput, ListUsersQuery, UpdateRoleInput, UpdateStatusInput } from './users.validation';


type AuditContext = Pick<AuditEntry, 'actorId' | 'actorRole' | 'requestId'>;

const userSelect = {
  id: true,
  email: true,
  name: true,
  identifier: true,
  department: true,
  role: true,
  status: true,
  createdAt: true,
  updatedAt: true,
} as const;

export async function getUserById(id: string) {
  const user = await prisma.user.findUnique({
    where: { id },
    select: userSelect,
  });

  if (!user) {
    throw ApiError.notFound('User not found');
  }

  return user;
}

export async function updateProfile(
  id: string,
  input: UpdateProfileInput,
  ctx: AuditContext,
) {
  return prisma.$transaction(async (tx) => {
    const before = await tx.user.findUnique({
      where: { id },
      select: userSelect,
    });

    if (!before) {
      throw ApiError.notFound('User not found');
    }

    const updated = await tx.user.update({
      where: { id },
      data: input,
      select: userSelect,
    });

    await recordAudit({
      ...ctx,
      action: 'user.profile.update',
      entityType: 'User',
      entityId: id,
      metadata: {
        before: {
          name: before.name,
          department: before.department,
        },
        after: input,
      },
    }, tx);

    return updated;
  });
}

export async function updateUserRole(
  id: string,
  input: UpdateRoleInput,
  ctx: AuditContext,
) {
  // Prevent an admin from changing their own role.
  if (ctx.actorId === id) {
    throw ApiError.forbidden('You cannot change your own role');
  }

  return prisma.$transaction(async (tx) => {
    const before = await tx.user.findUnique({
      where: { id },
      select: { role: true },
    });

    if (!before) {
      throw ApiError.notFound('User not found');
    }

    const updated = await tx.user.update({
      where: { id },
      data: { role: input.role },
      select: userSelect,
    });

    await recordAudit({
      ...ctx,
      action: 'user.role.update',
      entityType: 'User',
      entityId: id,
      metadata: {
        before: before.role,
        after: input.role,
      },
    }, tx);

    return updated;
  });
}

export async function listUsers(query: ListUsersQuery) {
  const where = {
    ...(query.role ? { role: query.role } : {}),
    ...(query.search
      ? {
          OR: [
            { name: { contains: query.search, mode: 'insensitive' as const } },
            { email: { contains: query.search, mode: 'insensitive' as const } },
            { identifier: { contains: query.search, mode: 'insensitive' as const } },
          ],
        }
      : {}),
  };

  const [items, total] = await Promise.all([
    prisma.user.findMany({
      where,
      select: userSelect,
      orderBy: { name: 'asc' },
      ...paginationArgs(query),
    }),
    prisma.user.count({ where }),
  ]);

  return {
    items,
    meta: buildPaginationMeta(query.page, query.pageSize, total),
  };
}

export async function updateUserStatus(id: string, input: UpdateStatusInput, ctx: AuditContext) {
  if (ctx.actorId === id) throw ApiError.forbidden('You cannot change your own account status');
  return prisma.$transaction(async (tx) => {
    const before = await tx.user.findUnique({ where: { id }, select: { status: true } });
    if (!before) throw ApiError.notFound('User not found');
    const updated = await tx.user.update({
      where: { id },
      data: {
        status: input.status,
        // Also invalidate existing sessions immediately when deactivating/reactivating.
        tokenVersion: { increment: 1 },
      },
      select: userSelect,
    });
    await recordAudit({
      ...ctx,
      action: 'user.status.update',
      entityType: 'User',
      entityId: id,
      metadata: { before: before.status, after: input.status, sessionsInvalidated: true },
    }, tx);
    return updated;
  });
}
