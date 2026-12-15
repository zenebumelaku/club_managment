/**
 * DEV-ONLY helper: prints a JWT for a seeded user so you can call the API before a login
 * endpoint exists. Usage:
 *   npm run dev:token -- admin
 *   npm run dev:token -- officer
 *   npm run dev:token -- student
 *   npm run dev:token -- someone@aau.edu.et
 */
import { prisma } from '../src/config/database';
import { env } from '../src/config/env';
import { signAccessToken } from '../src/middleware/authenticate';

async function main(): Promise<void> {
  if (env.isProduction) throw new Error('dev-token is disabled in production.');

  const arg = process.argv[2];
  if (!arg) throw new Error('Usage: npm run dev:token -- <student|officer|admin|email>');

  const roles = ['student', 'officer', 'admin'] as const;
  const user = (roles as readonly string[]).includes(arg)
    ? await prisma.user.findFirst({ where: { role: arg as (typeof roles)[number], status: 'Active' }, orderBy: { createdAt: 'asc' } })
    : await prisma.user.findUnique({ where: { email: arg } });

  if (!user) throw new Error(`No matching user found. Did you run "npm run seed"?`);

  console.log(`User: ${user.email} (${user.role})`);
  console.log(`Authorization: Bearer ${signAccessToken(user)}`);
}

main()
  .catch((err) => {
    console.error(err instanceof Error ? err.message : err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
