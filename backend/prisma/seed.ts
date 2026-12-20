import 'dotenv/config';
import bcrypt from 'bcrypt';
import { PrismaClient, UserRole } from '@prisma/client';
import { seedCommunications } from './seed-communications';

const prisma = new PrismaClient();
const ROUNDS = Math.max(10, Number(process.env.BCRYPT_ROUNDS ?? 10) || 10);

// DEVELOPMENT-ONLY demo accounts. Never use these passwords outside local dev.
const DEMO_USERS: Array<{
  email: string;
  password: string;
  name: string;
  identifier: string;
  department: string;
  role: UserRole;
}> = [
  {
    email: 'abebe.bikila@aau.edu.et',
    password: 'Student@12345',
    name: 'Abebe Bikila',
    identifier: 'UGR/4821/15',
    department: 'Software Engineering',
    role: UserRole.student,
  },
  {
    email: 'dawit.mekonnen@aau.edu.et',
    password: 'Officer@12345',
    name: 'Dawit Mekonnen',
    identifier: 'UGR/2104/14',
    department: 'Electrical Engineering',
    role: UserRole.officer,
  },
  {
    email: 'tigist.tadesse@aau.edu.et',
    password: 'Admin@12345',
    name: 'Dr. Tigist Tadesse',
    identifier: 'STF/0412/09',
    department: 'Dean of Students Office',
    role: UserRole.admin,
  },
];

async function main(): Promise<void> {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Refusing to seed demo data when NODE_ENV=production.');
  }

  // Users: create only if missing (idempotent; never overwrites existing passwords).
  for (const u of DEMO_USERS) {
    const existing = await prisma.user.findUnique({ where: { email: u.email } });
    if (existing) {
      console.log(`user exists, skipped: ${u.email}`);
      continue;
    }
    const passwordHash = await bcrypt.hash(u.password, ROUNDS);
    await prisma.user.create({
      data: {
        email: u.email,
        passwordHash,
        name: u.name,
        identifier: u.identifier,
        department: u.department,
        role: u.role,
      },
    });
    console.log(`user created: ${u.email} (${u.role})`);
  }

  const admin = await prisma.user.findUniqueOrThrow({ where: { email: 'tigist.tadesse@aau.edu.et' } });

  // Academic years + one setting, in a single transaction.
  await prisma.$transaction(async (tx) => {
    await tx.academicYear.upsert({
      where: { name: '2025/26' },
      update: {},
      create: {
        name: '2025/26',
        startDate: new Date('2025-09-01'),
        endDate: new Date('2026-06-30'),
        isActive: false,
        createdById: admin.id,
        updatedById: admin.id,
      },
    });

    const current = await tx.academicYear.upsert({
      where: { name: '2026/27' },
      update: {},
      create: {
        name: '2026/27',
        startDate: new Date('2026-09-01'),
        endDate: new Date('2027-06-30'),
        isActive: false,
        createdById: admin.id,
        updatedById: admin.id,
      },
    });

    // Only activate if NO year is currently active (respects the single-active rule).
    const active = await tx.academicYear.findFirst({ where: { isActive: true } });
    if (!active) {
      await tx.academicYear.update({
        where: { id: current.id },
        data: { isActive: true, updatedById: admin.id },
      });
    }

    await tx.academicYearSetting.upsert({
      where: { academicYearId_key: { academicYearId: current.id, key: 'clubRenewalOpen' } },
      update: {},
      create: {
        academicYearId: current.id,
        key: 'clubRenewalOpen',
        value: true,
        updatedById: admin.id,
      },
    });
  });

  // Demo club and one published event; the existing ClubOfficer assignment drives event ownership checks.
  const student = await prisma.user.findUniqueOrThrow({ where: { email: 'abebe.bikila@aau.edu.et' } });
  const officer = await prisma.user.findUniqueOrThrow({ where: { email: 'dawit.mekonnen@aau.edu.et' } });
  const club = await prisma.club.upsert({
    where: { name: 'AAU Technology Club' },
    update: {},
    create: {
      name: 'AAU Technology Club',
      category: 'Technology',
      campus: 'AAU Main Campus',
      charteredYear: 2026,
      description: 'A seeded example club for local development.',
      createdById: officer.id,
    },
  });
  await prisma.clubOfficer.upsert({
    where: { clubId_userId: { clubId: club.id, userId: officer.id } },
    update: { role: 'President', isPrimary: true, endedAt: null },
    create: { clubId: club.id, userId: officer.id, role: 'President', isPrimary: true },
  });
  let event = await prisma.event.findFirst({ where: { clubId: club.id, title: 'Technology Club Meetup' } });
  if (!event) {
    event = await prisma.event.create({
      data: {
        clubId: club.id,
        createdById: officer.id,
        approvedById: admin.id,
        title: 'Technology Club Meetup',
        description: 'A seeded example event for local development.',
        location: 'AAU Main Campus',
        startsAt: new Date('2027-01-15T10:00:00Z'),
        endsAt: new Date('2027-01-15T12:00:00Z'),
        capacity: 80,
        status: 'Published',
        approvalStatus: 'Approved',
        publishedAt: new Date(),
        checkInCode: 'AAU-TECH-MEETUP',
      },
    });
  } else if (!event.checkInCode) {
    event = await prisma.event.update({ where: { id: event.id }, data: { checkInCode: 'AAU-TECH-MEETUP' } });
  }

  await prisma.attendance.upsert({
    where: { eventId_studentId: { eventId: event.id, studentId: student.id } },
    update: {},
    create: {
      eventId: event.id,
      studentId: student.id,
      studentName: student.name,
      method: 'ManualEntry',
      status: 'CheckedIn',
      recordedById: officer.id,
    },
  });

  console.log('Seed complete.');
  await seedCommunications(prisma);
}

main()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
