import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { mockTx, mockPrisma } = vi.hoisted(() => {
  process.env.DATABASE_URL ??= 'postgresql://test:test@localhost:5432/unisphere_test?schema=public';

  const tx = {
    club: {
      findUnique: vi.fn(),
      update: vi.fn(),
    },
    user: {
      findUnique: vi.fn(),
    },
    clubOfficer: {
      findUnique: vi.fn(),
    },
    clubMember: {
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
    joinRequest: {
      findFirst: vi.fn(),
      findUnique: vi.fn(),
      findUniqueOrThrow: vi.fn(),
      create: vi.fn(),
      updateMany: vi.fn(),
    },
    auditLog: { create: vi.fn() },
    activityLog: { create: vi.fn() },
    $executeRaw: vi.fn(),
  };

  const prismaMock = {
    user: { findUnique: vi.fn() },
    club: { findUnique: vi.fn() },
    clubOfficer: { findUnique: vi.fn() },
    clubMember: { findMany: vi.fn(), count: vi.fn() },
    joinRequest: { findMany: vi.fn(), count: vi.fn() },
    $transaction: vi.fn(async (cb: (client: typeof tx) => Promise<unknown>) => cb(tx)),
  };

  return { mockTx: tx, mockPrisma: prismaMock };
});

vi.mock('../src/db/client', () => ({
  prisma: mockPrisma,
  checkDatabase: vi.fn(),
  disconnectDatabase: vi.fn(),
}));

import { app } from '../src/app';
import { signAccessToken } from '../src/middleware/authenticate';

const CLUB_ID = '11111111-1111-4111-8111-111111111111';
const STUDENT_ID = '22222222-2222-4222-8222-222222222222';
const OFFICER_ID = '33333333-3333-4333-8333-333333333333';
const OTHER_OFFICER_ID = '66666666-6666-4666-8666-666666666666';
const ADMIN_ID = '77777777-7777-4777-8777-777777777777';
const REQ_ID = '44444444-4444-4444-8444-444444444444';
const MEMBER_ID = '55555555-5555-4555-8555-555555555555';

const studentUser = {
  id: STUDENT_ID,
  email: 'student@aau.edu.et',
  role: 'student' as const,
  status: 'Active' as const,
  tokenVersion: 0,
};

const officerUser = {
  id: OFFICER_ID,
  email: 'officer@aau.edu.et',
  role: 'officer' as const,
  status: 'Active' as const,
  tokenVersion: 0,
};

const otherOfficerUser = {
  id: OTHER_OFFICER_ID,
  email: 'other.officer@aau.edu.et',
  role: 'officer' as const,
  status: 'Active' as const,
  tokenVersion: 0,
};

const adminUser = {
  id: ADMIN_ID,
  email: 'admin@aau.edu.et',
  role: 'admin' as const,
  status: 'Active' as const,
  tokenVersion: 0,
};

const now = new Date('2026-12-16T18:00:00.000Z');

function sampleJoinRequest(overrides: Record<string, unknown> = {}) {
  return {
    id: REQ_ID,
    clubId: CLUB_ID,
    userId: STUDENT_ID,
    year: 'Year 3',
    note: 'Hello',
    status: 'Pending',
    decisionNote: null,
    decidedById: null,
    decidedAt: null,
    createdAt: now,
    updatedAt: now,
    user: {
      id: STUDENT_ID,
      name: 'Abebe Bikila',
      identifier: 'UGR/4821/15',
      email: 'abebe.bikila@aau.edu.et',
      department: 'Software Engineering',
      status: 'Active',
    },
    club: { id: CLUB_ID, name: 'Robotics', status: 'Active' },
    ...overrides,
  };
}

function sampleMember(overrides: Record<string, unknown> = {}) {
  return {
    id: MEMBER_ID,
    clubId: CLUB_ID,
    userId: STUDENT_ID,
    year: 'Year 3',
    status: 'Active',
    joinedAt: now,
    deactivatedAt: null,
    deactivatedById: null,
    createdAt: now,
    updatedAt: now,
    user: {
      id: STUDENT_ID,
      name: 'Abebe Bikila',
      identifier: 'UGR/4821/15',
      email: 'abebe.bikila@aau.edu.et',
      department: 'Software Engineering',
    },
    club: { id: CLUB_ID, name: 'Robotics', status: 'Active' },
    ...overrides,
  };
}

describe('membership & join-request unit tests (no DB required)', () => {
  const studentToken = signAccessToken(studentUser);
  const officerToken = signAccessToken(officerUser);
  const otherOfficerToken = signAccessToken(otherOfficerUser);
  const adminToken = signAccessToken(adminUser);

  beforeEach(() => {
    vi.clearAllMocks();
    mockPrisma.user.findUnique.mockImplementation(async ({ where }: { where: { id: string } }) => {
      if (where.id === STUDENT_ID) return studentUser;
      if (where.id === OFFICER_ID) return officerUser;
      if (where.id === OTHER_OFFICER_ID) return otherOfficerUser;
      if (where.id === ADMIN_ID) return adminUser;
      return null;
    });
  });

  it('rejects unauthenticated requests and enforces role guards', async () => {
    expect((await request(app).post(`/api/v1/clubs/${CLUB_ID}/join-requests`).send({})).status).toBe(401);
    expect(
      (
        await request(app)
          .post(`/api/v1/clubs/${CLUB_ID}/join-requests`)
          .set('Authorization', `Bearer ${officerToken}`)
          .send({})
      ).status,
    ).toBe(403);
    expect(
      (
        await request(app)
          .get(`/api/v1/clubs/${CLUB_ID}/members`)
          .set('Authorization', `Bearer ${studentToken}`)
      ).status,
    ).toBe(403);
    expect(
      (
        await request(app)
          .patch(`/api/v1/join-requests/${REQ_ID}/decision`)
          .set('Authorization', `Bearer ${adminToken}`)
          .send({ decision: 'Approved' })
      ).status,
    ).toBe(403);
  });

  it('rejects invalid UUID params and invalid request bodies with 400 VALIDATION_ERROR', async () => {
    const badJoin = await request(app)
      .post('/api/v1/clubs/not-a-uuid/join-requests')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({});
    expect(badJoin.status).toBe(400);
    expect(badJoin.body.error.code).toBe('VALIDATION_ERROR');

    const badDecision = await request(app)
      .patch(`/api/v1/join-requests/${REQ_ID}/decision`)
      .set('Authorization', `Bearer ${officerToken}`)
      .send({ decision: 'Maybe' });
    expect(badDecision.status).toBe(400);
    expect(badDecision.body.error.code).toBe('VALIDATION_ERROR');

    const badMemberStatus = await request(app)
      .patch(`/api/v1/members/${MEMBER_ID}/status`)
      .set('Authorization', `Bearer ${officerToken}`)
      .send({ status: 'Officer' });
    expect(badMemberStatus.status).toBe(400);
    expect(badMemberStatus.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('blocks join requests when the club is suspended', async () => {
    mockTx.club.findUnique.mockResolvedValue({ status: 'Suspended' });

    const res = await request(app)
      .post(`/api/v1/clubs/${CLUB_ID}/join-requests`)
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ year: 'Year 3' });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('CLUB_SUSPENDED');
  });

  it('prevents duplicate pending join requests and already-member join requests', async () => {
    mockTx.club.findUnique.mockResolvedValue({ id: CLUB_ID, name: 'Robotics', status: 'Active' });
    mockTx.user.findUnique.mockResolvedValue({ id: STUDENT_ID, status: 'Active' });

    mockTx.clubMember.findUnique.mockResolvedValue({ id: MEMBER_ID, status: 'Active' });
    const alreadyMember = await request(app)
      .post(`/api/v1/clubs/${CLUB_ID}/join-requests`)
      .set('Authorization', `Bearer ${studentToken}`)
      .send({});
    expect(alreadyMember.status).toBe(409);

    mockTx.clubMember.findUnique.mockResolvedValue(null);
    mockTx.joinRequest.findFirst.mockResolvedValue({ id: REQ_ID });
    const dupPending = await request(app)
      .post(`/api/v1/clubs/${CLUB_ID}/join-requests`)
      .set('Authorization', `Bearer ${studentToken}`)
      .send({});
    expect(dupPending.status).toBe(409);
    expect(dupPending.body.error.code).toBe('CONFLICT');
  });

  it('creates a join request and returns standard UTC envelope', async () => {
    mockTx.club.findUnique.mockResolvedValue({ id: CLUB_ID, name: 'Robotics', status: 'Active' });
    mockTx.user.findUnique.mockResolvedValue({ id: STUDENT_ID, status: 'Active' });
    mockTx.clubMember.findUnique.mockResolvedValue(null);
    mockTx.joinRequest.findFirst.mockResolvedValue(null);
    mockTx.joinRequest.create.mockResolvedValue(sampleJoinRequest());

    const res = await request(app)
      .post(`/api/v1/clubs/${CLUB_ID}/join-requests`)
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ year: 'Year 3', note: 'Hello' });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toMatchObject({
      id: REQ_ID,
      clubId: CLUB_ID,
      studentName: 'Abebe Bikila',
      requestedOn: '2026-12-16T18:00:00.000Z',
      status: 'Pending',
    });
  });

  it('lists pending join requests for club officer and admin, and blocks other-club officer', async () => {
    mockPrisma.club.findUnique.mockResolvedValue({ id: CLUB_ID, name: 'Robotics', status: 'Active' });
    mockPrisma.clubOfficer.findUnique.mockImplementation(async ({ where }: { where: { clubId_userId: { userId: string } } }) =>
      where.clubId_userId.userId === OFFICER_ID ? { id: 'off-1' } : null,
    );
    mockPrisma.joinRequest.findMany.mockResolvedValue([sampleJoinRequest()]);
    mockPrisma.joinRequest.count.mockResolvedValue(1);

    const denied = await request(app)
      .get(`/api/v1/clubs/${CLUB_ID}/join-requests`)
      .set('Authorization', `Bearer ${otherOfficerToken}`);
    expect(denied.status).toBe(403);

    const officerRes = await request(app)
      .get(`/api/v1/clubs/${CLUB_ID}/join-requests`)
      .set('Authorization', `Bearer ${officerToken}`);
    expect(officerRes.status).toBe(200);
    expect(officerRes.body.data).toHaveLength(1);
    expect(officerRes.body.meta).toEqual({ page: 1, pageSize: 20, total: 1, totalPages: 1 });

    const adminRes = await request(app)
      .get(`/api/v1/clubs/${CLUB_ID}/join-requests`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(adminRes.status).toBe(200);
    expect(adminRes.body.data).toHaveLength(1);
  });

  it('blocks approving a join request for a non-member officer or when club is suspended', async () => {
    mockTx.joinRequest.findUnique.mockResolvedValue(sampleJoinRequest());
    mockTx.clubOfficer.findUnique.mockResolvedValue(null);

    const wrongOfficer = await request(app)
      .patch(`/api/v1/join-requests/${REQ_ID}/decision`)
      .set('Authorization', `Bearer ${otherOfficerToken}`)
      .send({ decision: 'Approved' });
    expect(wrongOfficer.status).toBe(403);

    mockTx.clubOfficer.findUnique.mockResolvedValue({ id: 'off-1' });
    mockTx.club.findUnique.mockResolvedValue({ status: 'Suspended' });

    const suspendedClub = await request(app)
      .patch(`/api/v1/join-requests/${REQ_ID}/decision`)
      .set('Authorization', `Bearer ${officerToken}`)
      .send({ decision: 'Approved' });
    expect(suspendedClub.status).toBe(409);
    expect(suspendedClub.body.error.code).toBe('CLUB_SUSPENDED');
  });

  it('approves a join request transactionally and increments memberCount', async () => {
    mockTx.joinRequest.findUnique.mockResolvedValue(sampleJoinRequest());
    mockTx.clubOfficer.findUnique.mockResolvedValue({ id: 'off-1' });
    mockTx.club.findUnique.mockResolvedValue({ status: 'Active' });
    mockTx.joinRequest.updateMany.mockResolvedValue({ count: 1 });
    mockTx.clubMember.findUnique.mockResolvedValue(null);
    mockTx.clubMember.create.mockResolvedValue({ id: MEMBER_ID });
    mockTx.joinRequest.findUniqueOrThrow.mockResolvedValue(
      sampleJoinRequest({ status: 'Approved', decidedById: OFFICER_ID, decidedAt: now }),
    );

    const res = await request(app)
      .patch(`/api/v1/join-requests/${REQ_ID}/decision`)
      .set('Authorization', `Bearer ${officerToken}`)
      .send({ decision: 'Approved' });

    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('Approved');
    expect(res.body.data.memberId).toBe(MEMBER_ID);
    expect(mockTx.club.update).toHaveBeenCalledWith({
      where: { id: CLUB_ID },
      data: { memberCount: { increment: 1 } },
    });
  });

  it('rejects a join request without creating a member or changing memberCount', async () => {
    mockTx.joinRequest.findUnique.mockResolvedValue(sampleJoinRequest());
    mockTx.clubOfficer.findUnique.mockResolvedValue({ id: 'off-1' });
    mockTx.joinRequest.updateMany.mockResolvedValue({ count: 1 });
    mockTx.joinRequest.findUniqueOrThrow.mockResolvedValue(
      sampleJoinRequest({ status: 'Rejected', decisionNote: 'Full', decidedById: OFFICER_ID, decidedAt: now }),
    );

    const res = await request(app)
      .patch(`/api/v1/join-requests/${REQ_ID}/decision`)
      .set('Authorization', `Bearer ${officerToken}`)
      .send({ decision: 'Rejected', note: 'Full' });

    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('Rejected');
    expect(mockTx.clubMember.create).not.toHaveBeenCalled();
    expect(mockTx.club.update).not.toHaveBeenCalled();
  });

  it('lists and filters club members for authorized officer/admin', async () => {
    mockPrisma.club.findUnique.mockResolvedValue({ id: CLUB_ID, name: 'Robotics', status: 'Active' });
    mockPrisma.clubOfficer.findUnique.mockResolvedValue({ id: 'off-1' });
    mockPrisma.clubMember.findMany.mockResolvedValue([sampleMember()]);
    mockPrisma.clubMember.count.mockResolvedValue(1);

    const res = await request(app)
      .get(`/api/v1/clubs/${CLUB_ID}/members`)
      .query({ search: 'Abebe', status: 'Active', department: 'Software Engineering', year: 'Year 3' })
      .set('Authorization', `Bearer ${officerToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0]).toMatchObject({
      id: MEMBER_ID,
      name: 'Abebe Bikila',
      studentId: 'UGR/4821/15',
      status: 'Active',
    });
  });

  it('updates member status (deactivate & reactivate) and blocks reactivation for suspended club', async () => {
    mockTx.club.findUnique.mockResolvedValue({ id: CLUB_ID, name: 'Robotics', status: 'Active' });
    mockTx.clubOfficer.findUnique.mockResolvedValue({ id: 'off-1' });

    // Deactivate
    mockTx.clubMember.findUnique.mockResolvedValue(sampleMember({ status: 'Active' }));
    mockTx.clubMember.update.mockResolvedValue(sampleMember({ status: 'Inactive', deactivatedAt: now }));

    const deactivate = await request(app)
      .patch(`/api/v1/members/${MEMBER_ID}/status`)
      .set('Authorization', `Bearer ${officerToken}`)
      .send({ status: 'Inactive' });
    expect(deactivate.status).toBe(200);
    expect(deactivate.body.data.status).toBe('Inactive');
    expect(mockTx.$executeRaw).toHaveBeenCalled();

    // Reactivate blocked when club is suspended
    mockTx.clubMember.findUnique.mockResolvedValue(sampleMember({ status: 'Inactive' }));
    mockTx.club.findUnique
      .mockResolvedValueOnce({ id: CLUB_ID, name: 'Robotics', status: 'Active' }) // assertCanManageClub
      .mockResolvedValueOnce({ status: 'Suspended' }); // assertClubNotSuspended

    const blocked = await request(app)
      .patch(`/api/v1/members/${MEMBER_ID}/status`)
      .set('Authorization', `Bearer ${officerToken}`)
      .send({ status: 'Active' });
    expect(blocked.status).toBe(409);
    expect(blocked.body.error.code).toBe('CLUB_SUSPENDED');
  });

  it('rejects deleting an active member and deletes an inactive member cleanly', async () => {
    mockTx.club.findUnique.mockResolvedValue({ id: CLUB_ID, name: 'Robotics', status: 'Active' });
    mockTx.clubOfficer.findUnique.mockResolvedValue({ id: 'off-1' });

    mockTx.clubMember.findUnique.mockResolvedValue(sampleMember({ status: 'Active' }));
    const activeDel = await request(app)
      .delete(`/api/v1/members/${MEMBER_ID}`)
      .set('Authorization', `Bearer ${officerToken}`);
    expect(activeDel.status).toBe(409);

    mockTx.clubMember.findUnique.mockResolvedValue(sampleMember({ status: 'Inactive', deactivatedAt: now }));
    const inactiveDel = await request(app)
      .delete(`/api/v1/members/${MEMBER_ID}`)
      .set('Authorization', `Bearer ${officerToken}`);
    expect(inactiveDel.status).toBe(200);
    expect(inactiveDel.body.data).toEqual({ id: MEMBER_ID, clubId: CLUB_ID, removed: true });
    expect(mockTx.clubMember.delete).toHaveBeenCalledWith({ where: { id: MEMBER_ID } });
  });

  it('returns student own memberships and join requests via /me endpoints', async () => {
    mockPrisma.clubMember.findMany.mockResolvedValue([sampleMember()]);
    mockPrisma.clubMember.count.mockResolvedValue(1);
    mockPrisma.joinRequest.findMany.mockResolvedValue([sampleJoinRequest()]);
    mockPrisma.joinRequest.count.mockResolvedValue(1);

    const myMembers = await request(app)
      .get('/api/v1/me/memberships')
      .set('Authorization', `Bearer ${studentToken}`);
    expect(myMembers.status).toBe(200);
    expect(myMembers.body.data).toHaveLength(1);

    const myReqs = await request(app)
      .get('/api/v1/me/join-requests')
      .set('Authorization', `Bearer ${studentToken}`);
    expect(myReqs.status).toBe(200);
    expect(myReqs.body.data).toHaveLength(1);
  });
});
