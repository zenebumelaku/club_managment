import bcrypt from 'bcrypt';
import type { PrismaClient } from '@prisma/client';

// DEVELOPMENT-ONLY club data, mirroring src/data/seedData.ts of the frontend.
// Idempotent: clubs are matched by name, officers by (club, user); nothing is overwritten.

type CategoryDb = 'Technology' | 'Academic' | 'Volunteer' | 'ArtsCulture' | 'Sports';
const CATEGORY: Record<string, CategoryDb> = {
  Technology: 'Technology',
  Academic: 'Academic',
  Volunteer: 'Volunteer',
  'Arts & Culture': 'ArtsCulture',
  Sports: 'Sports',
};

interface SeedOfficer { name: string; role: string; studentId: string; isPrimary?: boolean }
interface SeedClub {
  name: string; category: string; campus: string; memberCount: number; charteredYear: number;
  status: 'Active' | 'Pending Renewal' | 'Suspended'; description: string; telegramUrl: string; email: string;
  iconName: string; meetingSchedule: string; constitutionFile: string; constitutionVerified: boolean;
  officers: SeedOfficer[];
}

const CLUBS: SeedClub[] = [
  {
    "name": "AAU Robotics & AI Club",
    "category": "Technology",
    "campus": "5 Kilo Campus",
    "memberCount": 142,
    "charteredYear": 2019,
    "status": "Active",
    "description": "Weekly embedded systems workshops, AI study groups, and national robotics hackathon preparation at 5 Kilo Technology Campus.",
    "telegramUrl": "https://t.me/aau_robotics_ai",
    "email": "robotics.club@aau.edu.et",
    "iconName": "smart_toy",
    "meetingSchedule": "Wednesdays, 4:00 PM · 5 Kilo Lab 302",
    "constitutionFile": "AAU_Robotics_Constitution_2025.pdf",
    "constitutionVerified": true,
    "officers": [
      {
        "name": "Dawit Mekonnen",
        "role": "President",
        "studentId": "UGR/2104/14",
        "isPrimary": true
      },
      {
        "name": "Meron Girma",
        "role": "Vice President",
        "studentId": "UGR/3981/15"
      },
      {
        "name": "Biniyam Kebede",
        "role": "Event Coordinator",
        "studentId": "UGR/5512/15"
      }
    ]
  },
  {
    "name": "Debate & Model UN Society",
    "category": "Academic",
    "campus": "Sidist Kilo Campus",
    "memberCount": 118,
    "charteredYear": 2016,
    "status": "Active",
    "description": "Parliamentary debate training, diplomatic simulation, and regional Model United Nations preparation across East Africa.",
    "telegramUrl": "https://t.me/aau_debate_mun",
    "email": "debate.mun@aau.edu.et",
    "iconName": "gavel",
    "meetingSchedule": "Fridays, 4:30 PM · Eshetu Chole Hall",
    "constitutionFile": "AAU_Debate_MUN_Charter_2025.pdf",
    "constitutionVerified": true,
    "officers": [
      {
        "name": "Bethelhem Desta",
        "role": "President",
        "studentId": "UGR/1920/14",
        "isPrimary": true
      },
      {
        "name": "Abebe Bikila",
        "role": "Committee Lead",
        "studentId": "UGR/4821/15"
      }
    ]
  },
  {
    "name": "Green Campus Initiative",
    "category": "Volunteer",
    "campus": "4 Kilo Campus",
    "memberCount": 175,
    "charteredYear": 2018,
    "status": "Pending Renewal",
    "description": "Campus reforestation, zero-waste student campaigns, and Saturday environmental stewardship drives across AAU.",
    "telegramUrl": "https://t.me/aau_green_campus",
    "email": "greencampus@aau.edu.et",
    "iconName": "eco",
    "meetingSchedule": "Saturdays, 8:30 AM · 4 Kilo Courtyard",
    "constitutionFile": "Green_Campus_Charter_2025.pdf",
    "constitutionVerified": true,
    "officers": [
      {
        "name": "Samuel Tadesse",
        "role": "Coordinator",
        "studentId": "UGR/4410/14",
        "isPrimary": true
      }
    ]
  },
  {
    "name": "Software & Cyber Club",
    "category": "Technology",
    "campus": "5 Kilo Campus",
    "memberCount": 210,
    "charteredYear": 2020,
    "status": "Active",
    "description": "Peer-led web engineering, competitive programming, and cybersecurity CTF workshops.",
    "telegramUrl": "https://t.me/aau_software_cyber",
    "email": "software.cyber@aau.edu.et",
    "iconName": "code",
    "meetingSchedule": "Thursdays, 5:00 PM · 5 Kilo Auditorium B",
    "constitutionFile": "Software_Cyber_Constitution.pdf",
    "constitutionVerified": true,
    "officers": [
      {
        "name": "Yohannes Tesfaye",
        "role": "President",
        "studentId": "UGR/3012/14",
        "isPrimary": true
      }
    ]
  },
  {
    "name": "AAU Law & Moot Court",
    "category": "Academic",
    "campus": "Sidist Kilo Campus",
    "memberCount": 95,
    "charteredYear": 2015,
    "status": "Active",
    "description": "Prepares law students for African Human Rights and Jessup international moot competitions.",
    "telegramUrl": "https://t.me/aau_moot_court",
    "email": "mootcourt@aau.edu.et",
    "iconName": "balance",
    "meetingSchedule": "Tuesdays, 4:00 PM · Law Faculty Room 104",
    "constitutionFile": "Law_Moot_Charter.pdf",
    "constitutionVerified": true,
    "officers": [
      {
        "name": "Kalkidan Solomon",
        "role": "President",
        "studentId": "UGR/2219/14",
        "isPrimary": true
      }
    ]
  },
  {
    "name": "Red Cross Youth AAU",
    "category": "Volunteer",
    "campus": "4 Kilo Campus",
    "memberCount": 164,
    "charteredYear": 2014,
    "status": "Active",
    "description": "First-aid certification, semester blood drives, and community health outreach.",
    "telegramUrl": "https://t.me/aau_redcross_youth",
    "email": "redcross.youth@aau.edu.et",
    "iconName": "volunteer_activism",
    "meetingSchedule": "Wednesdays, 3:30 PM · 4 Kilo Student Center",
    "constitutionFile": "Red_Cross_AAU_Charter.pdf",
    "constitutionVerified": true,
    "officers": [
      {
        "name": "Rahel Getachew",
        "role": "President",
        "studentId": "UGR/2840/14",
        "isPrimary": true
      }
    ]
  },
  {
    "name": "Ethio-Jazz Collective",
    "category": "Arts & Culture",
    "campus": "Yared Campus",
    "memberCount": 58,
    "charteredYear": 2021,
    "status": "Active",
    "description": "Ensemble rehearsals, traditional instrument jams, and cultural night performances.",
    "telegramUrl": "https://t.me/aau_ethiojazz",
    "email": "ethiojazz@aau.edu.et",
    "iconName": "music_note",
    "meetingSchedule": "Fridays, 5:30 PM · Yared Practice Hall",
    "constitutionFile": "Ethio_Jazz_Charter.pdf",
    "constitutionVerified": true,
    "officers": [
      {
        "name": "Mekonnen Abebe",
        "role": "Director",
        "studentId": "UGR/5109/15",
        "isPrimary": true
      }
    ]
  },
  {
    "name": "FBE Economics Society",
    "category": "Academic",
    "campus": "FBE Campus",
    "memberCount": 128,
    "charteredYear": 2017,
    "status": "Active",
    "description": "Policy roundtables, data analytics seminars, and campus entrepreneurship challenges.",
    "telegramUrl": "https://t.me/aau_fbe_economics",
    "email": "economics.soc@aau.edu.et",
    "iconName": "trending_up",
    "meetingSchedule": "Mondays, 4:00 PM · Eshetu Chole Hall",
    "constitutionFile": "FBE_Economics_Charter.pdf",
    "constitutionVerified": true,
    "officers": [
      {
        "name": "Natnael Bekele",
        "role": "President",
        "studentId": "UGR/3401/14",
        "isPrimary": true
      }
    ]
  },
  {
    "name": "AAU Athletics & Running",
    "category": "Sports",
    "campus": "Sidist Kilo Campus",
    "memberCount": 140,
    "charteredYear": 2013,
    "status": "Active",
    "description": "Morning track training, inter-faculty tournaments, and Great Ethiopian Run prep.",
    "telegramUrl": "https://t.me/aau_athletics",
    "email": "athletics@aau.edu.et",
    "iconName": "sports_soccer",
    "meetingSchedule": "Tuesdays & Thursdays, 6:30 AM · Sidist Kilo Stadium",
    "constitutionFile": "Athletics_Charter.pdf",
    "constitutionVerified": true,
    "officers": [
      {
        "name": "Tadesse Worku",
        "role": "Captain",
        "studentId": "UGR/1877/14",
        "isPrimary": true
      }
    ]
  }
];

