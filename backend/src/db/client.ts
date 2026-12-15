import { PrismaClient } from '@prisma/client';
import { env } from '../config/env';

// datasourceUrl is passed explicitly so DATABASE_URL_TEST is honoured when NODE_ENV=test.
export const prisma = new PrismaClient({
  datasourceUrl: env.DATABASE_URL,
  log: env.isProduction ? ['error'] : ['error', 'warn'],
});

export async function disconnectDatabase(): Promise<void> {
  await prisma.$disconnect();
}
