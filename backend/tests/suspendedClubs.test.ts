import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { app } from '../src/app';
import { disconnectDatabase } from '../src/db/client';
import { assertClubNotSuspended } from '../src/modules/clubs/clubs.access';
import { bearer, cleanup, createClub, createUser, suffix, type TestUser } from './helpers/clubFixtures';

let officer: TestUser, student: TestUser, admin: TestUser;
let club: { id: string };

const status = async (as: TestUser) =>
  (await request(app).get('/api/v1/clubs').query({ search: suffix, pageSize: 50 }).set(bearer(as))).body.data as Array<{ id: string; status: string; suspensionReason?: string }>;

describe('club status changes and suspended-club behaviour', () => {
  beforeAll(async () => {
    officer = await createUser('officer');
    student = await createUser('student');
    admin = await createUser('admin');
    club = await createClub('Status Club', { officers: [{ user: officer }] });
  });

  afterAll(async () => {
    await cleanup();
    await disconnectDatabase();
  });

  it('only admins can suspend or reactivate', async () => {
    for (const u of [officer, student]) {
      const res = await request(app).patch(`/api/v1/clubs/${club.id}/status`).set(bearer(u)).send({ status: 'Suspended', reason: 'nope nope' });
      expect(res.status).toBe(403);
    }
    expect((await request(app).patch(`/api/v1/clubs/${club.id}/status`).send({ status: 'Suspended', reason: 'x y z' })).status).toBe(401);
  });

  it('requires a reason to suspend and validates the status value', async () => {
    expect((await request(app).patch(`/api/v1/clubs/${club.id}/status`).set(bearer(admin)).send({ status: 'Suspended' })).status).toBe(400);
    expect((await request(app).patch(`/api/v1/clubs/${club.id}/status`).set(bearer(admin)).send({ status: 'Banished' })).status).toBe(400);
    expect((await request(app).patch(`/api/v1/clubs/${club.id}/status`).set(bearer(admin)).send({ status: 'Active' })).status).toBe(409); // already active
  });

  it('lets the module guard pass for an active club', async () => {
    await expect(assertClubNotSuspended(club.id)).resolves.toBeUndefined();
  });

  it('suspends a club: guard blocks memberships/events, hidden from students, visible to its officer and admin', async () => {
    const res = await request(app).patch(`/api/v1/clubs/${club.id}/status`).set(bearer(admin)).send({ status: 'Suspended', reason: 'Unpaid dues' });
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ status: 'Suspended', suspensionReason: 'Unpaid dues' });

    // guard exported for the membership and event modules
    await expect(assertClubNotSuspended(club.id)).rejects.toMatchObject({ statusCode: 409, code: 'CLUB_SUSPENDED' });

    expect((await status(student)).some((c) => c.id === club.id)).toBe(false);
    expect((await request(app).get(`/api/v1/clubs/${club.id}`).set(bearer(student))).status).toBe(404);

    const forOfficer = (await status(officer)).find((c) => c.id === club.id);
    expect(forOfficer).toMatchObject({ status: 'Suspended', suspensionReason: 'Unpaid dues' });
    expect((await status(admin)).find((c) => c.id === club.id)?.status).toBe('Suspended');
  });

  it('refuses to suspend twice (409)', async () => {
    const res = await request(app).patch(`/api/v1/clubs/${club.id}/status`).set(bearer(admin)).send({ status: 'Suspended', reason: 'again please' });
    expect(res.status).toBe(409);
  });

  it('reactivates a club and clears the suspension', async () => {
    const res = await request(app).patch(`/api/v1/clubs/${club.id}/status`).set(bearer(admin)).send({ status: 'Active' });
    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('Active');
    expect(res.body.data.suspensionReason).toBeNull();

    await expect(assertClubNotSuspended(club.id)).resolves.toBeUndefined();
    expect((await status(student)).some((c) => c.id === club.id)).toBe(true);
  });

  it('guard returns 404 for an unknown club', async () => {
    await expect(assertClubNotSuspended('00000000-0000-4000-8000-000000000000')).rejects.toMatchObject({ statusCode: 404 });
  });
});
