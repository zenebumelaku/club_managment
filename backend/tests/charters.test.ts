import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { app } from '../src/app';
import { disconnectDatabase, prisma } from '../src/db/client';
import { bearer, cleanup, createClub, createUser, suffix, type TestUser } from './helpers/clubFixtures';

let applicant: TestUser, applicant2: TestUser, officer: TestUser, admin: TestUser;

const charterBody = (name: string) => ({
  clubName: `${name} ${suffix}`,
  campus: 'Tikur Anbessa Campus',
  category: 'Technology',
  foundingMembers: 25,
  description: 'A brand new club',
});

describe('club charter requests and admin decisions', () => {
  beforeAll(async () => {
    applicant = await createUser('student', 'applicant');
    applicant2 = await createUser('student', 'applicant2');
    officer = await createUser('officer');
    admin = await createUser('admin');
  });

  afterAll(async () => {
    await cleanup();
    await disconnectDatabase();
  });

  it('lets a student submit a charter request (status Pending)', async () => {
    const res = await request(app).post('/api/v1/charters').set(bearer(applicant)).send(charterBody('Biomed'));
    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({ status: 'Pending', foundingMembers: 25, category: 'Technology' });
  });

  it('rejects invalid input, unauthenticated calls, admins, and duplicate names', async () => {
    expect((await request(app).post('/api/v1/charters').set(bearer(applicant)).send({ clubName: 'x' })).status).toBe(400);
    expect((await request(app).post('/api/v1/charters').send(charterBody('NoAuth'))).status).toBe(401);
    expect((await request(app).post('/api/v1/charters').set(bearer(admin)).send(charterBody('AdminTry'))).status).toBe(403);
    // same name still pending
    expect((await request(app).post('/api/v1/charters').set(bearer(applicant2)).send(charterBody('biomed'))).status).toBe(409);
    // name of an existing club
    const existing = await createClub('Existing Club');
    const clash = await request(app).post('/api/v1/charters').set(bearer(applicant2)).send({ ...charterBody('x'), clubName: existing.name });
    expect(clash.status).toBe(409);
  });

  it('scopes the list: applicants see only their own, admins see all', async () => {
    await request(app).post('/api/v1/charters').set(bearer(applicant2)).send(charterBody('Other'));

    const own = await request(app).get('/api/v1/charters').set(bearer(applicant));
    expect(own.status).toBe(200);
    expect(own.body.data.every((c: { requestedBy: { id: string } }) => c.requestedBy.id === applicant.id)).toBe(true);
    expect(own.body.data).toHaveLength(1);

    const all = await request(app).get('/api/v1/charters').query({ status: 'Pending', pageSize: 100 }).set(bearer(admin));
    const names = all.body.data.map((c: { clubName: string }) => c.clubName);
    expect(names).toContain(`Biomed ${suffix}`);
    expect(names).toContain(`Other ${suffix}`);
  });

  it('denies decisions to students and officers', async () => {
    const list = await request(app).get('/api/v1/charters').set(bearer(applicant));
    const id = list.body.data[0].id;
    for (const u of [applicant, officer]) {
      const res = await request(app).patch(`/api/v1/charters/${id}/decision`).set(bearer(u)).send({ decision: 'Approved' });
      expect(res.status).toBe(403);
    }
  });

  it('approves a charter: creates the Active club, makes the applicant its President and promotes them', async () => {
    const list = await request(app).get('/api/v1/charters').set(bearer(applicant));
    const id = list.body.data[0].id;

    const res = await request(app).patch(`/api/v1/charters/${id}/decision`).set(bearer(admin)).send({ decision: 'Approved', note: 'Welcome' });
    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('Approved');
    expect(res.body.data.clubId).toBeTruthy();

    const club = await request(app).get(`/api/v1/clubs/${res.body.data.clubId}`).set(bearer(applicant));
    expect(club.status).toBe(200);
    expect(club.body.data).toMatchObject({ name: `Biomed ${suffix}`, status: 'Active', memberCount: 25 });
    expect(club.body.data.officers[0]).toMatchObject({ userId: applicant.id, role: 'President', isPrimary: true });
    expect((await prisma.user.findUniqueOrThrow({ where: { id: applicant.id } })).role).toBe('officer');

    const audit = await prisma.auditLog.findFirst({ where: { action: 'charter.approve', entityId: id } });
    expect(audit).not.toBeNull();
  });

  it('refuses to decide the same charter twice (409)', async () => {
    const list = await request(app).get('/api/v1/charters').query({ status: 'Approved' }).set(bearer(applicant));
    const res = await request(app).patch(`/api/v1/charters/${list.body.data[0].id}/decision`).set(bearer(admin)).send({ decision: 'Rejected', note: 'too late' });
    expect(res.status).toBe(409);
  });

  it('requires a note to reject, then rejects without creating a club', async () => {
    const list = await request(app).get('/api/v1/charters').query({ status: 'Pending' }).set(bearer(applicant2));
    const id = list.body.data[0].id;

    expect((await request(app).patch(`/api/v1/charters/${id}/decision`).set(bearer(admin)).send({ decision: 'Rejected' })).status).toBe(400);

    const res = await request(app).patch(`/api/v1/charters/${id}/decision`).set(bearer(admin)).send({ decision: 'Rejected', note: 'Constitution missing' });
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ status: 'Rejected', decisionNote: 'Constitution missing', clubId: null });
    expect(await prisma.club.count({ where: { name: `Other ${suffix}` } })).toBe(0);
    expect((await prisma.user.findUniqueOrThrow({ where: { id: applicant2.id } })).role).toBe('student');
  });

  it('returns 404 for an unknown charter and 400 for a bad decision value', async () => {
    expect((await request(app).patch('/api/v1/charters/00000000-0000-4000-8000-000000000000/decision').set(bearer(admin)).send({ decision: 'Approved' })).status).toBe(404);
    expect((await request(app).patch('/api/v1/charters/00000000-0000-4000-8000-000000000000/decision').set(bearer(admin)).send({ decision: 'Maybe' })).status).toBe(400);
  });
});
