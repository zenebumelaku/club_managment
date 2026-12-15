import request from 'supertest';
import { afterAll, describe, expect, it } from 'vitest';
import { app } from '../src/app';
import { disconnectDatabase } from '../src/config/database';

describe('GET /api/v1/health', () => {
  afterAll(async () => {
    await disconnectDatabase();
  });

  it('returns 200 with the standard success envelope', async () => {
    const res = await request(app).get('/api/v1/health');

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(typeof res.body.message).toBe('string');
    expect(res.body.meta).toBeNull();
    expect(res.body.data).toMatchObject({ status: 'ok', db: 'up' });
    expect(typeof res.body.data.version).toBe('string');
    expect(new Date(res.body.data.timestamp).toISOString()).toBe(res.body.data.timestamp); // valid UTC ISO
    expect(res.headers['x-request-id']).toBeTruthy();
  });
});
