import { randomUUID } from 'crypto';
import bcrypt from 'bcrypt';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { app } from '../src/app';
import { disconnectDatabase, prisma } from '../src/db/client';
import { signAccessToken } from '../src/middleware/authenticate';

const suffix = randomUUID().slice(0, 8);
const passwordHashPromise = bcrypt.hash('StrongPass@123', 10);
let student: { id: string; email: string; token: string };
let officer: { id: string; email: string; token: string };
let admin: { id: string; email: string; token: string };

async function create(role: 'student' | 'officer' | 'admin') {
  const user = await prisma.user.create({
    data: {
      email: `${role}-${suffix}-${randomUUID().slice(0, 4)}@example.test`,
      passwordHash: await passwordHashPromise,
      name: `Test ${role}`,
      identifier: `USER/${role}/${randomUUID().slice(0, 8)}`,
      department: 'Testing',
      role,
    },
  });
  return { id: user.id, email: user.email, token: signAccessToken(user) };
}

describe('user management and role permissions', () => {
  beforeAll(async () => {
    student = await create('student');
    officer = await create('officer');
    admin = await create('admin');
  });

  afterAll(async () => {
    await prisma.user.deleteMany({ where: { email: { contains: suffix } } });
    await disconnectDatabase();
  });

  it('allows an admin to list users but denies students and officers', async () => {
    const allowed = await request(app).get('/api/v1/users').set('Authorization', `Bearer ${admin.token}`);
    const studentDenied = await request(app).get('/api/v1/users').set('Authorization', `Bearer ${student.token}`);
    const officerDenied = await request(app).get('/api/v1/users').set('Authorization', `Bearer ${officer.token}`);
    expect(allowed.status).toBe(200);
    expect(allowed.body.data.every((u: { passwordHash?: string }) => !u.passwordHash)).toBe(true);
    expect(studentDenied.status).toBe(403);
    expect(officerDenied.status).toBe(403);
  });

  it('allows a user to retrieve and update their own profile', async () => {
    const get = await request(app).get(`/api/v1/users/${student.id}`).set('Authorization', `Bearer ${student.token}`);
    expect(get.status).toBe(200);
    const patch = await request(app)
      .patch(`/api/v1/users/${student.id}`)
      .set('Authorization', `Bearer ${student.token}`)
      .send({ name: 'Updated Student' });
    expect(patch.status).toBe(200);
    expect(patch.body.data.name).toBe('Updated Student');
    expect(patch.body.data.passwordHash).toBeUndefined();
  });

  it('prevents a user from viewing another user profile', async () => {
    const res = await request(app).get(`/api/v1/users/${officer.id}`).set('Authorization', `Bearer ${student.token}`);
    expect(res.status).toBe(403);
  });

  it('allows only admins to change roles and prevents self-role changes', async () => {
    const denied = await request(app)
      .patch(`/api/v1/users/${student.id}/role`)
      .set('Authorization', `Bearer ${student.token}`)
      .send({ role: 'officer' });
    expect(denied.status).toBe(403);

    const selfChange = await request(app)
      .patch(`/api/v1/users/${admin.id}/role`)
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ role: 'student' });
    expect(selfChange.status).toBe(403);

    const allowed = await request(app)
      .patch(`/api/v1/users/${student.id}/role`)
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ role: 'officer' });
    expect(allowed.status).toBe(200);
    expect(allowed.body.data.role).toBe('officer');
  });

  it('allows only admins to deactivate accounts and deactivation blocks existing tokens', async () => {
    const denied = await request(app)
      .patch(`/api/v1/users/${officer.id}/status`)
      .set('Authorization', `Bearer ${officer.token}`)
      .send({ status: 'Inactive' });
    expect(denied.status).toBe(403);

    const allowed = await request(app)
      .patch(`/api/v1/users/${officer.id}/status`)
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ status: 'Inactive' });
    expect(allowed.status).toBe(200);
    const blocked = await request(app).get('/api/v1/auth/me').set('Authorization', `Bearer ${officer.token}`);
    expect(blocked.status).toBe(403);
    expect(blocked.body.error.code).toBe('ACCOUNT_INACTIVE');
  });
});
