import { prisma } from '../../db/client';
import { ApiError } from '../../utils/errors';
import { recordAudit, type AuditEntry } from '../../utils/audit';
import type { UpdateProfileInput } from './users.validation';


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