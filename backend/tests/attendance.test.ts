import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { app } from '../src/app';
import { prisma, disconnectDatabase } from '../src/db/client';
import { bearer, cleanup, createClub, createUser, suffix, type TestUser } from './helpers/clubFixtures';

let student: TestUser;
let secondStudent: TestUser;
let officer: TestUser;
let unauthorizedOfficer: TestUser;
let admin: TestUser;
let club: { id: string };
let event: { id: string; checkInCode: string };

describe('attendance and event check-in', () => {
  beforeAll(async () => {
    student = await createUser('student', 'attendanceStudent');
    secondStudent = await createUser('student', 'attendanceSecond');
    officer = await createUser('officer', 'attendanceOfficer');
    unauthorizedOfficer = await createUser('officer', 'attendanceUnauthorized');
    admin = await createUser('admin', 'attendanceAdmin');
    club = await createClub('Attendance Club', {
      officers: [{ user: officer, role: 'President' }],
    });
    event = await prisma.event.create({
      data: {
        clubId: club.id,
        createdById: officer.id,
        approvedById: admin.id,
        title: `Attendance Test Event ${suffix}`,
        description: 'Attendance test event',
        location: 'Test Hall',
        startsAt: new Date('2020-01-01T00:00:00.000Z'),
        endsAt: new Date('2090-01-01T00:00:00.000Z'),
        checkInCode: `ATT-${suffix}`.toUpperCase(),
        status: 'Published',
        approvalStatus: 'Approved',
        capacity: 100,
      },
      select: { id: true, checkInCode: true },
    });
  });

  afterAll(async () => {
    await prisma.event.deleteMany({ where: { id: event.id } });
    await cleanup();
    await disconnectDatabase();
  });

  it('allows a valid code check-in', async () => {
    const res = await request(app)
      .post('/api/v1/attendance/check-in/code')
      .set(bearer(student))
      .send({ code: event.checkInCode });

    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({
      eventId: event.id,
      method: 'QR Scan',
      status: 'Checked In',
    });
    expect(res.body.data.checkInTime).toBeTruthy();
  });

  it('rejects an invalid event code', async () => {
    const res = await request(app)
      .post('/api/v1/attendance/check-in/code')
      .set(bearer(secondStudent))
      .send({ code: `INVALID-${suffix}` });

    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('INVALID_EVENT_CODE');
  });

  it('prevents duplicate check-in with a clear conflict', async () => {
    const res = await request(app)
      .post('/api/v1/attendance/check-in/code')
      .set(bearer(student))
      .send({ eventCode: event.checkInCode });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('DUPLICATE_ATTENDANCE');
  });

  it('allows an authorized officer to manually check in by Student ID', async () => {
    const studentRecord = await prisma.user.findUniqueOrThrow({ where: { id: secondStudent.id } });
    const res = await request(app)
      .post('/api/v1/attendance/check-in/manual')
      .set(bearer(officer))
      .send({ eventId: event.id, studentId: studentRecord.identifier });

    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({
      eventId: event.id,
      studentId: studentRecord.identifier,
      method: 'Manual Entry',
      status: 'Checked In',
    });
  });

  it('rejects manual check-in from an unauthorized officer', async () => {
    const res = await request(app)
      .post('/api/v1/attendance/check-in/manual')
      .set(bearer(unauthorizedOfficer))
      .send({ eventId: event.id, studentName: 'Test student' });

    expect(res.status).toBe(403);
  });

  it('returns only the authenticated student attendance history', async () => {
    const res = await request(app)
      .get('/api/v1/me/attendance')
      .set(bearer(student));

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].eventId).toBe(event.id);
  });

  it('lets the event club officer list event attendance', async () => {
    const res = await request(app)
      .get(`/api/v1/events/${event.id}/attendance`)
      .set(bearer(officer));

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(2);
  });

  it('blocks students from listing all event attendance', async () => {
    const res = await request(app)
      .get(`/api/v1/events/${event.id}/attendance`)
      .set(bearer(student));

    expect(res.status).toBe(403);
  });
});
