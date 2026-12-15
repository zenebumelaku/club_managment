import express from 'express';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { errorHandler } from '../src/middleware/errorHandler';
import { asyncHandler } from '../src/utils/asyncHandler';
import { ApiError } from '../src/utils/errors';

// Uses a tiny standalone Express app, so this test never touches the database.
function buildApp() {
  const app = express();
  app.use(express.json());
  app.use((req, _res, next) => {
    (req as unknown as { id: string }).id = 'test-request-id'; // what pino-http provides in the real app
    next();
  });

  app.get('/api-error', () => {
    throw new ApiError(409, 'CONFLICT', 'Duplicate thing', [{ field: 'name' }]);
  });
  app.get(
    '/async-error',
    asyncHandler(async () => {
      throw ApiError.notFound('Nope');
    }),
  );
  app.get('/unknown-error', () => {
    throw new Error('super secret internal detail');
  });
  app.post('/json', (_req, res) => {
    res.json({ ok: true });
  });

  app.use(errorHandler);
  return app;
}

describe('errorHandler', () => {
  it('maps a thrown ApiError to the standard error envelope', async () => {
    const res = await request(buildApp()).get('/api-error');

    expect(res.status).toBe(409);
    expect(res.body).toEqual({
      success: false,
      message: 'Duplicate thing',
      error: { code: 'CONFLICT', details: [{ field: 'name' }] },
      requestId: 'test-request-id',
    });
  });

  it('handles ApiError thrown from async handlers', async () => {
    const res = await request(buildApp()).get('/async-error');

    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });

  it('hides internals of unknown errors (500, no stack, no original message)', async () => {
    const res = await request(buildApp()).get('/unknown-error');

    expect(res.status).toBe(500);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('INTERNAL_ERROR');
    expect(res.body.message).toBe('Internal server error');
    expect(JSON.stringify(res.body)).not.toContain('super secret internal detail');
    expect(JSON.stringify(res.body)).not.toContain('stack');
  });

  it('returns 400 for malformed JSON bodies', async () => {
    const res = await request(buildApp()).post('/json').set('Content-Type', 'application/json').send('{bad json');

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('BAD_REQUEST');
  });
});
