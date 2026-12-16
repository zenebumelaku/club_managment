import type { Prisma } from '@prisma/client';

export const joinRequestInclude = {
  user: {
    select: {
      id: true,
      name: true,
      identifier: true,
      email: true,
      department: true,
      status: true,
    },
  },
  club: {
    select: {
      id: true,
      name: true,
      status: true,
    },
  },
} satisfies Prisma.JoinRequestInclude;

export type JoinRequestWithRelations = Prisma.JoinRequestGetPayload<{
  include: typeof joinRequestInclude;
}>;

/** Serializes a JoinRequest record with UTC ISO timestamps matching the frontend shape. */
export function serializeJoinRequest(r: JoinRequestWithRelations) {
  return {
    id: r.id,
    clubId: r.clubId,
    clubName: r.club.name,
    userId: r.userId,
    studentName: r.user.name,
    studentId: r.user.identifier,
    email: r.user.email,
    department: r.user.department,
    year: r.year,
    note: r.note,
    requestedOn: r.createdAt.toISOString(),
    status: r.status,
    decisionNote: r.decisionNote,
    decidedById: r.decidedById,
    decidedAt: r.decidedAt ? r.decidedAt.toISOString() : null,
    createdAt: r.createdAt.toISOString(),
    updatedAt: r.updatedAt.toISOString(),
  };
}
