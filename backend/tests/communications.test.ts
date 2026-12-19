import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { app } from '../src/app';
import { disconnectDatabase, prisma } from '../src/db/client';
import { bearer, cleanup, createClub, createUser, type TestUser } from './helpers/clubFixtures';

let officer: TestUser;
let otherOfficer: TestUser;
let student: TestUser;
let admin: TestUser;
let club: { id: string };
let otherClub: { id: string };
let ownAnnouncementId: string;
let otherAnnouncementId: string;

describe('announcements and notifications', () => {
  beforeAll(async () => {
    officer = await createUser('officer', 'communications-officer');
    otherOfficer = await createUser('officer', 'communications-other-officer');
    student = await createUser('student', 'communications-student');
    admin = await createUser('admin', 'communications-admin');
    club = await createClub('Communications Club', { officers: [{ user: officer }] });
    otherClub = await createClub('Other Communications Club', { officers: [{ user: otherOfficer }] });

    await prisma.clubMember.create({ data: { clubId: club.id, userId: student.id, status: 'Active' } });
  });

  afterAll(async () => {
    // If the test database is unavailable, beforeAll can fail before users exist.
    const userIds = [officer?.id, otherOfficer?.id, student?.id, admin?.id].filter(
      (id): id is string => Boolean(id),
    );
    if (userIds.length === 0) {
      await disconnectDatabase();
      return;
    }
    await prisma.announcement.deleteMany({ where: { publishedById: { in: userIds } } });
    await prisma.notification.deleteMany({ where: { userId: { in: userIds } } });
    await cleanup();
    await disconnectDatabase();
  });

  it('publishes a club announcement for an assigned officer', async () => {
    const res = await request(app)
      .post('/api/v1/announcements')
      .set(bearer(officer))
      .send({ title: 'Club meeting', content: 'The next meeting is on Wednesday.', clubId: club.id });

    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({
      title: 'Club meeting',
      content: 'The next meeting is on Wednesday.',
      clubId: club.id,
      isUniversityWide: false,
    });
    ownAnnouncementId = res.body.data.id;
  });

  it('enforces club ownership and allows admins to publish university-wide announcements', async () => {
    const otherClubAttempt = await request(app)
      .post('/api/v1/announcements')
      .set(bearer(otherOfficer))
      .send({ title: 'Not my club', content: 'This should be rejected.', clubId: club.id });
    expect(otherClubAttempt.status).toBe(403);

    expect(
      (
        await request(app)
          .post('/api/v1/announcements')
          .set(bearer(admin))
          .send({ title: 'Admin club post', content: 'Admins use university scope.', clubId: club.id })
      ).status,
    ).toBe(403);

    const university = await request(app)
      .post('/api/v1/announcements')
      .set(bearer(admin))
      .send({ title: 'University update', content: 'All clubs should review the new guidance.', isUniversityWide: true });
    expect(university.status).toBe(201);
    expect(university.body.data).toMatchObject({ isUniversityWide: true, clubId: null });
  });

  it('shows students university-wide and active-club announcements only', async () => {
    const other = await request(app)
      .post('/api/v1/announcements')
      .set(bearer(otherOfficer))
      .send({ title: 'Other club update', content: 'Only the other club should see this.', clubId: otherClub.id });
    expect(other.status).toBe(201);
    otherAnnouncementId = other.body.data.id;

    const list = await request(app).get('/api/v1/announcements').set(bearer(student));
    expect(list.status).toBe(200);
    const ids = list.body.data.map((announcement: { id: string }) => announcement.id);
    expect(ids).toContain(ownAnnouncementId);
    expect(ids).not.toContain(otherAnnouncementId);

    expect((await request(app).get(`/api/v1/announcements/${ownAnnouncementId}`).set(bearer(student))).status).toBe(200);
    expect((await request(app).get(`/api/v1/announcements/${otherAnnouncementId}`).set(bearer(student))).status).toBe(404);
  });

  it('lists only the logged-in user notifications and marks one as read', async () => {
    const own = await prisma.notification.create({
      data: {
        userId: student.id,
        type: 'membership.approved',
        title: 'Membership approved',
        message: 'You joined the club.',
      },
    });
    await prisma.notification.create({
      data: {
        userId: student.id,
        type: 'event.rsvp.confirmed',
        title: 'RSVP confirmed',
        message: 'Your RSVP is confirmed.',
      },
    });
    const otherUserNotification = await prisma.notification.create({
      data: {
        userId: otherOfficer.id,
        type: 'private.test',
        title: 'Private notification',
        message: 'This belongs to another user.',
      },
    });

    const list = await request(app).get('/api/v1/notifications').set(bearer(student));
    expect(list.status).toBe(200);
    expect(list.body.data).toHaveLength(2);
    expect(list.body.data.map((notification: { id: string }) => notification.id)).not.toContain(otherUserNotification.id);

    const read = await request(app)
      .patch(`/api/v1/notifications/${own.id}/read`)
      .set(bearer(student));
    expect(read.status).toBe(200);
    expect(read.body.data).toMatchObject({ id: own.id, isRead: true });
    expect(read.body.data.readAt).toBeTruthy();
  });

  it('prevents cross-user reads and marks all own unread notifications as read', async () => {
    const foreign = await prisma.notification.findFirstOrThrow({ where: { userId: otherOfficer.id } });
    expect((await request(app).patch(`/api/v1/notifications/${foreign.id}/read`).set(bearer(student))).status).toBe(404);

    const result = await request(app).patch('/api/v1/notifications/read-all').set(bearer(student));
    expect(result.status).toBe(200);
    expect(result.body.data.updatedCount).toBe(1);

    const unread = await prisma.notification.count({ where: { userId: student.id, readAt: null } });
    expect(unread).toBe(0);
    expect(await prisma.notification.count({ where: { id: foreign.id, readAt: null } })).toBe(1);
  });
});
