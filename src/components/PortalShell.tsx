import React, { useState } from 'react';
import {
  LayoutDashboard,
  Compass,
  Users,
  Calendar,
  QrCode,
  User,
  LogOut,
  Menu,
  X,
  Bell,
  Edit3,
  UserPlus,
  CalendarCheck,
  Megaphone,
  UserCog,
  CheckSquare,
  BarChart3,
  RefreshCw,
  Inbox,
  CheckCircle2,
  AlertTriangle,
  Info,
} from 'lucide-react';
import { useUniSphere } from '../context/UniSphereContext';
import { ADMIN_PROFILE, OFFICER_PROFILE } from '../data/seedData';
import { ActivePage, UserRole } from '../types/unisphere';
import { BrandLogo } from './ClubIcon';

interface NavItem {
  id: ActivePage;
  label: string;
  icon: React.ReactNode;
  badgeCount?: number;
}

const PAGE_TITLES: Record<ActivePage, string> = {
  'student-dashboard': 'Student Dashboard',
  'club-directory': 'Club Directory',
  'my-clubs': 'My Clubs',
  'events-calendar': 'Events Calendar',
  'event-checkin-qr': 'Event Check-in QR',
  'student-profile': 'Student Profile',
  'officer-dashboard': 'Officer Dashboard',
  'club-profile': 'Club Profile Editor',
  membership: 'Membership Management',
  'event-management': 'Event & Facility Management',
  'attendance-qr': 'Attendance & QR',
  'announcements-reports': 'Announcements & Reports',
  'admin-dashboard': 'Administrator Dashboard',
  'user-management': 'User & Role Management',
  'club-management': 'Club Management',
  'event-facility-approvals': 'Event & Facility Approvals',
  'reports-analytics': 'Reports & Analytics',
  'database-sync': 'Database Sync & Settings',
  'university-requests': 'University Requests Hub',
};