const PENDING_CHARTERS = [
  { clubName: 'AAU Biomedical Innovation Society', campus: 'Tikur Anbessa Campus', category: 'Technology' as CategoryDb, foundingMembers: 34, description: 'Biomedical device prototyping and health-tech innovation for medical and engineering students.' },
  { clubName: 'Ethio-Jazz & Performing Arts Collective', campus: 'Yared School of Music', category: 'ArtsCulture' as CategoryDb, foundingMembers: 22, description: 'Live performance, composition workshops and campus concerts.' },
];

export async function seedClubs(prisma: PrismaClient, rounds: number): Promise<void> {
  const admin = await prisma.user.findUniqueOrThrow({ where: { email: 'tigist.tadesse@aau.edu.et' } });
  const student = await prisma.user.findUniqueOrThrow({ where: { email: 'abebe.bikila@aau.edu.et' } });

  // 1) Officer accounts (demo password; skipped when the user already exists).
  const passwordHash = await bcrypt.hash('Officer@12345', rounds);
  const officerSeen = new Map<string, SeedOfficer>();
  for (const c of CLUBS) for (const o of c.officers) officerSeen.set(o.studentId, o);

  const userIdByStudentId = new Map<string, string>();
  for (const o of officerSeen.values()) {
    // Abebe Bikila is the demo STUDENT account: he stays a student (he is only a member of Debate).
    if (o.studentId === student.identifier) continue;
    const existing = await prisma.user.findUnique({ where: { identifier: o.studentId } });
    if (existing) {
      userIdByStudentId.set(o.studentId, existing.id);
      continue;
    }
    const slug = o.name.toLowerCase().replace(/[^a-z]+/g, '.').replace(/^\.|\.$/g, '');
    const created = await prisma.user.create({
      data: {
        email: `${slug}@aau.edu.et`,
        passwordHash,
        name: o.name,
        identifier: o.studentId,
        department: 'Student Union',
        role: 'officer',
      },
    });
    userIdByStudentId.set(o.studentId, created.id);
    console.log(`officer user created: ${created.email}`);
  }

  // 2) Clubs + officers.
  for (const c of CLUBS) {
    const club =
      (await prisma.club.findFirst({ where: { name: c.name } })) ??
      (await prisma.club.create({
        data: {
          name: c.name,
          category: CATEGORY[c.category],
          campus: c.campus,
          memberCount: c.memberCount,
          charteredYear: c.charteredYear,
          status: c.status === 'Pending Renewal' ? 'PendingRenewal' : c.status,
          description: c.description,
          telegramUrl: c.telegramUrl,
          email: c.email,
          iconName: c.iconName,
          meetingSchedule: c.meetingSchedule,
          constitutionFile: c.constitutionFile,
          constitutionVerified: c.constitutionVerified,
        },
      }));

    for (const o of c.officers) {
      const userId = userIdByStudentId.get(o.studentId);
      if (!userId) continue; // the demo student is intentionally not an officer
      const has = await prisma.clubOfficer.findUnique({ where: { clubId_userId: { clubId: club.id, userId } } });
      if (has) continue;
      await prisma.clubOfficer.create({
        data: { clubId: club.id, userId, role: o.role, isPrimary: !!o.isPrimary },
      });
    }
    console.log(`club ready: ${club.name}`);
  }

  // 3) A Pending Renewal request for Green Campus Initiative (matches its status) in the active year.
  const year = await prisma.academicYear.findFirst({ where: { isActive: true } });
  const green = await prisma.club.findFirst({ where: { name: 'Green Campus Initiative' } });
  const greenOfficer = green ? await prisma.clubOfficer.findFirst({ where: { clubId: green.id, isPrimary: true } }) : null;
  if (year && green && greenOfficer) {
    const exists = await prisma.clubRenewal.findFirst({ where: { clubId: green.id, academicYearId: year.id } });
    if (!exists) {
      await prisma.clubRenewal.create({
        data: {
          clubId: green.id,
          academicYearId: year.id,
          note: 'Annual Constitution & Officer Roster Verified',
          requestedById: greenOfficer.userId,
        },
      });
      console.log('renewal request created: Green Campus Initiative');
    }
  }

  // 4) Pending charter requests (submitted by the demo student).
  for (const ch of PENDING_CHARTERS) {
    const exists = await prisma.clubCharter.findFirst({ where: { clubName: ch.clubName } });
    if (exists) continue;
    await prisma.clubCharter.create({ data: { ...ch, requestedById: student.id } });
    console.log(`charter request created: ${ch.clubName}`);
  }

  // 5) Reports for the Robotics club (one pending, one reviewed).
  const robotics = await prisma.club.findFirst({ where: { name: 'AAU Robotics & AI Club' } });
  const dawit = await prisma.user.findUnique({ where: { email: 'dawit.mekonnen@aau.edu.et' } });
  if (robotics && dawit) {
    const reports = [
      { fileName: 'Q4_2026_Robotics_Activity_Report.pdf', reportType: 'Quarterly Club Activity Report', periodOrEvent: 'Q1 2026 (Oct – Dec)', summary: 'Summary of 4 embedded systems workshops, 142 verified active members, hardware lab usage metrics, and upcoming symposium milestones.', reviewed: false },
      { fileName: 'AI_Workshop_Nov2026_Report.docx', reportType: 'Event Activity Report', periodOrEvent: 'Intro to Computer Vision Workshop', summary: 'Workshop syllabus, 68 QR-verified student check-ins, and lab equipment return checklist.', reviewed: true },
    ];
    for (const r of reports) {
      const exists = await prisma.clubReport.findFirst({ where: { clubId: robotics.id, fileName: r.fileName } });
      if (exists) continue;
      const { reviewed, ...data } = r;
      await prisma.clubReport.create({
        data: {
          ...data,
          clubId: robotics.id,
          submittedById: dawit.id,
          ...(reviewed
            ? { status: 'ReviewedByAdmin' as const, reviewedById: admin.id, reviewedAt: new Date(), reviewNote: 'Accepted.' }
            : {}),
        },
      });
      console.log(`report created: ${r.fileName}`);
    }
  }
}
