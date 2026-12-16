import type { Prisma } from '@prisma/client';

export const memberInclude = {
  user: {
    select: {
      id: true,
      name: true,
      identifier: true,
      email: true,
      department: true,
    },
  },
  club: {
    select: {
      id: true,
      name: true,
      status: true,
    },
  },
} satisfies Prisma.ClubMemberInclude;

export type ClubMemberWithRelations = Prisma.ClubMemberGetPayload<{
  include: typeof memberInclude;
}>;

/** Serializes a ClubMember record with UTC ISO timestamps matching the frontend shape. */
export function serializeMember(m: ClubMemberWithRelations) {
  return {
    id: m.id,
    clubId: m.clubId,
    clubName: m.club.name,
    userId: m.userId,
    name: m.user.name,
    studentId: m.user.identifier,
    email: m.user.email,
    department: m.user.department,
    year: m.year,
    joinDate: m.joinedAt.toISOString(),
    status: m.status,
    deactivatedAt: m.deactivatedAt ? m.deactivatedAt.toISOString() : null,
    createdAt: m.createdAt.toISOString(),
    updatedAt: m.updatedAt.toISOString(),
  };
}
