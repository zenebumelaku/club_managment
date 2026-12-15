import { randomUUID } from 'crypto';
import bcrypt from 'bcrypt';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { app } from '../src/app';
import { disconnectDatabase, prisma } from '../src/db/client';
import { signAccessToken } from '../src/middleware/authenticate';

const suffix = randomUUID().slice(0, 8);
const password = 'StrongPass@123';
let userId = '';
let inactiveId = '';
let studentToken = '';
let officerToken = '';
let adminToken = '';
const email = `auth-${suffix}@example.test`;

async function createUser(role: 'student' | 'officer' | 'admin', status: 'Active' | 'Inactive' = 'Active') {
  return prisma.user.create({
    data: {
      email: `${role}-${suffix}-${randomUUID().slice(0, 4)}@example.test`,
      passwordHash: await bcrypt.hash(password, 10),
      name: `Test ${role}`,
      identifier: `TEST/${role}/${randomUUID().slice(0, 8)}`,
      department: 'Testing',
      role,
      status,
      tokenVersion: 0,
    },
  });
}

describe('authentication endpoints', () => {
  beforeAll(async () => {
    const student = await prisma.user.create({
      data: {
        email,
        passwordHash: await bcrypt.hash(password, 10),
        name: 'Auth Student',
        identifier: `AUTH/${suffix}`,
        department: 'Testing',
        role: 'student',
        tokenVersion: 0,
      },
    });
    userId = student.id;
    studentToken = signAccessToken(student);

    const officer = await createUser('officer');
    officerToken = signAccessToken(officer);
    const admin = await createUser('admin');
    adminToken = signAccessToken(admin);

    const inactive = await createUser('student', 'Inactive');
    inactiveId = inactive.id;
  });

  afterAll(async () => {
    await prisma.user.deleteMany({
      where: { OR: [{ id: userId }, { id: inactiveId }, { email: { contains: suffix } }] },
    });
    await disconnectDatabase();
  });

  it('logs in with valid credentials and never returns passwordHash', async () => {
    const res = await request(app).post('/api/v1/auth/login').send({ email, password });
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.accessToken).toBeTruthy();
    expect(res.body.data.tokenType).toBe('Bearer');
    expect(res.body.data.user).toMatchObject({ id: userId, role: 'student' });
    expect(res.body.data.user.passwordHash).toBeUndefined();
  });

  it('rejects invalid credentials', async () => {
    const res = await request(app).post('/api/v1/auth/login').send({ email, password: 'wrong-password' });
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
  });

  it('rejects inactive accounts', async () => {
    const inactive = await prisma.user.findUniqueOrThrow({ where: { id: inactiveId } });
    const res = await request(app).post('/api/v1/auth/login').send({
      email: inactive.email,
      password,
    });
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('ACCOUNT_INACTIVE');
  });

  it('returns the authenticated user from /auth/me', async () => {
    const res = await request(app).get('/api/v1/auth/me').set('Authorization', `Bearer ${studentToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ id: userId, email, role: 'student' });
    expect(res.body.data.passwordHash).toBeUndefined();
  });

  
it('invalidates the current token on logout but allows a fresh login', async () => {
  // 1. Log out using the existing token.
  const logoutRes = await request(app)
    .post('/api/v1/auth/logout')
    .set('Authorization', `Bearer ${studentToken}`);

  expect(logoutRes.status).toBe(200);

  // 2. The old token must no longer work.
  const oldTokenRes = await request(app)
    .get('/api/v1/auth/me')
    .set('Authorization', `Bearer ${studentToken}`);

  expect(oldTokenRes.status).toBe(401);

  // 3. Login again to obtain a token with the updated tokenVersion.
  const loginRes = await request(app)
    .post('/api/v1/auth/login')
    .send({ email, password });

  expect(loginRes.status).toBe(200);

  const newToken = loginRes.body.data.accessToken;

  // 4. The new token must work.
  const newTokenRes = await request(app)
    .get('/api/v1/auth/me')
    .set('Authorization', `Bearer ${newToken}`);

  expect(newTokenRes.status).toBe(200);
  expect(newTokenRes.body.data.id).toBe(userId);
});


  it('requires authentication for /auth/me', async () => {
    const res = await request(app).get('/api/v1/auth/me');
    expect(res.status).toBe(401);
  });
});
