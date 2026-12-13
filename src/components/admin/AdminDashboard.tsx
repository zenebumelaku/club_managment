import React, { useState } from 'react';
import { UserCog, Settings, AlertTriangle, RefreshCw } from 'lucide-react';
import { useUniSphere } from '../../context/UniSphereContext';

type ApprovalTab = 'clubs' | 'events' | 'facilities' | 'renewals';

export const AdminDashboard: React.FC = () => {
  const {
    clubs,
    events,
    facilityRequests,
    pendingCharters,
    clubRenewals,
    syncWarnings,
    activityLog,
    lastSyncedLabel,
    academicYear,
    navigate,
    decideCharter,
    decideEventApproval,
    decideFacilityApproval,
    decideRenewal,
  } = useUniSphere();

  const [activeTab, setActiveTab] = useState<ApprovalTab>('clubs');

  const pendingEvents = events.filter((e) => e.status === 'Pending Approval');
  const pendingFacilities = facilityRequests.filter((f) => f.status === 'Pending Admin');
  const pendingClubCharters = pendingCharters.filter((c) => c.status === 'Pending');
  const pendingClubRenewals = clubRenewals.filter((r) => r.status === 'Pending');

  const totalPending =
    pendingClubCharters.length +
    pendingEvents.length +
    pendingFacilities.length +
    pendingClubRenewals.length;

  const unresolvedWarnings = syncWarnings.filter((w) => !w.resolved);

  const activeClubsCount = 48 + clubs.filter((c) => c.status === 'Active').length - 8;
  const totalMembersCount = 3842 + clubs.reduce((acc, c) => acc + c.memberCount, 0) - 1276;
  const upcomingPublishedCount = 19 + events.filter((e) => e.status === 'Published').length - 3;

  const shortYearLabel = academicYear.includes('2026/27')
    ? '2026/27 Academic Year'
    : '2025/26 Academic Year';

  return (
    <div className="flex flex-col gap-6">
      {/* Header: System Overview & Quick Actions */}
      <section className="bg-surface-container-lowest border border-outline-variant rounded-md p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="font-headline text-2xl sm:text-3xl font-bold text-on-surface">
              System Overview
            </h1>
            <span className="inline-flex items-center px-3 py-1 rounded-full bg-secondary-container text-on-secondary-container border border-gold font-label text-xs font-semibold tabular-nums whitespace-nowrap">
              {shortYearLabel}
            </span>
          </div>
          <p className="text-sm text-on-surface-variant">
            University-wide governance across Sidist Kilo, 4 Kilo, 5 Kilo, and FBE campuses.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => navigate('user-management')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded bg-primary text-on-primary hover:bg-primary-hover transition-colors shadow-sm cursor-pointer font-label text-sm font-semibold whitespace-nowrap"
          >
            <UserCog className="w-4 h-4" aria-hidden="true" />
            <span>Manage Users</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('database-sync')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded bg-surface-container-lowest text-primary border border-outline-variant hover:bg-primary-container transition-colors cursor-pointer font-label text-sm font-semibold whitespace-nowrap"
          >
            <Settings className="w-4 h-4" aria-hidden="true" />
            <span>System Settings</span>
          </button>
        </div>
      </section>

      {/* System Statistics Cards */}
      <section
        aria-label="System Statistics"
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-stretch"
      >
        <article className="bg-surface-container-lowest border border-outline-variant rounded-md p-5 shadow-sm flex flex-col gap-1">
          <span className="font-label text-xs font-semibold text-on-surface-variant">Active Clubs</span>
          <span className="font-headline text-3xl font-bold text-primary tabular-nums">
            {activeClubsCount}
          </span>
          <span className="text-xs text-success font-medium">+4 chartered this term</span>
        </article>

        <article className="bg-surface-container-lowest border border-outline-variant rounded-md p-5 shadow-sm flex flex-col gap-1">
          <span className="font-label text-xs font-semibold text-on-surface-variant">Total Members</span>
          <span className="font-headline text-3xl font-bold text-on-surface tabular-nums">
            {totalMembersCount.toLocaleString()}
          </span>
          <span className="text-xs text-on-surface-variant">Verified registrar IDs</span>
        </article>

        <article className="bg-surface-container-lowest border border-outline-variant rounded-md p-5 shadow-sm flex flex-col gap-1">
          <span className="font-label text-xs font-semibold text-on-surface-variant">Upcoming Events</span>
          <span className="font-headline text-3xl font-bold text-on-surface tabular-nums">
            {upcomingPublishedCount}
          </span>
          <span className="text-xs text-on-surface-variant">Across 6 campus halls</span>
        </article>

        <article className="bg-surface-container-lowest border border-outline-variant rounded-md p-5 shadow-sm flex flex-col gap-1">
          <span className="font-label text-xs font-semibold text-on-surface-variant">Attendance Rate</span>
          <span className="font-headline text-3xl font-bold text-success tabular-nums">86.4%</span>
          <span className="text-xs text-on-surface-variant">QR-verified check-ins</span>
        </article>
      </section>

      {/* Pending Approvals & Database Sync Status */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Pending Approvals with Tabs (2 cols) */}
        <section className="lg:col-span-2 bg-surface-container-lowest border border-outline-variant rounded-md p-6 shadow-sm flex flex-col gap-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-title text-lg font-semibold text-on-surface">Pending Approvals</h2>
            <span className="text-xs font-medium text-on-surface-variant tabular-nums">
              {totalPending} items awaiting review
            </span>
          </div>

          {/* Tabs */}
          <div
            role="tablist"
            aria-label="Approval categories"
            className="flex flex-wrap items-center gap-2 border-b border-outline-variant pb-3"
          >
            {(
              [
                { id: 'clubs', label: `Clubs (${pendingClubCharters.length})` },
                { id: 'events', label: `Events (${pendingEvents.length})` },
                { id: 'facilities', label: `Facility Requests (${pendingFacilities.length})` },
                { id: 'renewals', label: `Club Renewals (${pendingClubRenewals.length})` },
              ] as { id: ApprovalTab; label: string }[]
            ).map((tab) => {
              const selected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-3 py-1.5 rounded font-label text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap ${
                    selected
                      ? 'bg-primary text-on-primary'
                      : 'bg-surface-container-low text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Tab Content */}
          <div className="divide-y divide-outline-variant">
            {activeTab === 'clubs' &&
              (pendingClubCharters.length === 0 ? (
                <p className="py-6 text-sm text-on-surface-variant">
                  All new club charter proposals have been processed.
                </p>
              ) : (
                pendingClubCharters.map((charter) => (
                  <div
                    key={charter.id}
                    className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="flex flex-col gap-0.5">
                      <span className="font-title text-base font-semibold text-on-surface">
                        {charter.clubName}
                      </span>
                      <span className="text-xs text-on-surface-variant tabular-nums">
                        New Club Charter · {charter.campus} · {charter.foundingMembers} Founding Members
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => decideCharter(charter.id, true)}
                        className="px-3.5 py-1.5 rounded bg-primary text-on-primary hover:bg-primary-hover font-label text-xs font-semibold cursor-pointer whitespace-nowrap"
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        onClick={() => decideCharter(charter.id, false)}
                        className="px-3.5 py-1.5 rounded bg-error-container text-on-error-container hover:bg-error hover:text-on-error font-label text-xs font-semibold cursor-pointer whitespace-nowrap transition-colors"
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                ))
              ))}

            {activeTab === 'events' &&
              (pendingEvents.length === 0 ? (
                <p className="py-6 text-sm text-on-surface-variant">
                  No pending event proposals awaiting review.
                </p>
              ) : (
                pendingEvents.map((evt) => (
                  <div
                    key={evt.id}
                    className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="flex flex-col gap-0.5">
                      <span className="font-title text-base font-semibold text-on-surface">
                        {evt.title}
                      </span>
                      <span className="text-xs text-on-surface-variant tabular-nums">
                        {evt.clubName} · {evt.dateTimeLabel} · {evt.venue}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => decideEventApproval(evt.id, true)}
                        className="px-3.5 py-1.5 rounded bg-primary text-on-primary hover:bg-primary-hover font-label text-xs font-semibold cursor-pointer whitespace-nowrap"
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        onClick={() => decideEventApproval(evt.id, false)}
                        className="px-3.5 py-1.5 rounded bg-error-container text-on-error-container hover:bg-error hover:text-on-error font-label text-xs font-semibold cursor-pointer whitespace-nowrap transition-colors"
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                ))
              ))}

            {activeTab === 'facilities' &&
              (pendingFacilities.length === 0 ? (
                <p className="py-6 text-sm text-on-surface-variant">
                  No facility booking requests awaiting review.
                </p>
              ) : (
                pendingFacilities.map((fac) => (
                  <div
                    key={fac.id}
                    className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="flex flex-col gap-0.5">
                      <span className="font-title text-base font-semibold text-on-surface">
                        {fac.venue}
                      </span>
                      <span className="text-xs text-on-surface-variant tabular-nums">
                        {fac.clubName} · {fac.eventTitle} · {fac.eventDate}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => decideFacilityApproval(fac.id, true)}
                        className="px-3.5 py-1.5 rounded bg-primary text-on-primary hover:bg-primary-hover font-label text-xs font-semibold cursor-pointer whitespace-nowrap"
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        onClick={() => decideFacilityApproval(fac.id, false)}
                        className="px-3.5 py-1.5 rounded bg-error-container text-on-error-container hover:bg-error hover:text-on-error font-label text-xs font-semibold cursor-pointer whitespace-nowrap transition-colors"
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                ))
              ))}

            {activeTab === 'renewals' &&
              (pendingClubRenewals.length === 0 ? (
                <p className="py-6 text-sm text-on-surface-variant">
                  All annual club renewals have been reviewed.
                </p>
              ) : (
                pendingClubRenewals.map((ren) => (
                  <div
                    key={ren.id}
                    className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="flex flex-col gap-0.5">
                      <span className="font-title text-base font-semibold text-on-surface">
                        {ren.clubName}
                      </span>
                      <span className="text-xs text-on-surface-variant">{ren.note}</span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => decideRenewal(ren.id, true)}
                        className="px-3.5 py-1.5 rounded bg-primary text-on-primary hover:bg-primary-hover font-label text-xs font-semibold cursor-pointer whitespace-nowrap"
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        onClick={() => decideRenewal(ren.id, false)}
                        className="px-3.5 py-1.5 rounded bg-error-container text-on-error-container hover:bg-error hover:text-on-error font-label text-xs font-semibold cursor-pointer whitespace-nowrap transition-colors"
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                ))
              ))}
          </div>
        </section>

        {/* Database Sync Status Panel (1 col) */}
        <section className="bg-surface-container-lowest border border-outline-variant rounded-md p-6 shadow-sm flex flex-col justify-between gap-4">
          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-outline-variant">
              <h2 className="font-label text-sm font-semibold text-on-surface">
                Database Sync Status
              </h2>
              <span className="px-2.5 py-0.5 rounded-full bg-success-container text-on-success-container font-label text-xs font-semibold shrink-0 whitespace-nowrap">
                Connected
              </span>
            </div>

            <div className="flex flex-col gap-1">
              <span className="font-label text-xs font-semibold text-on-surface-variant">
                Last Registrar Sync
              </span>
              <span className="font-title text-base font-semibold text-on-surface tabular-nums">
                {lastSyncedLabel}
              </span>
              <span className="text-xs text-on-surface-variant tabular-nums">
                18,420 student records verified
              </span>
            </div>

            {unresolvedWarnings.length > 0 ? (
              <div className="p-3.5 rounded bg-warning-container border border-outline-variant flex items-start gap-2.5">
                <AlertTriangle
                  className="w-5 h-5 text-on-warning-container shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div className="flex flex-col gap-0.5">
                  <span className="font-label text-xs font-semibold text-on-warning-container tabular-nums">
                    {unresolvedWarnings.length} Mismatch Warning
                    {unresolvedWarnings.length > 1 ? 's' : ''}
                  </span>
                  <span className="text-xs text-on-warning-container">
                    {unresolvedWarnings.length} club member ID
                    {unresolvedWarnings.length > 1 ? 's' : ''} flagged as graduated or inactive in AAU Registrar.
                  </span>
                </div>
              </div>
            ) : (
              <div className="p-3.5 rounded bg-success-container border border-outline-variant flex flex-col gap-0.5">
                <span className="font-label text-xs font-semibold text-on-success-container">
                  Zero Mismatch Warnings
                </span>
                <span className="text-xs text-on-success-container">
                  All active club rosters match current AAU Registrar records.
                </span>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => navigate('database-sync')}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded bg-surface-container-lowest text-primary border border-outline-variant hover:bg-primary-container transition-colors cursor-pointer font-label text-sm font-semibold whitespace-nowrap"
          >
            <RefreshCw className="w-4 h-4" aria-hidden="true" />
            <span>Review Sync Warnings</span>
          </button>
        </section>
      </div>

      {/* System-Wide Activity History Feed */}
      <section className="bg-surface-container-lowest border border-outline-variant rounded-md p-6 shadow-sm flex flex-col gap-3">
        <h2 className="font-title text-lg font-semibold text-on-surface pb-2 border-b border-outline-variant">
          System-Wide Activity History
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-surface-container-low border-b border-outline-variant">
              <tr>
                <th scope="col" className="px-4 py-2.5 font-label text-xs font-semibold text-on-surface-variant">
                  Timestamp
                </th>
                <th scope="col" className="px-4 py-2.5 font-label text-xs font-semibold text-on-surface-variant">
                  Actor
                </th>
                <th scope="col" className="px-4 py-2.5 font-label text-xs font-semibold text-on-surface-variant">
                  Action
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant">
              {activityLog.slice(0, 6).map((entry, idx) => (
                <tr
                  key={entry.id}
                  className={idx % 2 === 0 ? 'bg-surface-container-lowest' : 'bg-surface-container-low'}
                >
                  <td className="px-4 py-3 text-xs text-on-surface-variant tabular-nums whitespace-nowrap">
                    {entry.timestamp}
                  </td>
                  <td className="px-4 py-3 font-label text-xs font-semibold text-on-surface whitespace-nowrap">
                    {entry.actor}
                  </td>
                  <td className="px-4 py-3 text-sm text-on-surface">{entry.action}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
