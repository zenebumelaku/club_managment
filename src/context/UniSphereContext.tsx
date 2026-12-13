import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  ActivePage,
  ActivityLogEntry,
  Announcement,
  AttendanceRecord,
  CampusEvent,
  Club,
  ClubMember,
  ClubRenewal,
  ClubReport,
  ExecutiveOfficer,
  FacilityRequest,
  JoinRequest,
  ManagedUser,
  NotificationItem,
  PendingCharter,
  SyncWarning,
  UniversityRequest,
  UserRole,
} from '../types/unisphere';
import {
  INITIAL_ACTIVITY_LOG,
  INITIAL_ANNOUNCEMENTS,
  INITIAL_ATTENDANCE,
  INITIAL_CLUBS,
  INITIAL_CLUB_MEMBERS,
  INITIAL_CLUB_RENEWALS,
  INITIAL_EVENTS,
  INITIAL_FACILITY_REQUESTS,
  INITIAL_JOIN_REQUESTS,
  INITIAL_MANAGED_USERS,
  INITIAL_NOTIFICATIONS,
  INITIAL_PENDING_CHARTERS,
  INITIAL_REPORTS,
  INITIAL_SYNC_WARNINGS,
  INITIAL_UNIVERSITY_REQUESTS,
  OFFICER_PROFILE,
  STUDENT_PROFILE,
  ADMIN_PROFILE,
} from '../data/seedData';

export interface ToastMessage {
  id: string;
  text: string;
  tone: 'success' | 'info' | 'warning' | 'error';
}

interface UniSphereState {
  isAuthenticated: boolean;
  role: UserRole;
  activePage: ActivePage;
  studentProfile: typeof STUDENT_PROFILE;
  clubs: Club[];
  clubMembers: ClubMember[];
  joinRequests: JoinRequest[];
  events: CampusEvent[];
  facilityRequests: FacilityRequest[];
  attendance: AttendanceRecord[];
  announcements: Announcement[];
  reports: ClubReport[];
  pendingCharters: PendingCharter[];
  clubRenewals: ClubRenewal[];
  universityRequests: UniversityRequest[];
  syncWarnings: SyncWarning[];
  activityLog: ActivityLogEntry[];
  notifications: NotificationItem[];
  managedUsers: ManagedUser[];
  academicYear: string;
  lastSyncedLabel: string;
}

const STORAGE_KEY = 'unisphere_aau_state_v1';

const DEFAULT_STATE: UniSphereState = {
  isAuthenticated: false,
  role: 'student',
  activePage: 'student-dashboard',
  studentProfile: STUDENT_PROFILE,
  clubs: INITIAL_CLUBS,
  clubMembers: INITIAL_CLUB_MEMBERS,
  joinRequests: INITIAL_JOIN_REQUESTS,
  events: INITIAL_EVENTS,
  facilityRequests: INITIAL_FACILITY_REQUESTS,
  attendance: INITIAL_ATTENDANCE,
  announcements: INITIAL_ANNOUNCEMENTS,
  reports: INITIAL_REPORTS,
  pendingCharters: INITIAL_PENDING_CHARTERS,
  clubRenewals: INITIAL_CLUB_RENEWALS,
  universityRequests: INITIAL_UNIVERSITY_REQUESTS,
  syncWarnings: INITIAL_SYNC_WARNINGS,
  activityLog: INITIAL_ACTIVITY_LOG,
  notifications: INITIAL_NOTIFICATIONS,
  managedUsers: INITIAL_MANAGED_USERS,
  academicYear: '2025/26 Academic Year (Semester II)',
  lastSyncedLabel: 'Today, 08:15 AM',
};

function getDefaultPageForRole(role: UserRole): ActivePage {
  switch (role) {
    case 'student':
      return 'student-dashboard';
    case 'officer':
      return 'officer-dashboard';
    case 'admin':
      return 'admin-dashboard';
  }
}

