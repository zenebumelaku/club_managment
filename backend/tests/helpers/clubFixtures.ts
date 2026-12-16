import { randomUUID } from 'crypto';
import bcrypt from 'bcrypt';
import type { ClubCategory, ClubStatus, UserRole } from '@prisma/client';
import { prisma } from '../../src/db/client';
import { signAccessToken } from '../../src/middleware/authenticate';

export const suffix = randomUUID().slice(0, 8);
const passwordHash = bcrypt.hashSync('StrongPass@123', 10);

export interface TestUser {
  id: string;
  email: string;
  token: string;
}

export async function createUser(role: UserRole, label = role as string): Promise<TestUser> {
  const user = await prisma.user.create({
    data: {
      email: `${label}-${suffix}-${randomUUID().slice(0, 6)}@clubtest.example`,
      passwordHash,
      name: `Test ${label}`,
      identifier: `CLUBTEST/${suffix}/${randomUUID().slice(0, 8)}`,
      department: 'Testing',
      role,
    },
  });
  return { id: user.id, email: user.email, token: signAccessToken(user) };
}

/** Re-signs a token after a role change (tokenVersion is unchanged, so the old token still works too). */
export const bearer = (u: TestUser) => ({ Authorization: `Bearer ${u.token}` });

export async function createClub(
  name: string,
  opts: { status?: ClubStatus; category?: ClubCategory; campus?: string; officers?: Array<{ user: TestUser; role?: string; isPrimary?: boolean }>; memberCount?: number } = {},
) {
  const club = await prisma.club.create({
    data: {
      name: `${name} ${suffix}`,
      category: opts.category ?? 'Technology',
      campus: opts.campus ?? '5 Kilo Campus',
      charteredYear: 2020,
      description: `${name} description`,
      status: opts.status ?? 'Active',
      memberCount: opts.memberCount ?? 10,
    },
  });
  for (const [i, o] of (opts.officers ?? []).entries()) {
    await prisma.clubOfficer.create({
      data: { clubId: club.id, userId: o.user.id, role: o.role ?? 'President', isPrimary: o.isPrimary ?? i === 0 },
    });
  }
  return club;
}

export async function createAcademicYear(label: string) {
  return prisma.academicYear.create({
    data: {
      name: `T${suffix}-${label}`,
      startDate: new Date('2090-09-01'),
      endDate: new Date('2091-06-30'),
      isActive: false,
    },
  });
}

/** Removes everything created by a test file (clubs cascade to officers/renewals/reports). */
export async function cleanup() {
  await prisma.club.deleteMany({ where: { name: { contains: suffix } } });
  await prisma.clubCharter.deleteMany({ where: { clubName: { contains: suffix } } });
  await prisma.academicYear.deleteMany({ where: { name: { contains: suffix } } });
  await prisma.user.deleteMany({ where: { email: { contains: suffix } } });
}
