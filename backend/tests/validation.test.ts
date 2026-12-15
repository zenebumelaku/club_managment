import { randomUUID } from 'crypto';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { app } from '../src/app';
import { disconnectDatabase, prisma } from '../src/config/database';
import { signAccessToken } from '../src/middleware/authenticate';

// Creates ONE temporary admin user (random email/identifier) and deletes it afterwards.
// Nothing else is written, so this is safe on a development database.
const suffix = randomUUID().slice(0, 8);
let token = '';
let userId = '';

describe('request validation and auth envelope', () => {
  beforeAll(async () => {
    const user = await prisma.user.create({
      data: {
        email: `vitest-admin-${suffix}@example.test`,
        passwordHash: 'not-a-real-hash',
        name: 'Vitest Admin',
        identifier: `TEST/${suffix}`,
        department: 'Testing',
        role: 'admin',
      },
    });
    userId = user.id;
    token = signAccessToken(user);
  });

  afterAll(async () => {
    if (userId) await prisma.user.delete({ where: { id: userId } }).catch(() => undefined);
    await disconnectDatabase();
  });

  it('POST /academic-years rejects an invalid body with 400 + standard error envelope', async () => {
    const res = await request(app)
      .post('/api/v1/academic-years')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'not-a-year', startDate: '2026-13-45', endDate: 'nope', extra: true });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(typeof res.body.message).toBe('string');
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(Array.isArray(res.body.error.details)).toBe(true);
    expect(res.body.error.details.length).toBeGreaterThan(0);
    expect(typeof res.body.requestId).toBe('string');
  });

  it('GET /academic-years rejects an invalid query with 400', async () => {
    const res = await request(app).get('/api/v1/academic-years?page=0').set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('rejects requests without a token with 401 in the standard envelope', async () => {
    const res = await request(app).get('/api/v1/academic-years');

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
  });
});