interface UniSphereContextValue extends UniSphereState {
  toasts: ToastMessage[];
  dismissToast: (id: string) => void;
  notify: (text: string, tone?: ToastMessage['tone']) => void;
  loginAs: (role: UserRole, identifier?: string) => void;
  logout: () => void;
  navigate: (page: ActivePage) => void;
  requestJoinClub: (clubId: string) => void;
  decideJoinRequest: (requestId: string, approve: boolean) => void;
  toggleMemberStatus: (memberId: string) => void;
  removeMember: (memberId: string) => void;
  rsvpEvent: (eventId: string) => void;
  checkInByCode: (codeOrEventId: string) => { ok: boolean; eventTitle?: string; reason?: string };
  manualCheckIn: (eventId: string, studentQuery: string) => void;
  submitEventProposal: (input: {
    title: string;
    category: string;
    description: string;
    dateTime: string;
    expectedAttendance: number;
    maxCapacity: number;
    venue: string;
    equipment: string;
  }) => void;
  cancelOfficerEvent: (eventId: string) => void;
  submitFacilityOnlyRequest: (venue: string, equipment: string, eventDate: string) => void;
  updateClubProfile: (clubId: string, patch: Partial<Club>) => void;
  addExecutiveOfficer: (clubId: string, officer: Omit<ExecutiveOfficer, 'id'>) => void;
  removeExecutiveOfficer: (clubId: string, officerId: string) => void;
  publishAnnouncement: (input: { title: string; relatedEvent: string; message: string }) => void;
  submitClubReport: (input: { reportType: string; periodOrEvent: string; fileName: string }) => void;
  markReportReviewed: (reportId: string) => void;
  decideCharter: (charterId: string, approve: boolean) => void;
  decideEventApproval: (eventId: string, approve: boolean) => void;
  decideFacilityApproval: (requestId: string, approve: boolean) => void;
  decideRenewal: (renewalId: string, approve: boolean) => void;
  decideUniversityRequest: (requestId: string, approve: boolean) => void;
  resolveSyncWarning: (warningId: string) => void;
  runRegistrarSync: () => void;
  setAcademicYear: (year: string) => void;
  updateUserRole: (userId: string, role: UserRole) => void;
  toggleUserActive: (userId: string) => void;
  toggleClubStatus: (clubId: string) => void;
  markAllNotificationsRead: () => void;
  updateStudentProfile: (patch: Partial<typeof STUDENT_PROFILE>) => void;
  resetDemoData: () => void;
}

const UniSphereContext = createContext<UniSphereContextValue | null>(null);

