import React, { useState } from 'react';
import { Award, Edit2, Gavel, ShieldCheck, X } from 'lucide-react';
import { useUniSphere } from '../../context/UniSphereContext';
import { STUDENT_BADGES } from '../../data/seedData';

export const StudentProfile: React.FC = () => {
  const {
    studentProfile,
    clubs,
    attendance,
    notifications,
    markAllNotificationsRead,
    updateStudentProfile,
  } = useUniSphere();

  const [editOpen, setEditOpen] = useState(false);
  const [formDept, setFormDept] = useState(studentProfile.department);
  const [formCampus, setFormCampus] = useState(studentProfile.fullCampus);
  const [formEmail, setFormEmail] = useState(studentProfile.email);

  const activeClubCount = clubs.filter(
    (c) =>
      c.membershipStatus === 'Active Member' ||
      c.membershipStatus === 'Committee Lead' ||
      c.membershipStatus === 'Pending Renewal'
  ).length;

  const attendedCount =
    12 +
    attendance.filter((a) => a.studentId === studentProfile.studentId && a.status === 'Checked In').length;

  const studentNotifications = notifications.filter((n) => n.role === 'student');

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateStudentProfile({
      department: formDept,
      fullCampus: formCampus,
      email: formEmail,
    });
    setEditOpen(false);
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Personal Information Card */}
      <section className="bg-surface-container-lowest border border-outline-variant rounded-md p-6 shadow-sm flex flex-col gap-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-outline-variant">
          <div className="flex items-center gap-4">
            <div
              className="w-16 h-16 rounded-full bg-primary text-on-primary flex items-center justify-center font-headline text-[22px] font-semibold shrink-0"
              aria-hidden="true"
            >
              {studentProfile.initials}
            </div>
            <div className="flex flex-col gap-1">
              <h1 className="font-headline text-[28px] leading-[36px] font-bold text-on-surface">
                {studentProfile.name}
              </h1>
              <span className="font-mono text-[13px] text-on-surface-variant tabular-nums">
                {studentProfile.studentId} · Active Undergraduate
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setEditOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded bg-surface-container-lowest text-primary border border-outline-variant hover:bg-primary-container transition-colors self-start sm:self-center cursor-pointer"
          >
            <Edit2 className="w-[18px] h-[18px]" aria-hidden="true" />
            <span className="font-label text-sm font-semibold">Edit Profile</span>
          </button>
        </div>

        <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <div className="flex flex-col gap-1">
            <dt className="font-label text-xs font-semibold text-on-surface-variant">Department</dt>
            <dd className="font-body text-sm text-on-surface">{studentProfile.department}</dd>
          </div>
          <div className="flex flex-col gap-1">
            <dt className="font-label text-xs font-semibold text-on-surface-variant">Academic Year</dt>
            <dd className="font-body text-sm text-on-surface">{studentProfile.academicYear}</dd>
          </div>
          <div className="flex flex-col gap-1">
            <dt className="font-label text-xs font-semibold text-on-surface-variant">University Email</dt>
            <dd className="font-body text-sm text-on-surface">{studentProfile.email}</dd>
          </div>
          <div className="flex flex-col gap-1">
            <dt className="font-label text-xs font-semibold text-on-surface-variant">Primary Campus</dt>
            <dd className="font-body text-sm text-on-surface">{studentProfile.fullCampus}</dd>
          </div>
        </dl>
      </section>

      {/* Participation Summary (No Volunteer Hours) */}
      <section aria-label="Participation Summary" className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-stretch">
        <article className="bg-surface-container-lowest border border-outline-variant rounded-md p-5 shadow-sm flex flex-col gap-1">
          <span className="font-label text-xs font-semibold text-on-surface-variant">Active Club Memberships</span>
          <span className="font-headline text-[28px] leading-[36px] font-bold text-primary tabular-nums">
            {activeClubCount}
          </span>
          <span className="font-body text-xs text-on-surface-variant">Including 1 leadership role</span>
        </article>

        <article className="bg-surface-container-lowest border border-outline-variant rounded-md p-5 shadow-sm flex flex-col gap-1">
          <span className="font-label text-xs font-semibold text-on-surface-variant">Events Attended</span>
          <span className="font-headline text-[28px] leading-[36px] font-bold text-on-surface tabular-nums">
            {attendedCount}
          </span>
          <span className="font-body text-xs text-on-surface-variant">QR-verified this academic year</span>
        </article>

        <article className="bg-surface-container-lowest border border-outline-variant rounded-md p-5 shadow-sm flex flex-col gap-1">
          <span className="font-label text-xs font-semibold text-on-surface-variant">RSVP Attendance Rate</span>
          <span className="font-headline text-[28px] leading-[36px] font-bold text-success tabular-nums">93.3%</span>
          <span className="font-body text-xs text-on-surface-variant">Good standing across all clubs</span>
        </article>
      </section>

      {/* Earned Badges & Certificates + Notification History */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-surface-container-lowest border border-outline-variant rounded-md p-6 shadow-sm flex flex-col gap-4">
          <div className="flex items-center justify-between pb-3 border-b border-outline-variant">
            <h2 className="font-title text-lg font-semibold text-on-surface">Earned Badges &amp; Certificates</h2>
            <span className="px-2.5 py-0.5 rounded-full bg-secondary-container text-on-secondary-container border border-gold font-label text-xs font-semibold tabular-nums">
              {STUDENT_BADGES.length} Earned
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {STUDENT_BADGES.map((b) => (
              <article
                key={b.id}
                className={`p-4 rounded border flex flex-col gap-2 ${
                  b.tone === 'gold'
                    ? 'bg-secondary-container/40 border-gold'
                    : b.tone === 'blue'
                    ? 'bg-primary-container/40 border-outline-variant'
                    : 'bg-surface-container-low border-outline-variant'
                }`}
              >
                <div
                  className={`w-10 h-10 rounded-full flex items-center justify-center ${
                    b.tone === 'gold'
                      ? 'bg-gold text-on-gold'
                      : b.tone === 'blue'
                      ? 'bg-primary text-on-primary'
                      : 'bg-success text-on-success'
                  }`}
                >
                  {b.icon === 'workspace_premium' ? (
                    <Award className="w-5 h-5" aria-hidden="true" />
                  ) : b.icon === 'gavel' ? (
                    <Gavel className="w-5 h-5" aria-hidden="true" />
                  ) : (
                    <ShieldCheck className="w-5 h-5" aria-hidden="true" />
                  )}
                </div>
                <h3 className="font-label text-sm font-semibold text-on-surface">{b.title}</h3>
                <p className="font-body text-xs text-on-surface-variant">{b.issuer}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="bg-surface-container-lowest border border-outline-variant rounded-md p-6 shadow-sm flex flex-col gap-4">
          <div className="flex items-center justify-between pb-3 border-b border-outline-variant">
            <h2 className="font-title text-lg font-semibold text-on-surface">Notification History</h2>
            <button
              type="button"
              onClick={markAllNotificationsRead}
              className="font-label text-xs font-semibold text-primary hover:underline cursor-pointer"
            >
              Mark all read
            </button>
          </div>
          <ul className="divide-y divide-outline-variant">
            {studentNotifications.map((n) => (
              <li key={n.id} className="py-3 flex flex-col gap-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-label text-xs font-semibold text-on-surface">{n.title}</span>
                  <span className="font-body text-xs text-on-surface-variant tabular-nums shrink-0">{n.timeAgo}</span>
                </div>
                <p className="font-body text-xs text-on-surface-variant">{n.message}</p>
              </li>
            ))}
          </ul>
        </section>
      </div>

      {/* Edit Profile Modal */}
      {editOpen && (
        <div
          className="fixed inset-0 z-50 bg-scrim/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-profile-title"
        >
          <div className="bg-surface-container-lowest border border-outline-variant rounded-md shadow-xl max-w-md w-full p-6 flex flex-col gap-4">
            <div className="flex items-center justify-between pb-3 border-b border-outline-variant">
              <h2 id="edit-profile-title" className="font-headline text-lg font-semibold text-on-surface">
                Edit Student Profile
              </h2>
              <button
                type="button"
                onClick={() => setEditOpen(false)}
                className="p-1.5 rounded text-on-surface-variant hover:bg-surface-container-low cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSave} className="flex flex-col gap-4">
              <label className="flex flex-col gap-1">
                <span className="font-label text-xs font-semibold text-on-surface">Department</span>
                <input
                  type="text"
                  value={formDept}
                  onChange={(e) => setFormDept(e.target.value)}
                  className="rounded border border-outline-variant px-3 py-2 text-sm text-on-surface focus:border-primary focus:outline-none"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-xs font-semibold text-on-surface">Primary Campus</span>
                <input
                  type="text"
                  value={formCampus}
                  onChange={(e) => setFormCampus(e.target.value)}
                  className="rounded border border-outline-variant px-3 py-2 text-sm text-on-surface focus:border-primary focus:outline-none"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-xs font-semibold text-on-surface">University Email</span>
                <input
                  type="email"
                  value={formEmail}
                  onChange={(e) => setFormEmail(e.target.value)}
                  className="rounded border border-outline-variant px-3 py-2 text-sm text-on-surface focus:border-primary focus:outline-none"
                />
              </label>
              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditOpen(false)}
                  className="px-4 py-2 rounded border border-outline-variant text-sm font-semibold text-on-surface-variant cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded bg-primary text-on-primary text-sm font-semibold hover:bg-primary-hover cursor-pointer"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
