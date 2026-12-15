
import bcrypt from 'bcrypt';
import { prisma } from '../../db/client';
import { signAccessToken } from '../../middleware/authenticate';
import { ApiError } from '../../utils/errors';
import type { LoginInput } from './auth.validation';

const publicUserSelect = {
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

export async function login(input: LoginInput) {
  const user = await prisma.user.findUnique({
    where: { email: input.email },
    select: {
      ...publicUserSelect,
      passwordHash: true,
    },
  });

  // Use the same response for unknown emails and incorrect passwords.
  if (!user) {
    throw ApiError.unauthorized('Invalid email or password');
  }

  const passwordMatches = await bcrypt.compare(
    input.password,
    user.passwordHash
  );

  if (!passwordMatches) {
    throw ApiError.unauthorized('Invalid email or password');
  }

  if (user.status !== 'Active') {
    throw new ApiError(
      403,
      'ACCOUNT_INACTIVE',
      'This account is inactive'
    );
  }

  const accessToken = signAccessToken(user);

  const { passwordHash: _passwordHash, ...safeUser } = user;

  return {
    accessToken,
    tokenType: 'Bearer' as const,
    user: safeUser,
  };
}

export async function getCurrentUser(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: publicUserSelect,
  });
  if (!user) throw ApiError.notFound('User not found');
  return user;
}