export const UniSphereProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<UniSphereState>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        return { ...DEFAULT_STATE, ...JSON.parse(saved) };
      }
    } catch {
      // Ignore invalid localStorage
    }
    return DEFAULT_STATE;
  });

  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors
    }
  }, [state]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback(
    (text: string, tone: ToastMessage['tone'] = 'info') => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev, { id, text, tone }]);
      setTimeout(() => {
        dismissToast(id);
      }, 3600);
    },
    [dismissToast]
  );

  const loginAs = useCallback(
    (role: UserRole) => {
      setState((prev) => ({
        ...prev,
        isAuthenticated: true,
        role,
        activePage: getDefaultPageForRole(role),
      }));
      const label =
        role === 'student'
          ? 'Signed in to Student Portal'
          : role === 'officer'
          ? `Signed in to ${OFFICER_PROFILE.assignedClubName} Officer Portal`
          : 'Signed in to University Admin Portal';
      notify(label, 'success');
    },
    [notify]
  );

  const logout = useCallback(() => {
    setState((prev) => ({
      ...prev,
      isAuthenticated: false,
    }));
  }, []);

  const navigate = useCallback((page: ActivePage) => {
    setState((prev) => ({ ...prev, activePage: page }));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const requestJoinClub = useCallback(
    (clubId: string) => {
      setState((prev) => {
        const club = prev.clubs.find((c) => c.id === clubId);
        if (!club || club.membershipStatus) return prev;
        const newReq: JoinRequest = {
          id: `req-${Date.now()}`,
          clubId,
          studentName: prev.studentProfile.name,
          studentId: prev.studentProfile.studentId,
          department: prev.studentProfile.department,
          year: 'Year 3',
          requestedOn: 'Dec 13, 2026',
          status: 'Pending',
        };
        return {
          ...prev,
          clubs: prev.clubs.map((c) => (c.id === clubId ? { ...c, membershipStatus: 'Requested' } : c)),
          joinRequests: [newReq, ...prev.joinRequests],
        };
      });
      notify('Membership request sent to club officers.', 'success');
    },
    [notify]
  );

  const decideJoinRequest = useCallback(
    (requestId: string, approve: boolean) => {
      setState((prev) => {
        const req = prev.joinRequests.find((r) => r.id === requestId);
        if (!req || req.status !== 'Pending') return prev;
        const updatedRequests = prev.joinRequests.map((r) =>
          r.id === requestId ? { ...r, status: approve ? ('Approved' as const) : ('Rejected' as const) } : r
        );
        const newMembers = approve
          ? [
              {
                id: `mem-${Date.now()}`,
                clubId: req.clubId,
                name: req.studentName,
                studentId: req.studentId,
                department: req.department,
                year: req.year,
                joinDate: 'Dec 13, 2026',
                status: 'Active' as const,
              },
              ...prev.clubMembers,
            ]
          : prev.clubMembers;
        const updatedClubs = approve
          ? prev.clubs.map((c) =>
              c.id === req.clubId
                ? {
                    ...c,
                    memberCount: c.memberCount + 1,
                    membershipStatus:
                      req.studentId === prev.studentProfile.studentId ? 'Active Member' : c.membershipStatus,
                  }
                : c
            )
          : prev.clubs;
        const logEntry: ActivityLogEntry = {
          id: `act-${Date.now()}`,
          timestamp: 'Just now',
          actor: OFFICER_PROFILE.name,
          action: `${approve ? 'Approved' : 'Rejected'} membership request for ${req.studentName} (${req.studentId}).`,
          scope: 'officer',
        };
        return {
          ...prev,
          joinRequests: updatedRequests,
          clubMembers: newMembers,
          clubs: updatedClubs,
          activityLog: [logEntry, ...prev.activityLog],
        };
      });
      notify(approve ? 'Member approved and added to roster.' : 'Membership request rejected.', approve ? 'success' : 'info');
    },
    [notify]
  );

  const toggleMemberStatus = useCallback(
    (memberId: string) => {
      setState((prev) => ({
        ...prev,
        clubMembers: prev.clubMembers.map((m) =>
          m.id === memberId ? { ...m, status: m.status === 'Inactive' ? 'Active' : 'Inactive' } : m
        ),
      }));
      notify('Member status updated.', 'info');
    },
    [notify]
  );

  const removeMember = useCallback(
    (memberId: string) => {
      setState((prev) => ({
        ...prev,
        clubMembers: prev.clubMembers.filter((m) => m.id !== memberId),
      }));
      notify('Inactive member removed from club roster.', 'info');
    },
    [notify]
  );

  const rsvpEvent = useCallback(
    (eventId: string) => {
      let resultMsg = '';
      setState((prev) => {
        const evt = prev.events.find((e) => e.id === eventId);
        if (!evt || evt.rsvpStatus !== 'None') return prev;
        const isFull = evt.registeredCount >= evt.maxCapacity;
        const nextStatus = isFull ? 'Waitlisted' : 'Registered';
        resultMsg = isFull
          ? `Added to waiting list for ${evt.title}.`
          : `RSVP confirmed for ${evt.title}. QR check-in ready.`;
        const notif: NotificationItem = {
          id: `notif-${Date.now()}`,
          title: isFull ? 'Waiting List Joined' : 'RSVP Confirmed',
          message: isFull
            ? `You are on the waiting list for ${evt.title}.`
            : `Your seat for ${evt.title} is confirmed. QR pass ready.`,
          timeAgo: 'Just now',
          unread: true,
          role: 'student',
        };
        return {
          ...prev,
          events: prev.events.map((e) =>
            e.id === eventId
              ? {
                  ...e,
                  rsvpStatus: nextStatus,
                  registeredCount: isFull ? e.registeredCount : e.registeredCount + 1,
                }
              : e
          ),
          notifications: [notif, ...prev.notifications],
        };
      });
      if (resultMsg) notify(resultMsg, 'success');
    },
    [notify]
  );

  const checkInByCode = useCallback(
    (codeOrEventId: string) => {
      const normalized = codeOrEventId.trim().toUpperCase();
      const matched = state.events.find(
        (e) => e.checkInCode.toUpperCase() === normalized || e.id.toUpperCase() === normalized
      );
      if (!matched) {
        notify('Invalid check-in code. Try AAU-TECH-2026 or AAU-MUN-2026.', 'error');
        return { ok: false, reason: 'Invalid code' };
      }
      const already = state.attendance.find(
        (a) =>
          a.eventId === matched.id &&
          a.studentId === state.studentProfile.studentId &&
          a.status === 'Checked In'
      );
      if (already) {
        notify(`You are already checked in to ${matched.title}.`, 'info');
        return { ok: true, eventTitle: matched.title };
      }
      const record: AttendanceRecord = {
        id: `att-${Date.now()}`,
        eventId: matched.id,
        eventTitle: matched.title,
        clubName: matched.clubName,
        studentName: state.studentProfile.name,
        studentId: state.studentProfile.studentId,
        checkInTime: 'Dec 13, 2026 · Just now',
        method: 'QR Scan',
        status: 'Checked In',
      };
      setState((prev) => ({
        ...prev,
        attendance: [record, ...prev.attendance],
        events: prev.events.map((e) => (e.id === matched.id ? { ...e, rsvpStatus: 'Registered' } : e)),
      }));
      notify(`Attendance recorded for ${matched.title}!`, 'success');
      return { ok: true, eventTitle: matched.title };
    },
    [state.events, state.attendance, state.studentProfile, notify]
  );

  const manualCheckIn = useCallback(
    (eventId: string, studentQuery: string) => {
      const q = studentQuery.trim();
      if (!q) {
        notify('Enter a Student ID or name first.', 'warning');
        return;
      }
      const evt = state.events.find((e) => e.id === eventId);
      if (!evt) return;

      const existing = state.attendance.find(
        (a) =>
          a.eventId === eventId &&
          (a.studentId.toLowerCase() === q.toLowerCase() || a.studentName.toLowerCase() === q.toLowerCase())
      );

      if (existing && existing.status === 'Checked In') {
        notify(`Duplicate prevented: ${existing.studentName} (${existing.studentId}) is already checked in.`, 'warning');
        return;
      }

      if (existing) {
        setState((prev) => ({
          ...prev,
          attendance: prev.attendance.map((a) =>
            a.id === existing.id
              ? { ...a, status: 'Checked In', checkInTime: 'Just now (Manual)', method: 'Manual Entry' }
              : a
          ),
        }));
        notify(`Recorded attendance for ${existing.studentName}.`, 'success');
        return;
      }

      const matchedUser = state.managedUsers.find(
        (u) => u.identifier.toLowerCase() === q.toLowerCase() || u.name.toLowerCase().includes(q.toLowerCase())
      );

      const newRec: AttendanceRecord = {
        id: `att-${Date.now()}`,
        eventId,
        eventTitle: evt.title,
        clubName: evt.clubName,
        studentName: matchedUser ? matchedUser.name : q.startsWith('UGR/') ? `Student (${q})` : q,
        studentId: matchedUser ? matchedUser.identifier : q.startsWith('UGR/') ? q.toUpperCase() : 'UGR/5201/16',
        checkInTime: 'Just now (Manual)',
        method: 'Manual Entry',
        status: 'Checked In',
      };
      setState((prev) => ({
        ...prev,
        attendance: [newRec, ...prev.attendance],
      }));
      notify(`Attendance recorded for ${newRec.studentName}.`, 'success');
    },
    [state.events, state.attendance, state.managedUsers, notify]
  );

  const submitEventProposal = useCallback(
    (input: {
      title: string;
      category: string;
      description: string;
      dateTime: string;
      expectedAttendance: number;
      maxCapacity: number;
      venue: string;
      equipment: string;
    }) => {
      const formattedDate = input.dateTime
        ? new Date(input.dateTime).toLocaleString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
            hour: 'numeric',
            minute: '2-digit',
          })
        : 'Dec 26, 2026 · 2:00 PM';
      const newEvtId = `evt-${Date.now()}`;
      const codeSuffix = Math.floor(100 + Math.random() * 899);

      const newEvt: CampusEvent = {
        id: newEvtId,
        clubId: OFFICER_PROFILE.assignedClubId,
        clubName: OFFICER_PROFILE.assignedClubName,
        title: input.title,
        category: input.category,
        dateTimeLabel: formattedDate,
        venue: input.venue,
        description: input.description || 'Club event submitted for University Admin approval.',
        registeredCount: 0,
        maxCapacity: input.maxCapacity || 100,
        status: 'Pending Approval',
        rsvpStatus: 'None',
        checkInCode: `AAU-EVT-${codeSuffix}`,
      };

      const newFac: FacilityRequest = {
        id: `fac-${Date.now()}`,
        clubId: OFFICER_PROFILE.assignedClubId,
        clubName: OFFICER_PROFILE.assignedClubName,
        eventTitle: input.title,
        venue: input.venue,
        equipment: input.equipment || 'Standard Hall Setup',
        eventDate: formattedDate.split('·')[0].trim(),
        status: 'Pending Admin',
      };

      const log: ActivityLogEntry = {
        id: `act-${Date.now()}`,
        timestamp: 'Just now',
        actor: OFFICER_PROFILE.name,
        action: `Submitted event & facility request: ${input.title} (${input.venue}).`,
        scope: 'system',
      };

      setState((prev) => ({
        ...prev,
        events: [newEvt, ...prev.events],
        facilityRequests: [newFac, ...prev.facilityRequests],
        activityLog: [log, ...prev.activityLog],
      }));
      notify('Event & facility request submitted to University Admin.', 'success');
    },
    [notify]
  );

  const cancelOfficerEvent = useCallback(
    (eventId: string) => {
      setState((prev) => ({
        ...prev,
        events: prev.events.map((e) => (e.id === eventId ? { ...e, status: 'Cancelled' } : e)),
      }));
      notify('Event cancelled.', 'info');
    },
    [notify]
  );

  const submitFacilityOnlyRequest = useCallback(
    (venue: string, equipment: string, eventDate: string) => {
      const req: FacilityRequest = {
        id: `fac-${Date.now()}`,
        clubId: OFFICER_PROFILE.assignedClubId,
        clubName: OFFICER_PROFILE.assignedClubName,
        eventTitle: 'Club Workshop / Lab Booking',
        venue,
        equipment,
        eventDate,
        status: 'Pending Admin',
      };
      const log: ActivityLogEntry = {
        id: `act-${Date.now()}`,
        timestamp: 'Just now',
        actor: OFFICER_PROFILE.name,
        action: `${OFFICER_PROFILE.name} submitted facility request for ${venue}.`,
        scope: 'officer',
      };
      setState((prev) => ({
        ...prev,
        facilityRequests: [req, ...prev.facilityRequests],
        activityLog: [log, ...prev.activityLog],
      }));
      notify(`Facility request for ${venue} sent to Admin.`, 'success');
    },
    [notify]
  );

  const updateClubProfile = useCallback(
    (clubId: string, patch: Partial<Club>) => {
      setState((prev) => ({
        ...prev,
        clubs: prev.clubs.map((c) => (c.id === clubId ? { ...c, ...patch } : c)),
      }));
      notify('Club profile saved successfully.', 'success');
    },
    [notify]
  );

  const addExecutiveOfficer = useCallback(
    (clubId: string, officer: Omit<ExecutiveOfficer, 'id'>) => {
      setState((prev) => ({
        ...prev,
        clubs: prev.clubs.map((c) =>
          c.id === clubId ? { ...c, officers: [...c.officers, { ...officer, id: `off-${Date.now()}` }] } : c
        ),
      }));
      notify(`Added ${officer.name} to executive roster.`, 'success');
    },
    [notify]
  );

  const removeExecutiveOfficer = useCallback(
    (clubId: string, officerId: string) => {
      setState((prev) => ({
        ...prev,
        clubs: prev.clubs.map((c) =>
          c.id === clubId ? { ...c, officers: c.officers.filter((o) => o.id !== officerId) } : c
        ),
      }));
      notify('Officer removed from roster.', 'info');
    },
    [notify]
  );

  const publishAnnouncement = useCallback(
    (input: { title: string; relatedEvent: string; message: string }) => {
      const ann: Announcement = {
        id: `ann-${Date.now()}`,
        source: OFFICER_PROFILE.assignedClubName,
        clubId: OFFICER_PROFILE.assignedClubId,
        isUniversityWide: false,
        relatedEvent: input.relatedEvent,
        title: input.title,
        message: input.message,
        dateLabel: 'Dec 13, 2026',
      };
      setState((prev) => ({
        ...prev,
        announcements: [ann, ...prev.announcements],
      }));
      notify('Announcement published to all club members.', 'success');
    },
    [notify]
  );

  const submitClubReport = useCallback(
    (input: { reportType: string; periodOrEvent: string; fileName: string }) => {
      const rep: ClubReport = {
        id: `rep-${Date.now()}`,
        clubId: OFFICER_PROFILE.assignedClubId,
        clubName: OFFICER_PROFILE.assignedClubName,
        fileName: input.fileName,
        reportType: input.reportType,
        periodOrEvent: input.periodOrEvent,
        submittedOn: 'Dec 13, 2026',
        status: 'Pending Admin Review',
        summary: `Submitted ${input.reportType} covering ${input.periodOrEvent} by ${OFFICER_PROFILE.assignedClubName}.`,
      };
      setState((prev) => ({
        ...prev,
        reports: [rep, ...prev.reports],
      }));
      notify('Report submitted to University Admin for review.', 'success');
    },
    [notify]
  );

  const markReportReviewed = useCallback(
    (reportId: string) => {
      setState((prev) => ({
        ...prev,
        reports: prev.reports.map((r) => (r.id === reportId ? { ...r, status: 'Reviewed by Admin' } : r)),
      }));
      notify('Report marked as reviewed.', 'success');
    },
    [notify]
  );

  const decideCharter = useCallback(
    (charterId: string, approve: boolean) => {
      setState((prev) => {
        const ch = prev.pendingCharters.find((c) => c.id === charterId);
        if (!ch) return prev;
        const log: ActivityLogEntry = {
          id: `act-${Date.now()}`,
          timestamp: 'Just now',
          actor: ADMIN_PROFILE.name,
          action: `${approve ? 'Approved' : 'Rejected'} new club charter: ${ch.clubName}.`,
          scope: 'system',
        };
        return {
          ...prev,
          pendingCharters: prev.pendingCharters.map((c) =>
            c.id === charterId ? { ...c, status: approve ? 'Approved' : 'Rejected' } : c
          ),
          activityLog: [log, ...prev.activityLog],
        };
      });
      notify(approve ? 'Club charter approved.' : 'Club charter rejected.', approve ? 'success' : 'info');
    },
    [notify]
  );

  const decideEventApproval = useCallback(
    (eventId: string, approve: boolean) => {
      setState((prev) => {
        const evt = prev.events.find((e) => e.id === eventId);
        if (!evt) return prev;
        const log: ActivityLogEntry = {
          id: `act-${Date.now()}`,
          timestamp: 'Just now',
          actor: ADMIN_PROFILE.name,
          action: `${approve ? 'Approved & published' : 'Rejected'} event: ${evt.title}.`,
          scope: 'system',
        };
        return {
          ...prev,
          events: prev.events.map((e) =>
            e.id === eventId ? { ...e, status: approve ? 'Published' : 'Rejected' } : e
          ),
          activityLog: [log, ...prev.activityLog],
        };
      });
      notify(approve ? 'Event approved and published to calendar.' : 'Event proposal rejected.', approve ? 'success' : 'info');
    },
    [notify]
  );

  const decideFacilityApproval = useCallback(
    (requestId: string, approve: boolean) => {
      setState((prev) => {
        const fac = prev.facilityRequests.find((f) => f.id === requestId);
        if (!fac) return prev;
        const log: ActivityLogEntry = {
          id: `act-${Date.now()}`,
          timestamp: 'Just now',
          actor: ADMIN_PROFILE.name,
          action: `${approve ? 'Approved' : 'Rejected'} facility booking: ${fac.venue} for ${fac.clubName}.`,
          scope: 'system',
        };
        return {
          ...prev,
          facilityRequests: prev.facilityRequests.map((f) =>
            f.id === requestId ? { ...f, status: approve ? 'Approved' : 'Rejected' } : f
          ),
          activityLog: [log, ...prev.activityLog],
        };
      });
      notify(approve ? 'Facility request approved.' : 'Facility request rejected.', approve ? 'success' : 'info');
    },
    [notify]
  );

  const decideRenewal = useCallback(
    (renewalId: string, approve: boolean) => {
      setState((prev) => {
        const ren = prev.clubRenewals.find((r) => r.id === renewalId);
        if (!ren) return prev;
        const log: ActivityLogEntry = {
          id: `act-${Date.now()}`,
          timestamp: 'Just now',
          actor: ADMIN_PROFILE.name,
          action: `${approve ? 'Approved' : 'Rejected'} renewal: ${ren.clubName}.`,
          scope: 'system',
        };
        return {
          ...prev,
          clubRenewals: prev.clubRenewals.map((r) =>
            r.id === renewalId ? { ...r, status: approve ? 'Approved' : 'Rejected' } : r
          ),
          activityLog: [log, ...prev.activityLog],
        };
      });
      notify(approve ? 'Club renewal approved.' : 'Club renewal rejected.', approve ? 'success' : 'info');
    },
    [notify]
  );

  const decideUniversityRequest = useCallback(
    (requestId: string, approve: boolean) => {
      setState((prev) => {
        const ureq = prev.universityRequests.find((u) => u.id === requestId);
        if (!ureq) return prev;
        const log: ActivityLogEntry = {
          id: `act-${Date.now()}`,
          timestamp: 'Just now',
          actor: ADMIN_PROFILE.name,
          action: `${approve ? 'Approved' : 'Rejected'} ${ureq.requestType} for ${ureq.clubName}.`,
          scope: 'system',
        };
        return {
          ...prev,
          universityRequests: prev.universityRequests.map((u) =>
            u.id === requestId ? { ...u, status: approve ? 'Approved' : 'Rejected' } : u
          ),
          activityLog: [log, ...prev.activityLog],
        };
      });
      notify(approve ? 'University request approved.' : 'University request rejected.', approve ? 'success' : 'info');
    },
    [notify]
  );

  const resolveSyncWarning = useCallback(
    (warningId: string) => {
      setState((prev) => {
        const warn = prev.syncWarnings.find((w) => w.id === warningId);
        if (!warn) return prev;
        const log: ActivityLogEntry = {
          id: `act-${Date.now()}`,
          timestamp: 'Just now',
          actor: ADMIN_PROFILE.name,
          action: `Resolved registrar mismatch for ${warn.studentId} (${warn.actionLabel}).`,
          scope: 'system',
        };
        return {
          ...prev,
          syncWarnings: prev.syncWarnings.map((w) => (w.id === warningId ? { ...w, resolved: true } : w)),
          activityLog: [log, ...prev.activityLog],
        };
      });
      notify('Registrar mismatch resolved.', 'success');
    },
    [notify]
  );

  const runRegistrarSync = useCallback(() => {
    const nowLabel = new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
    setState((prev) => ({
      ...prev,
      lastSyncedLabel: `Today, ${nowLabel}`,
      activityLog: [
        {
          id: `act-${Date.now()}`,
          timestamp: `Today, ${nowLabel}`,
          actor: 'AAU Registrar Sync',
          action: 'Completed manual enrollment sync (18,420 student records verified).',
          scope: 'system',
        },
        ...prev.activityLog,
      ],
    }));
    notify('AAU Registrar sync completed (18,420 records verified).', 'success');
  }, [notify]);

  const setAcademicYear = useCallback(
    (year: string) => {
      setState((prev) => ({ ...prev, academicYear: year }));
      notify(`Active academic year set to ${year}.`, 'info');
    },
    [notify]
  );

  const updateUserRole = useCallback(
    (userId: string, role: UserRole) => {
      setState((prev) => ({
        ...prev,
        managedUsers: prev.managedUsers.map((u) => (u.id === userId ? { ...u, role } : u)),
      }));
      notify('User portal role updated.', 'success');
    },
    [notify]
  );

  const toggleUserActive = useCallback(
    (userId: string) => {
      setState((prev) => ({
        ...prev,
        managedUsers: prev.managedUsers.map((u) =>
          u.id === userId ? { ...u, status: u.status === 'Active' ? 'Inactive' : 'Active' } : u
        ),
      }));
      notify('User account status updated.', 'info');
    },
    [notify]
  );

  const toggleClubStatus = useCallback(
    (clubId: string) => {
      setState((prev) => ({
        ...prev,
        clubs: prev.clubs.map((c) =>
          c.id === clubId ? { ...c, status: c.status === 'Active' ? 'Suspended' : 'Active' } : c
        ),
      }));
      notify('Club status updated.', 'info');
    },
    [notify]
  );

  const markAllNotificationsRead = useCallback(() => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.role === prev.role ? { ...n, unread: false } : n)),
    }));
    notify('All notifications marked as read.', 'info');
  }, [notify]);

  const updateStudentProfile = useCallback(
    (patch: Partial<typeof STUDENT_PROFILE>) => {
      setState((prev) => ({
        ...prev,
        studentProfile: { ...prev.studentProfile, ...patch },
      }));
      notify('Student profile updated.', 'success');
    },
    [notify]
  );

  const resetDemoData = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setState(DEFAULT_STATE);
    notify('Demo state reset.', 'info');
  }, [notify]);

  return (
    <UniSphereContext.Provider
      value={{
        ...state,
        toasts,
        dismissToast,
        notify,
        loginAs,
        logout,
        navigate,
        requestJoinClub,
        decideJoinRequest,
        toggleMemberStatus,
        removeMember,
        rsvpEvent,
        checkInByCode,
        manualCheckIn,
        submitEventProposal,
        cancelOfficerEvent,
        submitFacilityOnlyRequest,
        updateClubProfile,
        addExecutiveOfficer,
        removeExecutiveOfficer,
        publishAnnouncement,
        submitClubReport,
        markReportReviewed,
        decideCharter,
        decideEventApproval,
        decideFacilityApproval,
        decideRenewal,
        decideUniversityRequest,
        resolveSyncWarning,
        runRegistrarSync,
        setAcademicYear,
        updateUserRole,
        toggleUserActive,
        toggleClubStatus,
        markAllNotificationsRead,
        updateStudentProfile,
        resetDemoData,
      }}
    >
      {children}
    </UniSphereContext.Provider>
  );
};

export function useUniSphere() {
  const ctx = useContext(UniSphereContext);
  if (!ctx) throw new Error('useUniSphere must be used within UniSphereProvider');
  return ctx;
}
