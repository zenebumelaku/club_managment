import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { app } from '../src/app';
import { disconnectDatabase, prisma } from '../src/db/client';
import { bearer, cleanup, createClub, createUser, type TestUser } from './helpers/clubFixtures';

let student1: TestUser;
let student2: TestUser;
let officerA: TestUser;
let officerB: TestUser;
let admin: TestUser;

let clubA: { id: string; name: string; memberCount: number };
let clubB: { id: string; name: string };
let suspendedClub: { id: string; name: string };

describe('club join requests', () => {
  beforeAll(async () => {
    student1 = await createUser('student', 'jr-student1');
    student2 = await createUser('student', 'jr-student2');
    officerA = await createUser('officer', 'jr-officerA');
    officerB = await createUser('officer', 'jr-officerB');
    admin = await createUser('admin', 'jr-admin');

    clubA = await createClub('JoinReq Robotics', {
      officers: [{ user: officerA }],
      memberCount: 5,
    });
    clubB = await createClub('JoinReq Debate', {
      officers: [{ user: officerB }],
      memberCount: 3,
    });
    suspendedClub = await createClub('JoinReq Suspended', {
      status: 'Suspended',
      officers: [{ user: officerA }],
      memberCount: 2,
    });
  });

  afterAll(async () => {
    await cleanup();
    await disconnectDatabase();
  });

  it('requires authentication and student role to create a join request', async () => {
    const unauth = await request(app).post(`/api/v1/clubs/${clubA.id}/join-requests`).send({});
    expect(unauth.status).toBe(401);

    const officerAttempt = await request(app)
      .post(`/api/v1/clubs/${clubA.id}/join-requests`)
      .set(bearer(officerA))
      .send({});
    expect(officerAttempt.status).toBe(403);
  });

  it('prevents creating a join request for a suspended club', async () => {
    const res = await request(app)
      .post(`/api/v1/clubs/${suspendedClub.id}/join-requests`)
      .set(bearer(student1))
      .send({ year: 'Year 2' });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('CLUB_SUSPENDED');
  });

  it('allows a student to create a join request and prevents duplicate pending requests', async () => {
    const created = await request(app)
      .post(`/api/v1/clubs/${clubA.id}/join-requests`)
      .set(bearer(student1))
      .send({ year: 'Year 3', note: 'Excited to join!' });

    expect(created.status).toBe(201);
    expect(created.body.success).toBe(true);
    expect(created.body.data).toMatchObject({
      clubId: clubA.id,
      userId: student1.id,
      year: 'Year 3',
      note: 'Excited to join!',
      status: 'Pending',
    });

    const duplicate = await request(app)
      .post(`/api/v1/clubs/${clubA.id}/join-requests`)
      .set(bearer(student1))
      .send({ year: 'Year 3' });

    expect(duplicate.status).toBe(409);
    expect(duplicate.body.error.code).toBe('CONFLICT');
  });

  it('allows club officer and admin to list pending join requests, but denies students and other-club officers', async () => {
    const studentDenied = await request(app)
      .get(`/api/v1/clubs/${clubA.id}/join-requests`)
      .set(bearer(student1));
    expect(studentDenied.status).toBe(403);

    const otherOfficerDenied = await request(app)
      .get(`/api/v1/clubs/${clubA.id}/join-requests`)
      .set(bearer(officerB));
    expect(otherOfficerDenied.status).toBe(403);

    const officerList = await request(app)
      .get(`/api/v1/clubs/${clubA.id}/join-requests`)
      .set(bearer(officerA));
    expect(officerList.status).toBe(200);
    expect(officerList.body.data).toHaveLength(1);
    expect(officerList.body.data[0]).toMatchObject({
      userId: student1.id,
      status: 'Pending',
    });

    const adminList = await request(app)
      .get(`/api/v1/clubs/${clubA.id}/join-requests`)
      .set(bearer(admin));
    expect(adminList.status).toBe(200);
    expect(adminList.body.data).toHaveLength(1);
  });

  it('enforces officer ownership when deciding join requests', async () => {
    const list = await request(app)
      .get(`/api/v1/clubs/${clubA.id}/join-requests`)
      .set(bearer(officerA));
    const requestId = list.body.data[0].id as string;

    const otherOfficer = await request(app)
      .patch(`/api/v1/join-requests/${requestId}/decision`)
      .set(bearer(officerB))
      .send({ decision: 'Approved' });
    expect(otherOfficer.status).toBe(403);

    const adminAttempt = await request(app)
      .patch(`/api/v1/join-requests/${requestId}/decision`)
      .set(bearer(admin))
      .send({ decision: 'Approved' });
    expect(adminAttempt.status).toBe(403);
  });

  it('rejects a join request without creating a membership or changing memberCount, and allows re-applying later', async () => {
    const reqRes = await request(app)
      .post(`/api/v1/clubs/${clubB.id}/join-requests`)
      .set(bearer(student2))
      .send({ year: 'Year 2' });
    const requestId = reqRes.body.data.id as string;

    const rejectRes = await request(app)
      .patch(`/api/v1/join-requests/${requestId}/decision`)
      .set(bearer(officerB))
      .send({ decision: 'Rejected', note: 'Try again next semester' });

    expect(rejectRes.status).toBe(200);
    expect(rejectRes.body.data.status).toBe('Rejected');

    const clubAfter = await prisma.club.findUniqueOrThrow({ where: { id: clubB.id } });
    expect(clubAfter.memberCount).toBe(3);

    const memberRecord = await prisma.clubMember.findUnique({
      where: { clubId_userId: { clubId: clubB.id, userId: student2.id } },
    });
    expect(memberRecord).toBeNull();

    // Student can submit a new request after rejection
    const reapply = await request(app)
      .post(`/api/v1/clubs/${clubB.id}/join-requests`)
      .set(bearer(student2))
      .send({ year: 'Year 2' });
    expect(reapply.status).toBe(201);
  });

  it('approves a join request transactionally, creates a member, increments memberCount, and blocks duplicate membership', async () => {
    const list = await request(app)
      .get(`/api/v1/clubs/${clubA.id}/join-requests`)
      .set(bearer(officerA));
    const requestId = list.body.data[0].id as string;

    const approveRes = await request(app)
      .patch(`/api/v1/join-requests/${requestId}/decision`)
      .set(bearer(officerA))
      .send({ decision: 'Approved', note: 'Welcome!' });

    expect(approveRes.status).toBe(200);
    expect(approveRes.body.data.status).toBe('Approved');
    expect(approveRes.body.data.memberId).toBeTruthy();

    const clubAfter = await prisma.club.findUniqueOrThrow({ where: { id: clubA.id } });
    expect(clubAfter.memberCount).toBe(6);

    const memberRecord = await prisma.clubMember.findUnique({
      where: { clubId_userId: { clubId: clubA.id, userId: student1.id } },
    });
    expect(memberRecord).toMatchObject({ status: 'Active', year: 'Year 3' });

    // Re-deciding the same request fails
    const redecide = await request(app)
      .patch(`/api/v1/join-requests/${requestId}/decision`)
      .set(bearer(officerA))
      .send({ decision: 'Rejected' });
    expect(redecide.status).toBe(409);

    // Already a member -> cannot request again
    const duplicateMemberReq = await request(app)
      .post(`/api/v1/clubs/${clubA.id}/join-requests`)
      .set(bearer(student1))
      .send({});
    expect(duplicateMemberReq.status).toBe(409);
  });

  it('lists the authenticated student own join requests via /me/join-requests', async () => {
    const res = await request(app).get('/api/v1/me/join-requests').set(bearer(student1));
    expect(res.status).toBe(200);
    expect(res.body.data.some((r: { clubId: string; status: string }) => r.clubId === clubA.id && r.status === 'Approved')).toBe(
      true,
    );
  });
});
