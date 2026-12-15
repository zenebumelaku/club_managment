import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
    fileParallelism: false,
    testTimeout: 15000,
    hookTimeout: 15000,
    env: {
      NODE_ENV: 'test',
      LOG_LEVEL: 'silent',
      // Safe test-only defaults; real values in .env take precedence only if these are removed.
      JWT_SECRET: 'test-only-jwt-secret-at-least-32-characters-long',
      CORS_ORIGIN: 'http://localhost:3000',
    },
  },
});
