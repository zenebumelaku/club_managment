import React from 'react';
import { Award, Compass, QrCode, CheckCircle2 } from 'lucide-react';
import { useUniSphere } from '../../context/UniSphereContext';
import { ClubIcon } from '../ClubIcon';

export const StudentDashboard: React.FC = () => {
  const { studentProfile, clubs, events, announcements, notifications, navigate, rsvpEvent } = useUniSphere();

  const myClubs = clubs.filter(
    (c) =>
      c.membershipStatus === 'Active Member' ||
      c.membershipStatus === 'Committee Lead' ||
      c.membershipStatus === 'Pending Renewal'
  );
  const publishedEvents = events.filter((e) => e.status === 'Published').slice(0, 3);
  const studentNotifs = notifications.filter((n) => n.role === 'student').slice(0, 3);
  const unreadNotifsCount = notifications.filter((n) => n.role === 'student' && n.unread).length;

  return (
    <div className="flex flex-col gap-6">
      {/* Welcome Header & Quick Actions */}
      <section className="bg-surface-container-lowest border border-outline-variant rounded-md p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="font-headline text-[28px] leading-[36px] tracking-[-0.25px] font-bold text-on-surface">
              Welcome back, {studentProfile.name}
            </h1>
            <span
              role="status"
              className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-secondary-container text-on-secondary-container border border-gold"
            >
              <Award className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="font-label text-xs font-semibold">Active Member</span>
            </span>
          </div>
          <p className="font-body text-sm text-on-surface-variant">
            {studentProfile.school} · {studentProfile.campus} · Year 3
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => navigate('club-directory')}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded bg-surface-container-lowest text-primary border border-outline-variant hover:bg-primary-container transition-colors cursor-pointer whitespace-nowrap"
          >
            <Compass className="w-[18px] h-[18px]" aria-hidden="true" />
            <span className="font-label text-sm font-semibold">Browse Clubs</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('event-checkin-qr')}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded bg-primary text-on-primary hover:bg-primary-hover transition-colors shadow-sm cursor-pointer whitespace-nowrap"
          >
            <QrCode className="w-[18px] h-[18px]" aria-hidden="true" />
            <span className="font-label text-sm font-semibold">Scan QR Code</span>
          </button>
        </div>
      </section>

      {/* My Clubs Widget */}
      <section className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-headline text-[22px] leading-[28px] tracking-[-0.15px] font-semibold text-on-surface">
            My Clubs
          </h2>
          <button
            type="button"
            onClick={() => navigate('my-clubs')}
            className="font-label text-xs font-semibold text-primary hover:text-primary-hover hover:underline cursor-pointer"
          >
            View all {myClubs.length} clubs
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-stretch">
          {myClubs.slice(0, 3).map((club) => (
            <article
              key={club.id}
              className="h-full bg-surface-container-lowest border border-outline-variant rounded-md p-5 shadow-sm flex flex-col justify-between gap-4"
            >
              <div className="flex items-start gap-3">
                <div
                  className={`w-11 h-11 rounded-md flex items-center justify-center shrink-0 ${
                    club.membershipStatus === 'Committee Lead'
                      ? 'bg-secondary-container text-on-secondary-container'
                      : club.membershipStatus === 'Pending Renewal'
                      ? 'bg-success-container text-on-success-container'
                      : 'bg-primary-container text-on-primary-container'
                  }`}
                >
                  <ClubIcon iconName={club.iconName} className="w-6 h-6" />
                </div>
                <div className="flex flex-col gap-1">
                  <h3 className="font-label text-sm font-semibold text-on-surface">{club.name}</h3>
                  <p className="font-body text-xs text-on-surface-variant">
                    {club.category} · {club.campus}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-outline-variant">
                <span
                  className={`inline-flex items-center px-2.5 py-0.5 rounded-full font-label text-xs font-semibold ${
                    club.membershipStatus === 'Committee Lead'
                      ? 'bg-secondary-container text-on-secondary-container border border-gold'
                      : club.membershipStatus === 'Pending Renewal'
                      ? 'bg-warning-container text-on-warning-container'
                      : 'bg-success-container text-on-success-container'
                  }`}
                >
                  {club.membershipStatus}
                </span>
                <button
                  type="button"
                  onClick={() => navigate('my-clubs')}
                  className="font-label text-xs font-semibold text-primary hover:underline cursor-pointer"
                >
                  Open Club
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Upcoming Events & Notifications Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Upcoming Events (2 columns) */}
        <section className="lg:col-span-2 bg-surface-container-lowest border border-outline-variant rounded-md p-6 shadow-sm flex flex-col gap-4">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-outline-variant">
            <h2 className="font-title text-lg font-semibold text-on-surface">Upcoming Events</h2>
            <button
              type="button"
              onClick={() => navigate('events-calendar')}
              className="font-label text-xs font-semibold text-primary hover:underline cursor-pointer"
            >
              Full calendar
            </button>
          </div>

          <div className="divide-y divide-outline-variant">
            {publishedEvents.map((evt) => (
              <div
                key={evt.id}
                className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex flex-col gap-0.5">
                  <h3 className="font-title text-base font-semibold text-on-surface">{evt.title}</h3>
                  <p className="font-body text-xs text-on-surface-variant tabular-nums">
                    {evt.dateTimeLabel} · {evt.venue}
                  </p>
                </div>
                {evt.rsvpStatus === 'Registered' ? (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-success-container text-on-success-container font-label text-xs font-semibold self-start sm:self-center shrink-0">
                    <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                    Registered
                  </span>
                ) : evt.rsvpStatus === 'Waitlisted' ? (
                  <span className="inline-flex items-center px-3 py-1.5 rounded-full bg-warning-container text-on-warning-container font-label text-xs font-semibold self-start sm:self-center shrink-0">
                    Waitlisted
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => rsvpEvent(evt.id)}
                    className="px-4 py-2 rounded bg-primary text-on-primary hover:bg-primary-hover transition-colors self-start sm:self-center cursor-pointer shrink-0"
                  >
                    <span className="font-label text-sm font-semibold">RSVP Now</span>
                  </button>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* My Notifications (1 column) */}
        <section className="bg-surface-container-lowest border border-outline-variant rounded-md p-6 shadow-sm flex flex-col gap-4">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-outline-variant">
            <h2 className="font-title text-lg font-semibold text-on-surface">My Notifications</h2>
            <span className="inline-flex items-center justify-center px-2 py-0.5 rounded-full bg-error-container text-on-error-container font-label text-xs font-semibold tabular-nums">
              {unreadNotifsCount} New
            </span>
          </div>
          <ul className="flex flex-col gap-3">
            {studentNotifs.map((n) => (
              <li
                key={n.id}
                className={`p-3 rounded border border-outline-variant flex flex-col gap-1 ${
                  n.unread ? 'bg-primary-container/60' : 'bg-surface-container-low'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`font-label text-xs font-semibold ${
                      n.unread ? 'text-on-primary-container' : 'text-on-surface'
                    }`}
                  >
                    {n.title}
                  </span>
                  <span className="font-body text-xs text-on-surface-variant tabular-nums">{n.timeAgo}</span>
                </div>
                <p className={`font-body text-xs ${n.unread ? 'text-on-surface' : 'text-on-surface-variant'}`}>
                  {n.message}
                </p>
              </li>
            ))}
          </ul>
        </section>
      </div>

      {/* University-Wide & Club Announcements Feed */}
      <section className="bg-surface-container-lowest border border-outline-variant rounded-md p-6 shadow-sm flex flex-col gap-4">
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-outline-variant">
          <h2 className="font-title text-lg font-semibold text-on-surface">University &amp; Club Announcements</h2>
          <span className="font-body text-xs text-on-surface-variant">
            Showing latest {Math.min(announcements.length, 4)} notices
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {announcements.slice(0, 4).map((ann) => (
            <article
              key={ann.id}
              className="p-4 rounded bg-surface-container-low border border-outline-variant flex flex-col gap-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`inline-flex items-center px-2.5 py-0.5 rounded-full font-label text-xs font-semibold ${
                    ann.isUniversityWide
                      ? 'bg-primary text-on-primary'
                      : 'bg-secondary-container text-on-secondary-container border border-gold'
                  }`}
                >
                  {ann.source}
                </span>
                <span className="font-body text-xs text-on-surface-variant tabular-nums">{ann.dateLabel}</span>
              </div>
              <h3 className="font-title text-base font-semibold text-on-surface">{ann.title}</h3>
              <p className="font-body text-sm text-on-surface-variant text-pretty">{ann.message}</p>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
};
