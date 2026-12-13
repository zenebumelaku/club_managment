import React, { useState } from 'react';
import { ChevronRight, Compass, Users, X } from 'lucide-react';
import { useUniSphere } from '../../context/UniSphereContext';
import { Club } from '../../types/unisphere';
import { ClubIcon } from '../ClubIcon';

export const MyClubs: React.FC = () => {
  const { clubs, announcements, navigate } = useUniSphere();
  const [viewMode, setViewMode] = useState<'joined' | 'empty'>('joined');
  const [selectedClub, setSelectedClub] = useState<Club | null>(null);

  const joinedClubs = clubs.filter(
    (c) =>
      c.membershipStatus === 'Active Member' ||
      c.membershipStatus === 'Committee Lead' ||
      c.membershipStatus === 'Pending Renewal'
  );

  const getLatestAnnouncement = (club: Club) => {
    const found = announcements.find((a) => a.clubId === club.id || a.source === club.name);
    if (found) return found.message;
    if (club.id === 'club-debate') {
      return 'Mandatory position paper review this Friday at Eshetu Chole Hall.';
    }
    if (club.id === 'club-green') {
      return 'Gloves and saplings will be distributed at 4 Kilo Main Gate on Saturday.';
    }
    return club.description;
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Header with View State Toggle */}
      <section className="bg-surface-container-lowest border border-outline-variant rounded-md p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="font-headline text-[28px] leading-[36px] tracking-[-0.25px] font-bold text-on-surface">
            My Clubs
          </h1>
          <p className="font-body text-sm text-on-surface-variant">
            Select any club below to view announcements, officers, and upcoming meetings.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setViewMode('joined')}
            className={`px-3.5 py-2 rounded font-label text-xs font-semibold cursor-pointer transition-colors ${
              viewMode === 'joined'
                ? 'bg-primary text-on-primary'
                : 'bg-surface-container-low text-on-surface-variant hover:text-on-surface'
            }`}
          >
            Joined ({joinedClubs.length})
          </button>
          <button
            type="button"
            onClick={() => setViewMode('empty')}
            className={`px-3.5 py-2 rounded font-label text-xs font-semibold cursor-pointer transition-colors ${
              viewMode === 'empty'
                ? 'bg-primary text-on-primary'
                : 'bg-surface-container-low text-on-surface-variant hover:text-on-surface'
            }`}
          >
            Empty State
          </button>
        </div>
      </section>

      {viewMode === 'joined' && joinedClubs.length > 0 ? (
        <section className="flex flex-col gap-4">
          {joinedClubs.map((club) => {
            const iconBoxStyle =
              club.membershipStatus === 'Committee Lead'
                ? 'bg-secondary-container text-on-secondary-container'
                : club.membershipStatus === 'Pending Renewal'
                ? 'bg-success-container text-on-success-container'
                : 'bg-primary-container text-on-primary-container';

            const badgeStyle =
              club.membershipStatus === 'Committee Lead'
                ? 'bg-secondary-container text-on-secondary-container border border-gold'
                : club.membershipStatus === 'Pending Renewal'
                ? 'bg-warning-container text-on-warning-container'
                : 'bg-success-container text-on-success-container';

            return (
              <article
                key={club.id}
                onClick={() => setSelectedClub(club)}
                className="bg-surface-container-lowest border border-outline-variant hover:border-primary rounded-md p-6 shadow-sm transition-colors cursor-pointer flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="flex items-start gap-4">
                  <div className={`w-12 h-12 rounded-md flex items-center justify-center shrink-0 ${iconBoxStyle}`}>
                    <ClubIcon iconName={club.iconName} className="w-6 h-6" />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <h2 className="font-title text-base font-semibold text-on-surface">{club.name}</h2>
                      <span className={`px-2.5 py-0.5 rounded-full font-label text-xs font-semibold ${badgeStyle}`}>
                        {club.membershipStatus}
                      </span>
                    </div>
                    <p className="font-body text-sm text-on-surface-variant">
                      <strong className="font-label text-on-surface">Latest announcement:</strong>{' '}
                      {getLatestAnnouncement(club)}
                    </p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 font-label text-sm font-semibold text-primary shrink-0">
                  View Details
                  <ChevronRight className="w-[18px] h-[18px]" aria-hidden="true" />
                </span>
              </article>
            );
          })}
        </section>
      ) : (
        <section className="bg-surface-container-lowest border border-outline-variant rounded-md p-12 shadow-sm flex flex-col items-center text-center gap-4">
          <div className="w-16 h-16 rounded-full bg-primary-container text-on-primary-container flex items-center justify-center">
            <Users className="w-8 h-8" aria-hidden="true" />
          </div>
          <div className="flex flex-col gap-1 max-w-md">
            <h2 className="font-headline text-[22px] leading-[28px] font-semibold text-on-surface">
              You haven&apos;t joined any clubs yet
            </h2>
            <p className="font-body text-sm text-on-surface-variant text-pretty">
              Explore 48 chartered student organizations across Sidist Kilo, 4 Kilo, 5 Kilo, and FBE to find your
              community.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('club-directory')}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded bg-primary text-on-primary hover:bg-primary-hover transition-colors shadow-sm cursor-pointer"
          >
            <Compass className="w-[18px] h-[18px]" aria-hidden="true" />
            <span className="font-label text-sm font-semibold">Browse Club Directory</span>
          </button>
        </section>
      )}

      {/* Club Detail Modal */}
      {selectedClub && (
        <div
          className="fixed inset-0 z-50 bg-scrim/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-club-title"
        >
          <div className="bg-surface-container-lowest border border-outline-variant rounded-md shadow-xl max-w-lg w-full p-6 flex flex-col gap-4">
            <div className="flex items-start justify-between gap-4 pb-3 border-b border-outline-variant">
              <div className="flex flex-col gap-1">
                <h3 id="modal-club-title" className="font-headline text-[22px] leading-[28px] font-semibold text-on-surface">
                  {selectedClub.name}
                </h3>
                <span className="self-start px-2.5 py-0.5 rounded-full bg-success-container text-on-success-container font-label text-xs font-semibold">
                  {selectedClub.membershipStatus}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setSelectedClub(null)}
                aria-label="Close club details"
                className="p-1.5 rounded text-on-surface-variant hover:bg-surface-container-low cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex flex-col gap-3">
              <div>
                <span className="font-label text-xs font-semibold text-on-surface-variant">Latest Announcement</span>
                <p className="font-body text-sm text-on-surface mt-1">{getLatestAnnouncement(selectedClub)}</p>
              </div>
              <div>
                <span className="font-label text-xs font-semibold text-on-surface-variant">Club Officers</span>
                <p className="font-body text-sm text-on-surface mt-1">
                  {selectedClub.officers.map((o) => `${o.name} (${o.role})`).join(' · ')}
                </p>
              </div>
              <div>
                <span className="font-label text-xs font-semibold text-on-surface-variant">
                  Regular Meeting Schedule
                </span>
                <p className="font-body text-sm text-on-surface mt-1 tabular-nums">{selectedClub.meetingSchedule}</p>
              </div>
            </div>
            <footer className="pt-3 border-t border-outline-variant flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setSelectedClub(null)}
                className="px-4 py-2 rounded bg-primary text-on-primary hover:bg-primary-hover font-label text-sm font-semibold cursor-pointer"
              >
                Close
              </button>
            </footer>
          </div>
        </div>
      )}
    </div>
  );
};
