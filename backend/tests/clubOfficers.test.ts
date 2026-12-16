import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { app } from '../src/app';
import { disconnectDatabase, prisma } from '../src/db/client';
import { bearer, cleanup, createClub, createUser, type TestUser } from './helpers/clubFixtures';

let president: TestUser, outsider: TestUser, student: TestUser, student2: TestUser, admin: TestUser, otherAdmin: TestUser;
let club: { id: string };

const officersOf = async (clubId: string) =>
  (await request(app).get(`/api/v1/clubs/${clubId}/officers`).set(bearer(admin))).body.data as Array<{
    id: string; userId: string; role: string; isPrimary: boolean;
  }>;

describe('executive officer management', () => {
  beforeAll(async () => {
    president = await createUser('officer', 'president');
    outsider = await createUser('officer', 'outsider');
    student = await createUser('student');
    student2 = await createUser('student', 'student2');
    admin = await createUser('admin');
    otherAdmin = await createUser('admin', 'admin2');
    club = await createClub('Officer Club', { officers: [{ user: president }] });
    await createClub('Outsider Club', { officers: [{ user: outsider }] });
  });

  afterAll(async () => {
    await cleanup();
    await disconnectDatabase();
  });

  it('lists officers (primary first)', async () => {
    const res = await request(app).get(`/api/v1/clubs/${club.id}/officers`).set(bearer(student));
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0]).toMatchObject({ userId: president.id, isPrimary: true });
    expect(res.body.data[0].passwordHash).toBeUndefined();
  });

  it('lets an assigned officer add an officer and promotes a student to the officer role', async () => {
    const res = await request(app)
      .post(`/api/v1/clubs/${club.id}/officers`)
      .set(bearer(president))
      .send({ userId: student.id, role: 'Treasurer' });
    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({ userId: student.id, role: 'Treasurer', isPrimary: false });

    const user = await prisma.user.findUniqueOrThrow({ where: { id: student.id } });
    expect(user.role).toBe('officer');
    // the promoted user can now act for the club
    const patch = await request(app).patch(`/api/v1/clubs/${club.id}`).set(bearer(student)).send({ description: 'by new officer' });
    expect(patch.status).toBe(200);
  });

  it('denies officers of another club, students and unauthenticated callers', async () => {
    const body = { userId: student2.id, role: 'Secretary' };
    expect((await request(app).post(`/api/v1/clubs/${club.id}/officers`).set(bearer(outsider)).send(body)).status).toBe(403);
    expect((await request(app).post(`/api/v1/clubs/${club.id}/officers`).set(bearer(student2)).send(body)).status).toBe(403);
    expect((await request(app).post(`/api/v1/clubs/${club.id}/officers`).send(body)).status).toBe(401);
  });

  it('lets an admin add an officer to any club', async () => {
    const res = await request(app).post(`/api/v1/clubs/${club.id}/officers`).set(bearer(admin)).send({ userId: student2.id, role: 'Secretary' });
    expect(res.status).toBe(201);
  });

  it('rejects duplicates, admins as officers, unknown users and bad input', async () => {
    const dup = await request(app).post(`/api/v1/clubs/${club.id}/officers`).set(bearer(admin)).send({ userId: president.id, role: 'Again' });
    expect(dup.status).toBe(409);

    const adminTarget = await request(app).post(`/api/v1/clubs/${club.id}/officers`).set(bearer(admin)).send({ userId: otherAdmin.id, role: 'Nope' });
    expect(adminTarget.status).toBe(400);

    const unknown = await request(app)
      .post(`/api/v1/clubs/${club.id}/officers`)
      .set(bearer(admin))
      .send({ userId: '00000000-0000-4000-8000-000000000000', role: 'Ghost' });
    expect(unknown.status).toBe(404);

    const bad = await request(app).post(`/api/v1/clubs/${club.id}/officers`).set(bearer(admin)).send({ userId: 'x', role: '' });
    expect(bad.status).toBe(400);
  });

  it('keeps a single primary officer when a new primary is set', async () => {
    const list = await officersOf(club.id);
    const secretary = list.find((o) => o.userId === student2.id)!;
    await request(app).delete(`/api/v1/clubs/${club.id}/officers/${secretary.id}`).set(bearer(admin));

    const res = await request(app)
      .post(`/api/v1/clubs/${club.id}/officers`)
      .set(bearer(admin))
      .send({ userId: student2.id, role: 'Vice President', isPrimary: true });
    expect(res.status).toBe(201);

    const after = await officersOf(club.id);
    expect(after.filter((o) => o.isPrimary)).toHaveLength(1);
    expect(after.find((o) => o.isPrimary)!.userId).toBe(student2.id);
  });

  it('removes an officer, and demotes them to student when they officer no other club', async () => {
    const list = await officersOf(club.id);
    const target = list.find((o) => o.userId === student.id)!;

    expect((await request(app).delete(`/api/v1/clubs/${club.id}/officers/${target.id}`).set(bearer(outsider))).status).toBe(403);

    const res = await request(app).delete(`/api/v1/clubs/${club.id}/officers/${target.id}`).set(bearer(president));
    expect(res.status).toBe(200);
    expect((await officersOf(club.id)).some((o) => o.id === target.id)).toBe(false);
    expect((await prisma.user.findUniqueOrThrow({ where: { id: student.id } })).role).toBe('student');
  });

  it('returns 404 for an officer id that is not in this club', async () => {
    const res = await request(app).delete(`/api/v1/clubs/${club.id}/officers/00000000-0000-4000-8000-000000000000`).set(bearer(admin));
    expect(res.status).toBe(404);
  });

  it('hands the primary role to a remaining officer when the primary is removed', async () => {
    const list = await officersOf(club.id);
    const primary = list.find((o) => o.isPrimary)!;
    expect((await request(app).delete(`/api/v1/clubs/${club.id}/officers/${primary.id}`).set(bearer(admin))).status).toBe(200);
    const after = await officersOf(club.id);
    expect(after.filter((o) => o.isPrimary)).toHaveLength(1);
  });

  it('refuses to remove the last officer of a club', async () => {
    const list = await officersOf(club.id);
    expect(list).toHaveLength(1);
    const res = await request(app).delete(`/api/v1/clubs/${club.id}/officers/${list[0].id}`).set(bearer(admin));
    expect(res.status).toBe(409);
  });
});