export const PortalShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    role,
    activePage,
    navigate,
    logout,
    loginAs,
    studentProfile,
    joinRequests,
    notifications,
    markAllNotificationsRead,
    toasts,
    dismissToast,
  } = useUniSphere();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);

  const pendingMemberCount = joinRequests.filter((r) => r.status === 'Pending').length;

  const studentNav: NavItem[] = [
    { id: 'student-dashboard', label: 'Dashboard', icon: <LayoutDashboard className="w-5 h-5" /> },
    { id: 'club-directory', label: 'Club Directory', icon: <Compass className="w-5 h-5" /> },
    { id: 'my-clubs', label: 'My Clubs', icon: <Users className="w-5 h-5" /> },
    { id: 'events-calendar', label: 'Events Calendar', icon: <Calendar className="w-5 h-5" /> },
    { id: 'event-checkin-qr', label: 'Event Check-in QR', icon: <QrCode className="w-5 h-5" /> },
    { id: 'student-profile', label: 'Student Profile', icon: <User className="w-5 h-5" /> },
  ];

  const officerNav: NavItem[] = [
    { id: 'officer-dashboard', label: 'Officer Dashboard', icon: <LayoutDashboard className="w-5 h-5" /> },
    { id: 'club-profile', label: 'Club Profile', icon: <Edit3 className="w-5 h-5" /> },
    {
      id: 'membership',
      label: 'Membership',
      icon: <UserPlus className="w-5 h-5" />,
      badgeCount: pendingMemberCount,
    },
    { id: 'event-management', label: 'Event Management', icon: <CalendarCheck className="w-5 h-5" /> },
    { id: 'attendance-qr', label: 'Attendance & QR', icon: <QrCode className="w-5 h-5" /> },
    { id: 'announcements-reports', label: 'Announcements & Reports', icon: <Megaphone className="w-5 h-5" /> },
  ];

  const adminNav: NavItem[] = [
    { id: 'admin-dashboard', label: 'System Overview', icon: <LayoutDashboard className="w-5 h-5" /> },
    { id: 'user-management', label: 'User & Role Management', icon: <UserCog className="w-5 h-5" /> },
    { id: 'club-management', label: 'Club Management', icon: <Users className="w-5 h-5" /> },
    { id: 'event-facility-approvals', label: 'Event & Facility Approvals', icon: <CheckSquare className="w-5 h-5" /> },
    { id: 'reports-analytics', label: 'Reports & Analytics', icon: <BarChart3 className="w-5 h-5" /> },
    { id: 'database-sync', label: 'Database Sync & Settings', icon: <RefreshCw className="w-5 h-5" /> },
    { id: 'university-requests', label: 'University Requests Hub', icon: <Inbox className="w-5 h-5" /> },
  ];

  const navItems = role === 'student' ? studentNav : role === 'officer' ? officerNav : adminNav;
  const portalLabel =
    role === 'student'
      ? 'Student Club Portal'
      : role === 'officer'
      ? 'Club Officer Portal'
      : 'University Admin Portal';

  const roleNotifications = notifications.filter((n) => n.role === role);
  const unreadCount = roleNotifications.filter((n) => n.unread).length;

  const userChip =
    role === 'student'
      ? { initials: studentProfile.initials, name: studentProfile.name, sub: studentProfile.studentId, mono: true }
      : role === 'officer'
      ? { initials: OFFICER_PROFILE.initials, name: OFFICER_PROFILE.name, sub: OFFICER_PROFILE.roleTitle, mono: false }
      : { initials: ADMIN_PROFILE.initials, name: ADMIN_PROFILE.name, sub: ADMIN_PROFILE.officeTitle, mono: false };

  const handleNavClick = (page: ActivePage) => {
    navigate(page);
    setSidebarOpen(false);
  };

  const handleSwitchRole = (targetRole: UserRole) => {
    setProfileMenuOpen(false);
    setSidebarOpen(false);
    loginAs(targetRole);
  };

  return (
    <div className="min-h-screen flex bg-surface text-on-surface">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-scrim/40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Persistent Left Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-72 bg-surface-container-lowest border-r border-outline-variant flex flex-col justify-between transition-transform duration-200 ease-out lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex flex-col">
          {/* AAU Logo Header */}
          <div className="px-5 py-4 border-b border-outline-variant flex items-center justify-between gap-2">
            <div className="flex flex-col items-start gap-1.5 min-w-0">
              <BrandLogo size="md" />
              <span className="font-label text-xs font-semibold text-primary whitespace-nowrap">
                UniSphere · {portalLabel}
              </span>
            </div>
            <button
              type="button"
              className="lg:hidden p-1.5 rounded text-on-surface-variant hover:bg-surface-container-low cursor-pointer"
              aria-label="Close navigation"
              onClick={() => setSidebarOpen(false)}
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Navigation */}
          <nav aria-label={`${portalLabel} navigation`} className="p-3 flex flex-col gap-1">
            {navItems.map((item) => {
              const isActive = activePage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavClick(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded text-left transition-colors duration-150 cursor-pointer ${
                    isActive
                      ? 'bg-primary text-on-primary shadow-sm'
                      : 'text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface'
                  }`}
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <span className="shrink-0" aria-hidden="true">
                      {item.icon}
                    </span>
                    <span className="font-label text-sm font-semibold truncate">{item.label}</span>
                  </span>
                  {typeof item.badgeCount === 'number' && item.badgeCount > 0 && (
                    <span
                      className={`px-2 py-0.5 rounded-full font-label text-xs font-semibold tabular-nums shrink-0 ${
                        isActive ? 'bg-gold text-on-gold' : 'bg-warning-container text-on-warning-container'
                      }`}
                    >
                      {item.badgeCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Sidebar Footer */}
        <div className="p-4 border-t border-outline-variant flex flex-col gap-2">
          <div className="px-3 py-1.5 text-xs text-on-surface-variant flex items-center justify-between">
            <span>Switch Portal</span>
          </div>
          <div className="grid grid-cols-3 gap-1 bg-surface-container-low p-1 rounded">
            {(['student', 'officer', 'admin'] as UserRole[]).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => handleSwitchRole(r)}
                className={`py-1.5 px-2 rounded text-xs font-semibold capitalize transition-colors cursor-pointer ${
                  role === r
                    ? 'bg-surface-container-lowest text-primary shadow-xs'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                {r}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={logout}
            className="w-full flex items-center gap-3 px-3 py-2 rounded text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface transition-colors duration-150 cursor-pointer"
          >
            <LogOut className="w-5 h-5" aria-hidden="true" />
            <span className="font-label text-sm font-semibold">Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-20 h-16 bg-surface-container-lowest border-b border-outline-variant px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              className="lg:hidden p-2 rounded border border-outline-variant text-on-surface hover:bg-surface-container-low cursor-pointer"
              aria-label="Open navigation"
              onClick={() => setSidebarOpen(true)}
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="font-title text-base font-semibold text-on-surface truncate">
              {PAGE_TITLES[activePage]}
            </span>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            {/* Notification Bell */}
            <div className="relative">
              <button
                type="button"
                aria-label="Unread notifications"
                onClick={() => {
                  setNotifOpen((prev) => !prev);
                  setProfileMenuOpen(false);
                }}
                className="relative inline-flex items-center justify-center w-10 h-10 rounded-full bg-surface-container-lowest text-on-surface-variant border border-outline-variant hover:bg-surface-container-low hover:text-on-surface transition-colors duration-150 cursor-pointer"
              >
                <Bell className="w-5 h-5" aria-hidden="true" />
                {unreadCount > 0 && (
                  <span
                    role="status"
                    aria-label={`${unreadCount} unread notifications`}
                    className="absolute top-2 right-2.5 w-2.5 h-2.5 rounded-full bg-error ring-2 ring-surface-container-lowest"
                  />
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 bg-surface-container-lowest border border-outline-variant rounded-md shadow-xl p-4 z-50 flex flex-col gap-3">
                  <div className="flex items-center justify-between pb-2 border-b border-outline-variant">
                    <span className="font-label text-sm font-semibold text-on-surface">Notifications</span>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={markAllNotificationsRead}
                        className="text-xs font-semibold text-primary hover:underline cursor-pointer"
                      >
                        Mark all read
                      </button>
                    )}
                  </div>
                  {roleNotifications.length === 0 ? (
                    <p className="text-xs text-on-surface-variant py-2">No notifications right now.</p>
                  ) : (
                    <ul className="flex flex-col gap-2 max-h-64 overflow-y-auto">
                      {roleNotifications.map((n) => (
                        <li
                          key={n.id}
                          className={`p-2.5 rounded border border-outline-variant text-xs ${
                            n.unread ? 'bg-primary-container/50' : 'bg-surface-container-low'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 font-semibold text-on-surface">
                            <span>{n.title}</span>
                            <span className="text-on-surface-variant font-normal tabular-nums">{n.timeAgo}</span>
                          </div>
                          <p className="text-on-surface-variant mt-1">{n.message}</p>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>

            {/* User Profile Chip */}
            <div className="relative pl-3 border-l border-outline-variant">
              <button
                type="button"
                onClick={() => {
                  setProfileMenuOpen((prev) => !prev);
                  setNotifOpen(false);
                }}
                className="flex items-center gap-2.5 text-left cursor-pointer rounded px-1.5 py-1 hover:bg-surface-container-low transition-colors"
              >
                <div
                  className="w-9 h-9 rounded-full bg-primary text-on-primary flex items-center justify-center font-label text-xs font-semibold shrink-0"
                  aria-hidden="true"
                >
                  {userChip.initials}
                </div>
                <div className="hidden sm:flex flex-col">
                  <span className="font-label text-xs font-semibold text-on-surface whitespace-nowrap">
                    {userChip.name}
                  </span>
                  <span
                    className={`text-xs text-on-surface-variant whitespace-nowrap ${
                      userChip.mono ? 'font-mono tabular-nums' : ''
                    }`}
                  >
                    {userChip.sub}
                  </span>
                </div>
              </button>

              {profileMenuOpen && (
                <div className="absolute right-0 mt-2 w-56 bg-surface-container-lowest border border-outline-variant rounded-md shadow-xl p-2 z-50 flex flex-col gap-1">
                  <div className="px-3 py-1.5 text-xs font-semibold text-on-surface-variant border-b border-outline-variant">
                    Quick Portal Switch
                  </div>
                  <button
                    type="button"
                    onClick={() => handleSwitchRole('student')}
                    className={`px-3 py-2 rounded text-left text-xs font-semibold cursor-pointer ${
                      role === 'student' ? 'bg-primary-container text-on-primary-container' : 'hover:bg-surface-container-low'
                    }`}
                  >
                    Student Portal (Abebe Bikila)
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSwitchRole('officer')}
                    className={`px-3 py-2 rounded text-left text-xs font-semibold cursor-pointer ${
                      role === 'officer' ? 'bg-primary-container text-on-primary-container' : 'hover:bg-surface-container-low'
                    }`}
                  >
                    Club Officer (Robotics &amp; AI)
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSwitchRole('admin')}
                    className={`px-3 py-2 rounded text-left text-xs font-semibold cursor-pointer ${
                      role === 'admin' ? 'bg-primary-container text-on-primary-container' : 'hover:bg-surface-container-low'
                    }`}
                  >
                    University Admin (Dean Office)
                  </button>
                  <div className="border-t border-outline-variant my-1" />
                  <button
                    type="button"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      logout();
                    }}
                    className="px-3 py-2 rounded text-left text-xs font-semibold text-error hover:bg-error-container/50 cursor-pointer"
                  >
                    Sign Out to Login Screen
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Main Workspace */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto flex flex-col gap-6">{children}</main>
      </div>

      {/* Live Toast Feedback */}
      {toasts.length > 0 && (
        <div
          aria-live="polite"
          className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none"
        >
          {toasts.map((toast) => (
            <div
              key={toast.id}
              className={`pointer-events-auto flex items-center justify-between gap-3 px-4 py-3 rounded-md border shadow-lg text-sm font-medium ${
                toast.tone === 'success'
                  ? 'bg-success-container text-on-success-container border-success/30'
                  : toast.tone === 'warning'
                  ? 'bg-warning-container text-on-warning-container border-warning/30'
                  : toast.tone === 'error'
                  ? 'bg-error-container text-on-error-container border-error/30'
                  : 'bg-surface-container-lowest text-on-surface border-outline-variant'
              }`}
            >
              <span className="flex items-center gap-2">
                {toast.tone === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                ) : toast.tone === 'warning' || toast.tone === 'error' ? (
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                ) : (
                  <Info className="w-4 h-4 shrink-0 text-primary" />
                )}
                <span>{toast.text}</span>
              </span>
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                className="p-0.5 rounded hover:bg-black/5 cursor-pointer"
                aria-label="Dismiss notification"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
