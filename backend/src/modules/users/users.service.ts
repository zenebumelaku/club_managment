import { prisma } from '../../db/client';
import { ApiError } from '../../utils/errors';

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