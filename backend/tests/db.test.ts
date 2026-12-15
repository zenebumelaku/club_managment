import { afterAll, describe, expect, it } from 'vitest';
import { disconnectDatabase, prisma } from '../src/config/database';

// Requires a reachable PostgreSQL (DATABASE_URL_TEST if set, otherwise DATABASE_URL).
// Read-only: runs SELECT 1 and nothing else.
describe('database connection', () => {
  afterAll(async () => {
    await disconnectDatabase();
  });

  it('connects to PostgreSQL and runs SELECT 1', async () => {
    const rows = await prisma.$queryRaw<Array<{ ok: number }>>`SELECT 1 AS ok`;
    expect(rows).toHaveLength(1);
    expect(Number(rows[0].ok)).toBe(1);
  });
});
