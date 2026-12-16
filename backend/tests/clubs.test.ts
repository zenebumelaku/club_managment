import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { app } from '../src/app';
import { disconnectDatabase } from '../src/db/client';
import { bearer, cleanup, createClub, createUser, suffix, type TestUser } from './helpers/clubFixtures';

let student: TestUser, officerA: TestUser, officerB: TestUser, admin: TestUser;
let clubA: { id: string; name: string };
let clubB: { id: string; name: string };
let suspended: { id: string };
let renewing: { id: string };

describe('club directory, search and profile', () => {
  beforeAll(async () => {
    student = await createUser('student');
    officerA = await createUser('officer', 'officerA');
    officerB = await createUser('officer', 'officerB');
    admin = await createUser('admin');
    clubA = await createClub('Alpha Robotics', { officers: [{ user: officerA }], category: 'Technology' });
    clubB = await createClub('Beta Jazz', { officers: [{ user: officerB }], category: 'ArtsCulture', campus: 'Yared Campus', memberCount: 99 });
    suspended = await createClub('Gamma Hidden', { status: 'Suspended' });
    renewing = await createClub('Delta Renewing', { status: 'PendingRenewal' });
  });

  afterAll(async () => {
    await cleanup();
    await disconnectDatabase();
  });

  // ---- listing & search ----

  it('requires authentication', async () => {
    expect((await request(app).get('/api/v1/clubs')).status).toBe(401);
  });

  it('lets a student list only Active clubs', async () => {
    const res = await request(app).get('/api/v1/clubs').query({ search: suffix, pageSize: 50 }).set(bearer(student));
    expect(res.status).toBe(200);
    const names = res.body.data.map((c: { name: string }) => c.name);
    expect(names).toContain(clubA.name);
    expect(names).toContain(clubB.name);
    expect(names.some((n: string) => n.startsWith('Gamma Hidden'))).toBe(false);
    expect(names.some((n: string) => n.startsWith('Delta Renewing'))).toBe(false);
    expect(res.body.meta).toMatchObject({ page: 1 });
    expect(res.body.data[0].suspensionReason).toBeUndefined();
  });

  it('searches by name (case-insensitive) and filters by category and campus', async () => {
    const byName = await request(app).get('/api/v1/clubs').query({ search: `alpha robotics ${suffix}` }).set(bearer(student));
    expect(byName.body.data).toHaveLength(1);
    expect(byName.body.data[0].id).toBe(clubA.id);

    const byCategory = await request(app).get('/api/v1/clubs').query({ search: suffix, category: 'Arts & Culture' }).set(bearer(student));
    expect(byCategory.body.data.map((c: { id: string }) => c.id)).toEqual([clubB.id]);
    expect(byCategory.body.data[0].category).toBe('Arts & Culture');

    const byCampus = await request(app).get('/api/v1/clubs').query({ search: suffix, campus: 'Yared Campus' }).set(bearer(student));
    expect(byCampus.body.data.map((c: { id: string }) => c.id)).toEqual([clubB.id]);
  });

  it('sorts and paginates', async () => {
    const res = await request(app)
      .get('/api/v1/clubs')
      .query({ search: suffix, sortBy: 'memberCount', sortOrder: 'desc', pageSize: 1 })
      .set(bearer(student));
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].id).toBe(clubB.id);
    expect(res.body.meta.pageSize).toBe(1);
    expect(res.body.meta.total).toBeGreaterThanOrEqual(2);
  });

  it('rejects an invalid category filter with 400', async () => {
    const res = await request(app).get('/api/v1/clubs').query({ category: 'Nonsense' }).set(bearer(student));
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('lets an admin see every status and filter by status', async () => {
    const res = await request(app).get('/api/v1/clubs').query({ search: suffix, status: 'Suspended' }).set(bearer(admin));
    expect(res.status).toBe(200);
    expect(res.body.data.map((c: { id: string }) => c.id)).toEqual([suspended.id]);
    expect(res.body.data[0].status).toBe('Suspended');

    const pending = await request(app).get('/api/v1/clubs').query({ search: suffix, status: 'Pending Renewal' }).set(bearer(admin));
    expect(pending.body.data.map((c: { id: string }) => c.id)).toEqual([renewing.id]);
  });

  // ---- profile details ----

  it('returns club details with executive officers', async () => {
    const res = await request(app).get(`/api/v1/clubs/${clubA.id}`).set(bearer(student));
    expect(res.status).toBe(200);
    expect(res.body.data.name).toBe(clubA.name);
    expect(res.body.data.officers).toHaveLength(1);
    expect(res.body.data.officers[0]).toMatchObject({ role: 'President', isPrimary: true, userId: officerA.id });
  });

  it('hides non-active clubs from students (404) but not from an admin', async () => {
    expect((await request(app).get(`/api/v1/clubs/${suspended.id}`).set(bearer(student))).status).toBe(404);
    expect((await request(app).get(`/api/v1/clubs/${suspended.id}`).set(bearer(admin))).status).toBe(200);
  });

  it('validates the id parameter', async () => {
    expect((await request(app).get('/api/v1/clubs/not-a-uuid').set(bearer(student))).status).toBe(400);
  });

  // ---- officer-only profile updates ----

  it('lets an officer update only their own club', async () => {
    const ok = await request(app)
      .patch(`/api/v1/clubs/${clubA.id}`)
      .set(bearer(officerA))
      .send({ description: 'New description', meetingSchedule: 'Fridays 3PM', telegramUrl: 'https://t.me/alpha' });
    expect(ok.status).toBe(200);
    expect(ok.body.data.description).toBe('New description');
    expect(ok.body.data.meetingSchedule).toBe('Fridays 3PM');

    const other = await request(app).patch(`/api/v1/clubs/${clubA.id}`).set(bearer(officerB)).send({ description: 'Hijack' });
    expect(other.status).toBe(403);

    const unchanged = await request(app).get(`/api/v1/clubs/${clubA.id}`).set(bearer(student));
    expect(unchanged.body.data.description).toBe('New description');
  });

  it('denies students profile updates', async () => {
    const res = await request(app).patch(`/api/v1/clubs/${clubA.id}`).set(bearer(student)).send({ description: 'x' });
    expect(res.status).toBe(403);
  });

  it('stops officers changing admin-only fields, but lets an admin', async () => {
    const denied = await request(app).patch(`/api/v1/clubs/${clubA.id}`).set(bearer(officerA)).send({ name: `Renamed ${suffix}` });
    expect(denied.status).toBe(403);

    const verifyDenied = await request(app).patch(`/api/v1/clubs/${clubA.id}`).set(bearer(officerA)).send({ constitutionVerified: true });
    expect(verifyDenied.status).toBe(403);

    const allowed = await request(app).patch(`/api/v1/clubs/${clubA.id}`).set(bearer(admin)).send({ constitutionVerified: true });
    expect(allowed.status).toBe(200);
    expect(allowed.body.data.constitutionVerified).toBe(true);
  });

  it('un-verifies the constitution when an officer uploads a new file', async () => {
    const res = await request(app).patch(`/api/v1/clubs/${clubA.id}`).set(bearer(officerA)).send({ constitutionFile: 'new_constitution.pdf' });
    expect(res.status).toBe(200);
    expect(res.body.data.constitutionVerified).toBe(false);
  });

  it('rejects empty bodies, unknown fields and a duplicate club name', async () => {
    expect((await request(app).patch(`/api/v1/clubs/${clubA.id}`).set(bearer(officerA)).send({})).status).toBe(400);
    expect((await request(app).patch(`/api/v1/clubs/${clubA.id}`).set(bearer(officerA)).send({ status: 'Suspended' })).status).toBe(400);
    const dup = await request(app).patch(`/api/v1/clubs/${clubA.id}`).set(bearer(admin)).send({ name: clubB.name });
    expect(dup.status).toBe(409);
  });

  // ---- create & statistics ----

  it('lets only an admin create a club directly (with a primary officer)', async () => {
    const body = { name: `Direct Club ${suffix}`, category: 'Sports', campus: 'Main', officerUserId: student.id };
    expect((await request(app).post('/api/v1/clubs').set(bearer(officerA)).send(body)).status).toBe(403);

    const res = await request(app).post('/api/v1/clubs').set(bearer(admin)).send(body);
    expect(res.status).toBe(201);
    expect(res.body.data.category).toBe('Sports');
    const detail = await request(app).get(`/api/v1/clubs/${res.body.data.id}`).set(bearer(admin));
    expect(detail.body.data.officers[0]).toMatchObject({ userId: student.id, isPrimary: true });

    expect((await request(app).post('/api/v1/clubs').set(bearer(admin)).send(body)).status).toBe(409);
  });

  it('returns basic statistics to admins only', async () => {
    expect((await request(app).get('/api/v1/clubs/stats').set(bearer(student))).status).toBe(403);
    expect((await request(app).get('/api/v1/clubs/stats').set(bearer(officerA))).status).toBe(403);

    const res = await request(app).get('/api/v1/clubs/stats').set(bearer(admin));
    expect(res.status).toBe(200);
    expect(res.body.data.totalClubs).toBeGreaterThanOrEqual(4);
    expect(res.body.data.byStatus.Suspended).toBeGreaterThanOrEqual(1);
    expect(res.body.data.byStatus['Pending Renewal']).toBeGreaterThanOrEqual(1);
    expect(res.body.data.byCategory['Arts & Culture']).toBeGreaterThanOrEqual(1);
    expect(res.body.data.totalMembers).toBeGreaterThanOrEqual(119);
    expect(res.body.data.pending).toHaveProperty('charters');
    expect(res.body.data.pending).toHaveProperty('renewals');
    expect(res.body.data.pending).toHaveProperty('reports');
  });
});
