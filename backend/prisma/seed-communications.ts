import type { PrismaClient } from '@prisma/client';

/** Development-only communication examples. All writes are idempotent. */
export async function seedCommunications(prisma: PrismaClient): Promise<void> {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Refusing to seed demo data when NODE_ENV=production.');
  }

  const admin = await prisma.user.findUnique({ where: { email: 'tigist.tadesse@aau.edu.et' } });
  const student = await prisma.user.findUnique({ where: { email: 'abebe.bikila@aau.edu.et' } });
  if (!admin || !student) {
    console.warn('Communication seed skipped: demo users are not available.');
    return;
  }

  const universityAnnouncement = await prisma.announcement.findFirst({
    where: { title: 'Welcome to the UniSphere club community', isUniversityWide: true },
    select: { id: true },
  });
  if (!universityAnnouncement) {
    await prisma.announcement.create({
      data: {
        title: 'Welcome to the UniSphere club community',
        content: 'Follow this space for important university-wide club updates and opportunities.',
        isUniversityWide: true,
        publishedById: admin.id,
      },
    });
  }

  const robotics = await prisma.club.findFirst({ where: { name: 'AAU Robotics & AI Club' } });
  const dawit = await prisma.user.findUnique({ where: { email: 'dawit.mekonnen@aau.edu.et' } });
  if (robotics && dawit) {
    const clubAnnouncement = await prisma.announcement.findFirst({
      where: { title: 'Robotics workshop registration is open', clubId: robotics.id },
      select: { id: true },
    });
    if (!clubAnnouncement) {
      await prisma.announcement.create({
        data: {
          title: 'Robotics workshop registration is open',
          content: 'Registration is open for this week\'s embedded systems workshop in 5 Kilo Lab 302.',
          clubId: robotics.id,
          publishedById: dawit.id,
        },
      });
    }
  }

  const notifications = [
    {
      userId: student.id,
      type: 'membership.approved',
      title: 'Membership approved',
      message: 'Your membership in AAU Robotics & AI Club was approved.',
      data: robotics ? { clubId: robotics.id } : {},
    },
    {
      userId: student.id,
      type: 'event.rsvp.confirmed',
      title: 'Event RSVP confirmed',
      message: 'Your RSVP for the UniSphere club orientation is confirmed.',
      data: { eventName: 'UniSphere club orientation' },
    },
  ];

  for (const notification of notifications) {
    const existing = await prisma.notification.findFirst({
      where: { userId: notification.userId, type: notification.type, title: notification.title },
      select: { id: true },
    });
    if (existing) continue;
    await prisma.notification.create({ data: notification });
  }

  console.log('Communication seed complete.');
}

if (require.main === module) {
  const { PrismaClient: Client } = require('@prisma/client') as typeof import('@prisma/client');
  const prisma = new Client();
  seedCommunications(prisma)
    .catch((err) => {
      console.error('Communication seed failed:', err);
      process.exitCode = 1;
    })
    .finally(async () => prisma.$disconnect());
}
