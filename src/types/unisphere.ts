export type UserRole = 'student' | 'officer' | 'admin';

export type StudentPage =
  | 'student-dashboard'
  | 'club-directory'
  | 'my-clubs'
  | 'events-calendar'
  | 'event-checkin-qr'
  | 'student-profile';

export type OfficerPage =
  | 'officer-dashboard'
  | 'club-profile'
  | 'membership'
  | 'event-management'
  | 'attendance-qr'
  | 'announcements-reports';

export type AdminPage =
  | 'admin-dashboard'
  | 'user-management'
  | 'club-management'
  | 'event-facility-approvals'
  | 'reports-analytics'
  | 'database-sync'
  | 'university-requests';

export type ActivePage = StudentPage | OfficerPage | AdminPage;

export type ClubCategory =
  | 'Technology'
  | 'Academic'
  | 'Volunteer'
  | 'Arts & Culture'
  | 'Sports';

export interface ExecutiveOfficer {
  id: string;
  name: string;
  role: string;
  studentId: string;
  isPrimary?: boolean;
}

export interface Club {
  id: string;
  name: string;
  category: ClubCategory;
  campus: string;
  memberCount: number;
  charteredYear: number;
  status: 'Active' | 'Pending Renewal' | 'Suspended';
  description: string;
  telegramUrl: string;
  email: string;
  iconName: 'smart_toy' | 'gavel' | 'eco' | 'code' | 'balance' | 'volunteer_activism' | 'music_note' | 'trending_up' | 'sports_soccer';
  meetingSchedule: string;
  constitutionFile: string;
  constitutionVerified: boolean;
  officers: ExecutiveOfficer[];
  membershipStatus?: 'Active Member' | 'Committee Lead' | 'Pending Renewal' | 'Requested' | null;
}

export interface ClubMember {
  id: string;
  clubId: string;
  name: string;
  studentId: string;
  department: string;
  year: string;
  joinDate: string;
  status: 'Active' | 'Officer' | 'Inactive';
}

export interface JoinRequest {
  id: string;
  clubId: string;
  studentName: string;
  studentId: string;
  department: string;
  year: string;
  requestedOn: string;
  status: 'Pending' | 'Approved' | 'Rejected';
}

export interface CampusEvent {
  id: string;
  clubId: string;
  clubName: string;
  title: string;
  category: string;
  dateTimeLabel: string;
  isoDateTime?: string;
  venue: string;
  description: string;
  registeredCount: number;
  maxCapacity: number;
  status: 'Published' | 'Pending Approval' | 'Rejected' | 'Cancelled';
  rsvpStatus: 'Registered' | 'Waitlisted' | 'None';
  checkInCode: string;
  calendarDay?: number;
}

export interface FacilityRequest {
  id: string;
  clubId: string;
  clubName: string;
  eventTitle: string;
  venue: string;
  equipment: string;
  eventDate: string;
  status: 'Approved' | 'Pending Admin' | 'Rejected' | 'Completed';
}

export interface AttendanceRecord {
  id: string;
  eventId: string;
  eventTitle: string;
  clubName: string;
  studentName: string;
  studentId: string;
  checkInTime: string;
  method: 'QR Scan' | 'Manual Entry';
  status: 'Checked In' | 'Not Checked In';
}

export interface Announcement {
  id: string;
  source: string;
  clubId?: string;
  isUniversityWide: boolean;
  relatedEvent?: string;
  title: string;
  message: string;
  dateLabel: string;
}

export interface ClubReport {
  id: string;
  clubId: string;
  clubName: string;
  fileName: string;
  reportType: string;
  periodOrEvent: string;
  submittedOn: string;
  status: 'Pending Admin Review' | 'Reviewed by Admin';
  summary: string;
}

export interface PendingCharter {
  id: string;
  clubName: string;
  campus: string;
  category: ClubCategory;
  foundingMembers: number;
  submittedOn: string;
  status: 'Pending' | 'Approved' | 'Rejected';
}

export interface ClubRenewal {
  id: string;
  clubName: string;
  academicYear: string;
  note: string;
  status: 'Pending' | 'Approved' | 'Rejected';
}

export interface UniversityRequest {
  id: string;
  requestType: string;
  clubName: string;
  details: string;
  dateLabel: string;
  status: 'Pending' | 'Approved' | 'Rejected';
}

export interface SyncWarning {
  id: string;
  studentId: string;
  studentName: string;
  issue: string;
  actionLabel: 'Deactivate' | 'Update Record';
  resolved: boolean;
}

export interface ActivityLogEntry {
  id: string;
  timestamp: string;
  actor: string;
  action: string;
  scope: 'officer' | 'system';
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  timeAgo: string;
  unread: boolean;
  role: UserRole;
}

export interface ManagedUser {
  id: string;
  name: string;
  identifier: string;
  email: string;
  department: string;
  role: UserRole;
  assignedClub?: string;
  status: 'Active' | 'Inactive';
}

export interface StudentBadge {
  id: string;
  title: string;
  issuer: string;
  dateLabel: string;
  tone: 'gold' | 'blue' | 'green';
  icon: 'workspace_premium' | 'gavel' | 'verified';
}
