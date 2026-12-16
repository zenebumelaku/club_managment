import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { app } from '../src/app';
import { disconnectDatabase, prisma } from '../src/db/client';
import { bearer, cleanup, createAcademicYear, createClub, createUser, type TestUser } from './helpers/clubFixtures';

let officer: TestUser, otherOfficer: TestUser, student: TestUser, admin: TestUser;
let club: { id: string }, club2: { id: string }, club3: { id: string };
let year: { id: string }, closedYear: { id: string };

const statusOf = async (id: string) => (await prisma.club.findUniqueOrThrow({ where: { id } })).status;

describe('club renewal requests and admin decisions', () => {
  beforeAll(async () => {
    officer = await createUser('officer');
    otherOfficer = await createUser('officer', 'otherOfficer');
    student = await createUser('student');
    admin = await createUser('admin');
    club = await createClub('Renew One', { officers: [{ user: officer }] });
    club2 = await createClub('Renew Two', { officers: [{ user: officer }] });
    club3 = await createClub('Renew Three', { officers: [{ user: officer }] });
    year = await createAcademicYear('open');
    closedYear = await createAcademicYear('closed');
    await prisma.academicYearSetting.create({ data: { academicYearId: closedYear.id, key: 'clubRenewalOpen', value: false } });
  });

  afterAll(async () => {
    await cleanup();
    await disconnectDatabase();
  });

  it('lets an officer request renewal and marks the club Pending Renewal', async () => {
    const res = await request(app).post('/api/v1/renewals').set(bearer(officer)).send({ clubId: club.id, academicYearId: year.id, note: 'Roster verified' });
    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({ status: 'Pending', clubId: club.id, note: 'Roster verified' });
    expect(await statusOf(club.id)).toBe('PendingRenewal');
  });

  it('denies other officers, students and admins from submitting', async () => {
    const body = { clubId: club2.id, academicYearId: year.id };
    expect((await request(app).post('/api/v1/renewals').set(bearer(otherOfficer)).send(body)).status).toBe(403);
    expect((await request(app).post('/api/v1/renewals').set(bearer(student)).send(body)).status).toBe(403);
    expect((await request(app).post('/api/v1/renewals').set(bearer(admin)).send(body)).status).toBe(403);
  });

  it('rejects a second request for the same club and year', async () => {
    const res = await request(app).post('/api/v1/renewals').set(bearer(officer)).send({ clubId: club.id, academicYearId: year.id });
    expect(res.status).toBe(409);
  });

  it('refuses requests when renewals are closed for that academic year', async () => {
    const res = await request(app).post('/api/v1/renewals').set(bearer(officer)).send({ clubId: club2.id, academicYearId: closedYear.id });
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('RENEWAL_CLOSED');
  });

  it('scopes the list: officers see their clubs, students are denied, admins see all', async () => {
    const mine = await request(app).get('/api/v1/renewals').set(bearer(officer));
    expect(mine.status).toBe(200);
    expect(mine.body.data.some((r: { clubId: string }) => r.clubId === club.id)).toBe(true);

    const none = await request(app).get('/api/v1/renewals').set(bearer(otherOfficer));
    expect(none.body.data).toHaveLength(0);

    expect((await request(app).get('/api/v1/renewals').set(bearer(student))).status).toBe(403);

    const all = await request(app).get('/api/v1/renewals').query({ status: 'Pending', clubId: club.id }).set(bearer(admin));
    expect(all.body.data).toHaveLength(1);
  });

  it('denies decisions to officers and students', async () => {
    const list = await request(app).get('/api/v1/renewals').set(bearer(officer));
    const id = list.body.data[0].id;
    expect((await request(app).patch(`/api/v1/renewals/${id}/decision`).set(bearer(officer)).send({ decision: 'Approved' })).status).toBe(403);
    expect((await request(app).patch(`/api/v1/renewals/${id}/decision`).set(bearer(student)).send({ decision: 'Approved' })).status).toBe(403);
  });

  it('approves a renewal: the club becomes Active again; a second decision is 409', async () => {
    const list = await request(app).get('/api/v1/renewals').set(bearer(officer));
    const id = list.body.data.find((r: { clubId: string }) => r.clubId === club.id).id;

    const res = await request(app).patch(`/api/v1/renewals/${id}/decision`).set(bearer(admin)).send({ decision: 'Approved' });
    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('Approved');
    expect(await statusOf(club.id)).toBe('Active');

    expect((await request(app).patch(`/api/v1/renewals/${id}/decision`).set(bearer(admin)).send({ decision: 'Rejected', note: 'late' })).status).toBe(409);
    // an approved year cannot be requested again
    expect((await request(app).post('/api/v1/renewals').set(bearer(officer)).send({ clubId: club.id, academicYearId: year.id })).status).toBe(409);
  });

  it('rejects a renewal (note required) and lets the officer resubmit', async () => {
    const created = await request(app).post('/api/v1/renewals').set(bearer(officer)).send({ clubId: club2.id, academicYearId: year.id });
    const id = created.body.data.id;

    expect((await request(app).patch(`/api/v1/renewals/${id}/decision`).set(bearer(admin)).send({ decision: 'Rejected' })).status).toBe(400);

    const res = await request(app).patch(`/api/v1/renewals/${id}/decision`).set(bearer(admin)).send({ decision: 'Rejected', note: 'Roster incomplete' });
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ status: 'Rejected', decisionNote: 'Roster incomplete' });
    expect(await statusOf(club2.id)).toBe('PendingRenewal');

    const again = await request(app).post('/api/v1/renewals').set(bearer(officer)).send({ clubId: club2.id, academicYearId: year.id });
    expect(again.status).toBe(201);
  });

  it('blocks suspended clubs from renewing and never un-suspends via approval', async () => {
    // pending renewal first, then the admin suspends the club, then approves the renewal
    const created = await request(app).post('/api/v1/renewals').set(bearer(officer)).send({ clubId: club3.id, academicYearId: year.id });
    expect(created.status).toBe(201);
    await request(app).patch(`/api/v1/clubs/${club3.id}/status`).set(bearer(admin)).send({ status: 'Suspended', reason: 'Policy breach' });

    await request(app).patch(`/api/v1/renewals/${created.body.data.id}/decision`).set(bearer(admin)).send({ decision: 'Approved' });
    expect(await statusOf(club3.id)).toBe('Suspended');

    const newYear = await createAcademicYear('another');
    const blocked = await request(app).post('/api/v1/renewals').set(bearer(officer)).send({ clubId: club3.id, academicYearId: newYear.id });
    expect(blocked.status).toBe(409);
    expect(blocked.body.error.code).toBe('CLUB_SUSPENDED');
  });
});
