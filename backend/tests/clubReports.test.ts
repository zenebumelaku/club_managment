import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { app } from '../src/app';
import { disconnectDatabase } from '../src/db/client';
import { bearer, cleanup, createClub, createUser, type TestUser } from './helpers/clubFixtures';

let officer: TestUser, otherOfficer: TestUser, student: TestUser, admin: TestUser;
let club: { id: string }, otherClub: { id: string };
let reportId: string;

const body = (clubId: string) => ({
  clubId,
  fileName: 'Q1_Report.pdf',
  reportType: 'Quarterly Club Activity Report',
  periodOrEvent: 'Q1 2026',
  summary: 'Four workshops held.',
});

describe('club report submission and admin review', () => {
  beforeAll(async () => {
    officer = await createUser('officer');
    otherOfficer = await createUser('officer', 'otherOfficer');
    student = await createUser('student');
    admin = await createUser('admin');
    club = await createClub('Report Club', { officers: [{ user: officer }] });
    otherClub = await createClub('Other Report Club', { officers: [{ user: otherOfficer }] });
  });

  afterAll(async () => {
    await cleanup();
    await disconnectDatabase();
  });

  it('lets an authorized officer submit a report (Pending Admin Review)', async () => {
    const res = await request(app).post('/api/v1/reports').set(bearer(officer)).send(body(club.id));
    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({ status: 'Pending Admin Review', clubId: club.id, fileName: 'Q1_Report.pdf' });
    reportId = res.body.data.id;
  });

  it('denies officers of other clubs, students, admins and anonymous callers', async () => {
    expect((await request(app).post('/api/v1/reports').set(bearer(otherOfficer)).send(body(club.id))).status).toBe(403);
    expect((await request(app).post('/api/v1/reports').set(bearer(student)).send(body(club.id))).status).toBe(403);
    expect((await request(app).post('/api/v1/reports').set(bearer(admin)).send(body(club.id))).status).toBe(403);
    expect((await request(app).post('/api/v1/reports').send(body(club.id))).status).toBe(401);
  });

  it('validates the payload and the club', async () => {
    expect((await request(app).post('/api/v1/reports').set(bearer(officer)).send({ clubId: club.id })).status).toBe(400);
    expect((await request(app).post('/api/v1/reports').set(bearer(officer)).send(body('00000000-0000-4000-8000-000000000000'))).status).toBe(404);
  });

  it('scopes the list: officers see their own club, admins everything, students nothing', async () => {
    await request(app).post('/api/v1/reports').set(bearer(otherOfficer)).send(body(otherClub.id));

    const mine = await request(app).get('/api/v1/reports').set(bearer(officer));
    expect(mine.status).toBe(200);
    expect(mine.body.data.every((r: { clubId: string }) => r.clubId === club.id)).toBe(true);
    expect(mine.body.data).toHaveLength(1);

    const all = await request(app).get('/api/v1/reports').query({ status: 'Pending Admin Review', pageSize: 100 }).set(bearer(admin));
    const ids = all.body.data.map((r: { clubId: string }) => r.clubId);
    expect(ids).toContain(club.id);
    expect(ids).toContain(otherClub.id);

    expect((await request(app).get('/api/v1/reports').set(bearer(student))).status).toBe(403);
  });

  it('denies review to officers and students', async () => {
    expect((await request(app).patch(`/api/v1/reports/${reportId}/review`).set(bearer(officer)).send({})).status).toBe(403);
    expect((await request(app).patch(`/api/v1/reports/${reportId}/review`).set(bearer(student)).send({})).status).toBe(403);
  });

  it('lets an admin review a report once', async () => {
    const res = await request(app).patch(`/api/v1/reports/${reportId}/review`).set(bearer(admin)).send({ note: 'Looks good' });
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ status: 'Reviewed by Admin', reviewNote: 'Looks good' });
    expect(res.body.data.reviewedAt).toBeTruthy();

    expect((await request(app).patch(`/api/v1/reports/${reportId}/review`).set(bearer(admin)).send({})).status).toBe(409);

    const reviewed = await request(app).get('/api/v1/reports').query({ status: 'Reviewed by Admin' }).set(bearer(officer));
    expect(reviewed.body.data.map((r: { id: string }) => r.id)).toContain(reportId);
  });

  it('returns 404 when reviewing an unknown report', async () => {
    const res = await request(app).patch('/api/v1/reports/00000000-0000-4000-8000-000000000000/review').set(bearer(admin)).send({});
    expect(res.status).toBe(404);
  });
});
