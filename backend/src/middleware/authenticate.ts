import jwt from 'jsonwebtoken';
import type { UserRole } from '@prisma/client';
import { prisma } from '../db/client';
import { env } from '../config/env';
import { asyncHandler } from '../utils/asyncHandler';
import { ApiError } from '../utils/errors';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

interface AccessTokenPayload extends jwt.JwtPayload {
  email?: string;
  role?: UserRole;
  tokenVersion?: number;
}

/** Signs an access token. Used by tests, scripts and (later) the login endpoint. */
export function signAccessToken(user: {
  id: string;
  email: string;
  role: UserRole;
  tokenVersion: number;
}): string {
  return jwt.sign(
    {
      email: user.email,
      role: user.role,
      tokenVersion: user.tokenVersion,
    },
    env.JWT_SECRET,
    {
      subject: user.id,
      algorithm: 'HS256',
      expiresIn: env.JWT_EXPIRES_IN as jwt.SignOptions['expiresIn'],
    }
  );
}

/**
 * Verifies the Bearer JWT, loads the user from the database (so role/status changes
 * take effect immediately) and sets req.user = { id, email, role }.
 * Inactive users are rejected with 403 ACCOUNT_INACTIVE.
 */
export const authenticate = asyncHandler(async (req, _res, next) => {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    throw ApiError.unauthorized('Missing or malformed Authorization header');
  }
  const token = header.slice('Bearer '.length).trim();

  let payload: AccessTokenPayload;
  try {
    const decoded = jwt.verify(token, env.JWT_SECRET, { algorithms: ['HS256'] });
    if (typeof decoded === 'string') throw new Error('unexpected payload');
    payload = decoded;
  } catch {
    throw ApiError.unauthorized('Invalid or expired token');
  }

  if (!payload.sub || !UUID_RE.test(payload.sub)) {
    throw ApiError.unauthorized('Invalid token subject');
  }

  const user = await prisma.user.findUnique({
    where: { id: payload.sub },
    select: {
      id: true,
      email: true,
      role: true,
      status: true,
      tokenVersion: true,
    },
  });

  if (!user) throw ApiError.unauthorized('User no longer exists');

  if (user.status !== 'Active') {
      throw new ApiError(403, 'ACCOUNT_INACTIVE', 'This account is inactive');
    }

  if (
    typeof payload.tokenVersion !== 'number' ||
    payload.tokenVersion !== user.tokenVersion
  ) {
    throw ApiError.unauthorized('Token has been invalidated');
  }

  

  req.user = { id: user.id, email: user.email, role: user.role };
  next();
});
