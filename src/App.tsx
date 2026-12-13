/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { UniSphereProvider, useUniSphere } from './context/UniSphereContext';
import { LoginPage } from './components/LoginPage';
import { PortalShell } from './components/PortalShell';
import { StudentDashboard } from './components/student/StudentDashboard';
import { ClubDirectory } from './components/student/ClubDirectory';
import { MyClubs } from './components/student/MyClubs';
import { EventsCalendar } from './components/student/EventsCalendar';
import { EventCheckinQR } from './components/student/EventCheckinQR';
import { StudentProfile } from './components/student/StudentProfile';
import { OfficerDashboard } from './components/officer/OfficerDashboard';
import { ClubProfileEditor } from './components/officer/ClubProfileEditor';
import { MembershipManagement } from './components/officer/MembershipManagement';
import { EventManagementOfficer } from './components/officer/EventManagementOfficer';
import { AttendanceQROfficer } from './components/officer/AttendanceQROfficer';
import { AnnouncementsReportsOfficer } from './components/officer/AnnouncementsReportsOfficer';
import { AdminDashboard } from './components/admin/AdminDashboard';
import { ReportsAnalyticsAdmin } from './components/admin/ReportsAnalyticsAdmin';
import { DatabaseSyncSettings } from './components/admin/DatabaseSyncSettings';
import { UniversityRequestsHub } from './components/admin/UniversityRequestsHub';
import {
  UserRoleManagement,
  ClubManagementAdmin,
  EventFacilityApprovalsAdmin,
} from './components/admin/AdminSubViews';

const ActiveWorkspace: React.FC = () => {
  const { isAuthenticated, activePage } = useUniSphere();

  if (!isAuthenticated) {
    return <LoginPage />;
  }

  const renderPage = () => {
    switch (activePage) {
      case 'student-dashboard':
        return <StudentDashboard />;
      case 'club-directory':
        return <ClubDirectory />;
      case 'my-clubs':
        return <MyClubs />;
      case 'events-calendar':
        return <EventsCalendar />;
      case 'event-checkin-qr':
        return <EventCheckinQR />;
      case 'student-profile':
        return <StudentProfile />;
      case 'officer-dashboard':
        return <OfficerDashboard />;
      case 'club-profile':
        return <ClubProfileEditor />;
      case 'membership':
        return <MembershipManagement />;
      case 'event-management':
        return <EventManagementOfficer />;
      case 'attendance-qr':
        return <AttendanceQROfficer />;
      case 'announcements-reports':
        return <AnnouncementsReportsOfficer />;
      case 'admin-dashboard':
        return <AdminDashboard />;
      case 'user-management':
        return <UserRoleManagement />;
      case 'club-management':
        return <ClubManagementAdmin />;
      case 'event-facility-approvals':
        return <EventFacilityApprovalsAdmin />;
      case 'reports-analytics':
        return <ReportsAnalyticsAdmin />;
      case 'database-sync':
        return <DatabaseSyncSettings />;
      case 'university-requests':
        return <UniversityRequestsHub />;
      default:
        return <StudentDashboard />;
    }
  };

  return <PortalShell>{renderPage()}</PortalShell>;
};

export default function App() {
  return (
    <UniSphereProvider>
      <ActiveWorkspace />
    </UniSphereProvider>
  );
}
