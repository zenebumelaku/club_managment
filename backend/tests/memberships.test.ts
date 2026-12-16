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

let clubA: { id: string; name: string };
let clubZero: { id: string; name: string };
let member1Id: string;
let member2Id: string;
let zeroInactiveMemberId: string;

describe('club membership management', () => {
  beforeAll(async () => {
    student1 = await createUser('student', 'mem-student1');
    student2 = await createUser('student', 'mem-student2');
    officerA = await createUser('officer', 'mem-officerA');
    officerB = await createUser('officer', 'mem-officerB');
    admin = await createUser('admin', 'mem-admin');

    // Update departments/names for realistic search & filter tests
    await prisma.user.update({
      where: { id: student1.id },
      data: { name: 'Selamawit Tesfaye', department: 'Electrical Engineering' },
    });
    await prisma.user.update({
      where: { id: student2.id },
      data: { name: 'Yonas Alemu', department: 'Computer Science' },
    });

    clubA = await createClub('Membership Robotics', {
      officers: [{ user: officerA }],
      memberCount: 2,
    });
    clubZero = await createClub('Membership Zero Count', {
      officers: [{ user: officerB }],
      memberCount: 0,
    });

    const m1 = await prisma.clubMember.create({
      data: { clubId: clubA.id, userId: student1.id, year: 'Year 2', status: 'Active' },
    });
    const m2 = await prisma.clubMember.create({
      data: { clubId: clubA.id, userId: student2.id, year: 'Year 3', status: 'Active' },
    });
    const mZero = await prisma.clubMember.create({
      data: { clubId: clubZero.id, userId: student1.id, year: 'Year 2', status: 'Inactive' },
    });

    member1Id = m1.id;
    member2Id = m2.id;
    zeroInactiveMemberId = mZero.id;
  });

  afterAll(async () => {
    await cleanup();
    await disconnectDatabase();
  });

  it('allows club officer and admin to list, search, and filter members, while denying students and other-club officers', async () => {
    const studentDenied = await request(app)
      .get(`/api/v1/clubs/${clubA.id}/members`)
      .set(bearer(student1));
    expect(studentDenied.status).toBe(403);

    const otherOfficerDenied = await request(app)
      .get(`/api/v1/clubs/${clubA.id}/members`)
      .set(bearer(officerB));
    expect(otherOfficerDenied.status).toBe(403);

    const allRes = await request(app)
      .get(`/api/v1/clubs/${clubA.id}/members`)
      .set(bearer(officerA));
    expect(allRes.status).toBe(200);
    expect(allRes.body.data).toHaveLength(2);

    const searchRes = await request(app)
      .get(`/api/v1/clubs/${clubA.id}/members`)
      .query({ search: 'Selamawit' })
      .set(bearer(officerA));
    expect(searchRes.status).toBe(200);
    expect(searchRes.body.data).toHaveLength(1);
    expect(searchRes.body.data[0].id).toBe(member1Id);

    const deptRes = await request(app)
      .get(`/api/v1/clubs/${clubA.id}/members`)
      .query({ department: 'Computer Science', year: 'Year 3' })
      .set(bearer(admin));
    expect(deptRes.status).toBe(200);
    expect(deptRes.body.data).toHaveLength(1);
    expect(deptRes.body.data[0].id).toBe(member2Id);
  });

  it('allows officer to deactivate and reactivate a member and keeps memberCount accurate', async () => {
    const deactivate = await request(app)
      .patch(`/api/v1/members/${member1Id}/status`)
      .set(bearer(officerA))
      .send({ status: 'Inactive' });
    expect(deactivate.status).toBe(200);
    expect(deactivate.body.data.status).toBe('Inactive');
    expect(deactivate.body.data.deactivatedAt).toBeTruthy();

    let clubAfter = await prisma.club.findUniqueOrThrow({ where: { id: clubA.id } });
    expect(clubAfter.memberCount).toBe(1);

    // Filter by status=Inactive
    const inactiveList = await request(app)
      .get(`/api/v1/clubs/${clubA.id}/members`)
      .query({ status: 'Inactive' })
      .set(bearer(officerA));
    expect(inactiveList.body.data.map((m: { id: string }) => m.id)).toEqual([member1Id]);

    // Reactivate
    const reactivate = await request(app)
      .patch(`/api/v1/members/${member1Id}/status`)
      .set(bearer(officerA))
      .send({ status: 'Active' });
    expect(reactivate.status).toBe(200);
    expect(reactivate.body.data.status).toBe('Active');
    expect(reactivate.body.data.deactivatedAt).toBeNull();

    clubAfter = await prisma.club.findUniqueOrThrow({ where: { id: clubA.id } });
    expect(clubAfter.memberCount).toBe(2);
  });

  it('blocks reactivating a member while the club is suspended', async () => {
    await request(app)
      .patch(`/api/v1/members/${member2Id}/status`)
      .set(bearer(officerA))
      .send({ status: 'Inactive' });

    await prisma.club.update({
      where: { id: clubA.id },
      data: { status: 'Suspended', suspensionReason: 'Audit hold' },
    });

    const blocked = await request(app)
      .patch(`/api/v1/members/${member2Id}/status`)
      .set(bearer(officerA))
      .send({ status: 'Active' });
    expect(blocked.status).toBe(409);
    expect(blocked.body.error.code).toBe('CLUB_SUSPENDED');

    await prisma.club.update({
      where: { id: clubA.id },
      data: { status: 'Active', suspensionReason: null },
    });
  });

  it('prevents removing active members and removes inactive members without creating a negative memberCount', async () => {
    // member1 is Active -> removal blocked
    const activeDelete = await request(app)
      .delete(`/api/v1/members/${member1Id}`)
      .set(bearer(officerA));
    expect(activeDelete.status).toBe(409);

    // member2 is Inactive -> removal succeeds
    const inactiveDelete = await request(app)
      .delete(`/api/v1/members/${member2Id}`)
      .set(bearer(officerA));
    expect(inactiveDelete.status).toBe(200);
    expect(inactiveDelete.body.data).toMatchObject({ id: member2Id, removed: true });

    // Removing an inactive member when club memberCount is already 0 stays >= 0
    const zeroDelete = await request(app)
      .delete(`/api/v1/members/${zeroInactiveMemberId}`)
      .set(bearer(officerB));
    expect(zeroDelete.status).toBe(200);

    const zeroClubAfter = await prisma.club.findUniqueOrThrow({ where: { id: clubZero.id } });
    expect(zeroClubAfter.memberCount).toBe(0);
  });

  it('allows students to view their own memberships via /me/memberships', async () => {
    const res = await request(app).get('/api/v1/me/memberships').set(bearer(student1));
    expect(res.status).toBe(200);
    expect(res.body.data.some((m: { id: string }) => m.id === member1Id)).toBe(true);
  });
});
