import type { Club, ClubCategory, ClubStatus, Prisma, ReportStatus } from '@prisma/client';

// The API speaks the same human-readable labels as the frontend (src/types/unisphere.ts).
// Prisma enum identifiers cannot contain spaces/ampersands, so we translate at the edge.

export const CATEGORY_LABELS = ['Technology', 'Academic', 'Volunteer', 'Arts & Culture', 'Sports'] as const;
export type CategoryLabel = (typeof CATEGORY_LABELS)[number];

export const CLUB_STATUS_LABELS = ['Active', 'Pending Renewal', 'Suspended'] as const;
export type ClubStatusLabel = (typeof CLUB_STATUS_LABELS)[number];

export const REPORT_STATUS_LABELS = ['Pending Admin Review', 'Reviewed by Admin'] as const;
export type ReportStatusLabel = (typeof REPORT_STATUS_LABELS)[number];

const CATEGORY_TO_DB: Record<CategoryLabel, ClubCategory> = {
  Technology: 'Technology',
  Academic: 'Academic',
  Volunteer: 'Volunteer',
  'Arts & Culture': 'ArtsCulture',
  Sports: 'Sports',
};
const CATEGORY_TO_LABEL: Record<ClubCategory, CategoryLabel> = {
  Technology: 'Technology',
  Academic: 'Academic',
  Volunteer: 'Volunteer',
  ArtsCulture: 'Arts & Culture',
  Sports: 'Sports',
};

const CLUB_STATUS_TO_DB: Record<ClubStatusLabel, ClubStatus> = {
  Active: 'Active',
  'Pending Renewal': 'PendingRenewal',
  Suspended: 'Suspended',
};
const CLUB_STATUS_TO_LABEL: Record<ClubStatus, ClubStatusLabel> = {
  Active: 'Active',
  PendingRenewal: 'Pending Renewal',
  Suspended: 'Suspended',
};

const REPORT_STATUS_TO_DB: Record<ReportStatusLabel, ReportStatus> = {
  'Pending Admin Review': 'PendingAdminReview',
  'Reviewed by Admin': 'ReviewedByAdmin',
};
const REPORT_STATUS_TO_LABEL: Record<ReportStatus, ReportStatusLabel> = {
  PendingAdminReview: 'Pending Admin Review',
  ReviewedByAdmin: 'Reviewed by Admin',
  PendingReview: 'Pending Admin Review',
  Reviewed: 'Reviewed by Admin',
};

export const categoryToDb = (l: CategoryLabel): ClubCategory => CATEGORY_TO_DB[l];
export const categoryToLabel = (c: ClubCategory): CategoryLabel => CATEGORY_TO_LABEL[c];
export const clubStatusToDb = (l: ClubStatusLabel): ClubStatus => CLUB_STATUS_TO_DB[l];
export const clubStatusToLabel = (s: ClubStatus): ClubStatusLabel => CLUB_STATUS_TO_LABEL[s];
export const reportStatusToDb = (l: ReportStatusLabel): ReportStatus => REPORT_STATUS_TO_DB[l];
export const reportStatusToLabel = (s: ReportStatus): ReportStatusLabel => REPORT_STATUS_TO_LABEL[s];

// ---- Serializers ----

export const officerInclude = {
  user: { select: { id: true, name: true, identifier: true, email: true } },
} satisfies Prisma.ClubOfficerInclude;

export type OfficerWithUser = Prisma.ClubOfficerGetPayload<{ include: typeof officerInclude }>;

export function serializeOfficer(o: OfficerWithUser) {
  return {
    id: o.id,
    userId: o.userId,
    name: o.user.name,
    studentId: o.user.identifier,
    email: o.user.email,
    role: o.role,
    isPrimary: o.isPrimary,
    createdAt: o.createdAt,
  };
}

/** `canSeePrivate`: admins and the club's own officers may see moderation fields. */
export function serializeClub(club: Club, opts: { officers?: OfficerWithUser[]; canSeePrivate?: boolean } = {}) {
  return {
    id: club.id,
    name: club.name,
    category: categoryToLabel(club.category),
    campus: club.campus,
    memberCount: club.memberCount,
    charteredYear: club.charteredYear,
    status: clubStatusToLabel(club.status),
    description: club.description,
    telegramUrl: club.telegramUrl,
    email: club.email,
    iconName: club.iconName,
    meetingSchedule: club.meetingSchedule,
    constitutionFile: club.constitutionFile,
    constitutionVerified: club.constitutionVerified,
    ...(opts.canSeePrivate
      ? { suspensionReason: club.suspensionReason, statusChangedAt: club.statusChangedAt }
      : {}),
    ...(opts.officers ? { officers: opts.officers.map(serializeOfficer) } : {}),
    createdAt: club.createdAt,
    updatedAt: club.updatedAt,
  };
}
