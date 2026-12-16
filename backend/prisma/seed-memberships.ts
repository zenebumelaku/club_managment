import 'dotenv/config';
import bcrypt from 'bcrypt';
import { ClubMemberStatus, PrismaClient } from '@prisma/client';

// DEVELOPMENT-ONLY membership & join-request seed data mirroring src/data/seedData.ts.
// Idempotent: users are matched by identifier, memberships by (clubId, userId),
// and pending join requests by (clubId, userId, status = Pending).

const SEED_MEMBERS: Array<{
  name: string;
  studentId: string;
  department: string;
  year: string;
  status: ClubMemberStatus;
  joinedAt: string;
}> = [
  {
    name: 'Abebe Bikila',
    studentId: 'UGR/4821/15',
    department: 'Software Engineering',
    year: 'Year 3',
    status: 'Active',
    joinedAt: '2024-10-12T09:00:00.000Z',
  },
  {
    name: 'Meron Girma',
    studentId: 'UGR/3981/15',
    department: 'Electrical Engineering',
    year: 'Year 3',
    status: 'Officer',
    joinedAt: '2024-11-03T09:00:00.000Z',
  },
  {
    name: 'Biniyam Kebede',
    studentId: 'UGR/5512/15',
    department: 'Computer Science',
    year: 'Year 3',
    status: 'Active',
    joinedAt: '2025-02-18T09:00:00.000Z',
  },
  {
    name: 'Kidist Hailu',
    studentId: 'UGR/1129/14',
    department: 'Mechanical Engineering',
    year: 'Year 4',
    status: 'Inactive',
    joinedAt: '2023-10-19T09:00:00.000Z',
  },
  {
    name: 'Tigist Haile',
    studentId: 'UGR/1904/16',
    department: 'Software Engineering',
    year: 'Year 2',
    status: 'Active',
    joinedAt: '2025-10-08T09:00:00.000Z',
  },
];

const SEED_JOIN_REQUESTS: Array<{
  name: string;
  studentId: string;
  department: string;
  year: string;
  note: string;
}> = [
  {
    name: 'Selamawit Tesfaye',
    studentId: 'UGR/6102/16',
    department: 'Electrical Engineering',
    year: 'Year 2',
    note: 'Interested in embedded systems and PCB design workshops.',
  },
  {
    name: 'Yonas Alemu',
    studentId: 'UGR/3398/15',
    department: 'Computer Science',
    year: 'Year 3',
    note: 'Excited to contribute to computer vision and AI study groups.',
  },
  {
    name: 'Hanna Bekele',
    studentId: 'UGR/7712/16',
    department: 'Mechanical Engineering',
    year: 'Year 2',
    note: 'Want to help build mechanical chassis for the robotics hackathon.',
  },
  {
    name: 'Biruk Teshome',
    studentId: 'UGR/6841/16',
    department: 'Software Engineering',
    year: 'Year 2',
    note: 'Looking forward to ROS2 and autonomous navigation sessions.',
  },
];

async function ensureStudentUser(
  prisma: PrismaClient,
  input: { name: string; studentId: string; department: string },
  passwordHash: string,
) {
  const existing = await prisma.user.findUnique({ where: { identifier: input.studentId } });
  if (existing) return existing;

  const slug = input.name
    .toLowerCase()
    .replace(/[^a-z]+/g, '.')
    .replace(/^\.|\.$/g, '');

  return prisma.user.create({
    data: {
      email: `${slug}@aau.edu.et`,
      passwordHash,
      name: input.name,
      identifier: input.studentId,
      department: input.department,
      role: 'student',
    },
  });
}

export async function seedMemberships(prisma: PrismaClient, rounds = 10): Promise<void> {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Refusing to seed demo data when NODE_ENV=production.');
  }

  const robotics = await prisma.club.findFirst({ where: { name: 'AAU Robotics & AI Club' } });
  if (!robotics) {
    console.warn('AAU Robotics & AI Club not found; run seed-clubs first before seeding memberships.');
    return;
  }

  const passwordHash = await bcrypt.hash('Student@12345', rounds);

  for (const m of SEED_MEMBERS) {
    const user = await ensureStudentUser(prisma, m, passwordHash);
    const existing = await prisma.clubMember.findUnique({
      where: { clubId_userId: { clubId: robotics.id, userId: user.id } },
    });
    if (existing) {
      console.log(`membership exists, skipped: ${m.studentId}`);
      continue;
    }

    await prisma.clubMember.create({
      data: {
        clubId: robotics.id,
        userId: user.id,
        year: m.year,
        status: m.status,
        joinedAt: new Date(m.joinedAt),
        ...(m.status === 'Inactive' ? { deactivatedAt: new Date('2026-01-10T09:00:00.000Z') } : {}),
      },
    });
    console.log(`membership created: ${m.name} (${m.status})`);
  }

  for (const r of SEED_JOIN_REQUESTS) {
    const user = await ensureStudentUser(prisma, r, passwordHash);
    const existingPending = await prisma.joinRequest.findFirst({
      where: { clubId: robotics.id, userId: user.id, status: 'Pending' },
    });
    if (existingPending) {
      console.log(`pending join request exists, skipped: ${r.studentId}`);
      continue;
    }

    await prisma.joinRequest.create({
      data: {
        clubId: robotics.id,
        userId: user.id,
        year: r.year,
        note: r.note,
        status: 'Pending',
      },
    });
    console.log(`join request created: ${r.name}`);
  }
}

if (require.main === module) {
  const prisma = new PrismaClient();
  const rounds = Math.max(10, Number(process.env.BCRYPT_ROUNDS ?? 10) || 10);
  seedMemberships(prisma, rounds)
    .then(() => {
      console.log('Membership seed complete.');
    })
    .catch((err) => {
      console.error('Membership seed failed:', err);
      process.exitCode = 1;
    })
    .finally(async () => {
      await prisma.$disconnect();
    });
}
