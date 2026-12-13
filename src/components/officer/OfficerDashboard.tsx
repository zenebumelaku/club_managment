import React, { useState } from 'react';
import { PlusCircle, Megaphone, DoorOpen, X } from 'lucide-react';
import { useUniSphere } from '../../context/UniSphereContext';
import { OFFICER_PROFILE } from '../../data/seedData';

export const OfficerDashboard: React.FC = () => {
  const {
    clubs,
    joinRequests,
    facilityRequests,
    events,
    activityLog,
    navigate,
    decideJoinRequest,
    submitFacilityOnlyRequest,
  } = useUniSphere();

  const [facilityModalOpen, setFacilityModalOpen] = useState(false);
  const [facVenue, setFacVenue] = useState('Nelson Mandela Hall (Sidist Kilo)');
  const [facEquipment, setFacEquipment] = useState('');
  const [facDate, setFacDate] = useState('Dec 24, 2026');

  const club = clubs.find((c) => c.id === OFFICER_PROFILE.assignedClubId) || clubs[0];
  const pendingRequests = joinRequests.filter((r) => r.clubId === club.id && r.status === 'Pending');
  const clubFacilities = facilityRequests.filter((f) => f.clubId === club.id).slice(0, 3);
  const clubEvents = events.filter((e) => e.clubId === club.id && e.status !== 'Cancelled');
  const officerLogs = activityLog.filter((a) => a.scope === 'officer').slice(0, 4);

  const handleFacilitySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitFacilityOnlyRequest(facVenue, facEquipment || 'Standard Room Setup', facDate);
    setFacilityModalOpen(false);
    setFacEquipment('');
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Club Header & Quick Actions */}
      <section className="bg-surface-container-lowest border border-outline-variant rounded-md p-6 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="font-headline text-[28px] leading-[36px] tracking-[-0.25px] font-bold text-on-surface">
              {club.name}
            </h1>
            <span
              role="status"
              className="inline-flex items-center px-3 py-1 rounded-full bg-success-container text-on-success-container font-label text-xs font-semibold"
            >
              {club.status}
            </span>
          </div>
          <p className="font-body text-sm text-on-surface-variant tabular-nums">
            {club.memberCount} Verified Members · {club.campus} · Chartered {club.charteredYear}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => navigate('event-management')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded bg-primary text-on-primary hover:bg-primary-hover transition-colors shadow-sm cursor-pointer whitespace-nowrap"
          >
            <PlusCircle className="w-[18px] h-[18px]" aria-hidden="true" />
            <span className="font-label text-sm font-semibold">Create Event</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('announcements-reports')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded bg-surface-container-lowest text-primary border border-outline-variant hover:bg-primary-container transition-colors cursor-pointer whitespace-nowrap"
          >
            <Megaphone className="w-[18px] h-[18px]" aria-hidden="true" />
            <span className="font-label text-sm font-semibold">Post Announcement</span>
          </button>
          <button
            type="button"
            onClick={() => setFacilityModalOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded bg-surface-container-lowest text-primary border border-outline-variant hover:bg-primary-container transition-colors cursor-pointer whitespace-nowrap"
          >
            <DoorOpen className="w-[18px] h-[18px]" aria-hidden="true" />
            <span className="font-label text-sm font-semibold">Request Facility/Equipment</span>
          </button>
        </div>
      </section>

      {/* Pending Membership Requests & Facility Requests Snapshot */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <section className="lg:col-span-2 bg-surface-container-lowest border border-outline-variant rounded-md p-6 shadow-sm flex flex-col gap-4">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-outline-variant">
            <h2 className="font-title text-lg font-semibold text-on-surface">Pending Membership Requests</h2>
            <span className="px-2.5 py-0.5 rounded-full bg-warning-container text-on-warning-container font-label text-xs font-semibold tabular-nums">
              {pendingRequests.length} Pending
            </span>
          </div>

          {pendingRequests.length === 0 ? (
            <div className="py-8 text-center text-sm text-on-surface-variant">
              All membership requests have been reviewed.
            </div>
          ) : (
            <div className="divide-y divide-outline-variant">
              {pendingRequests.map((req) => (
                <div
                  key={req.id}
                  className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex flex-col gap-0.5">
                    <span className="font-title text-base font-semibold text-on-surface">{req.studentName}</span>
                    <span className="font-body text-xs text-on-surface-variant tabular-nums">
                      {req.studentId} · {req.department} · {req.year}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => decideJoinRequest(req.id, true)}
                      className="px-3.5 py-1.5 rounded bg-primary text-on-primary hover:bg-primary-hover transition-colors font-label text-xs font-semibold cursor-pointer"
                    >
                      Approve
                    </button>
                    <button
                      type="button"
                      onClick={() => decideJoinRequest(req.id, false)}
                      className="px-3.5 py-1.5 rounded bg-error-container text-on-error-container hover:bg-error hover:text-on-error transition-colors font-label text-xs font-semibold cursor-pointer"
                    >
                      Reject
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Facility & Equipment Requests Snapshot */}
        <section className="bg-surface-container-lowest border border-outline-variant rounded-md p-6 shadow-sm flex flex-col justify-between gap-4">
          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-outline-variant">
              <h2 className="font-title text-base font-semibold text-on-surface">Facility Requests</h2>
              <button
                type="button"
                onClick={() => navigate('event-management')}
                className="font-label text-xs font-semibold text-primary hover:underline cursor-pointer"
              >
                View all
              </button>
            </div>
            <div className="flex flex-col gap-3">
              {clubFacilities.map((fac) => (
                <div
                  key={fac.id}
                  className="p-3 rounded bg-surface-container-low border border-outline-variant flex items-center justify-between gap-2"
                >
                  <div className="flex flex-col gap-0.5">
                    <span className="font-label text-xs font-semibold text-on-surface">{fac.venue}</span>
                    <span className="font-body text-xs text-on-surface-variant tabular-nums">
                      {fac.eventDate} · {fac.equipment}
                    </span>
                  </div>
                  <span
                    className={`px-2.5 py-0.5 rounded-full font-label text-xs font-semibold shrink-0 ${
                      fac.status === 'Approved'
                        ? 'bg-success-container text-on-success-container'
                        : fac.status === 'Pending Admin'
                        ? 'bg-warning-container text-on-warning-container'
                        : fac.status === 'Rejected'
                        ? 'bg-error-container text-on-error-container'
                        : 'bg-surface-container text-on-surface-variant'
                    }`}
                  >
                    {fac.status === 'Pending Admin' ? 'Pending' : fac.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setFacilityModalOpen(true)}
            className="w-full px-4 py-2 rounded bg-surface-container-lowest text-primary border border-outline-variant hover:bg-primary-container transition-colors font-label text-sm font-semibold cursor-pointer"
          >
            Request Facility / Room
          </button>
        </section>
      </div>

      {/* Event Management Widget */}
      <section className="bg-surface-container-lowest border border-outline-variant rounded-md p-6 shadow-sm flex flex-col gap-4">
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-outline-variant">
          <h2 className="font-title text-lg font-semibold text-on-surface">Event Management</h2>
          <button
            type="button"
            onClick={() => navigate('event-management')}
            className="font-label text-xs font-semibold text-primary hover:underline cursor-pointer"
          >
            Manage all events
          </button>
        </div>
        <div className="divide-y divide-outline-variant">
          {clubEvents.map((evt) => (
            <div
              key={evt.id}
              className="py-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3"
            >
              <div className="flex flex-col gap-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="font-title text-base font-semibold text-on-surface">{evt.title}</h3>
                  <span
                    className={`px-2.5 py-0.5 rounded-full font-label text-xs font-semibold ${
                      evt.status === 'Published'
                        ? 'bg-success-container text-on-success-container'
                        : evt.status === 'Pending Approval'
                        ? 'bg-warning-container text-on-warning-container'
                        : 'bg-error-container text-on-error-container'
                    }`}
                  >
                    {evt.status}
                  </span>
                </div>
                <p className="font-body text-xs text-on-surface-variant tabular-nums">
                  {evt.dateTimeLabel} · {evt.venue} · {evt.registeredCount} / {evt.maxCapacity} Registered
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => navigate('event-management')}
                  className="px-3.5 py-1.5 rounded bg-surface-container-lowest text-primary border border-outline-variant hover:bg-primary-container transition-colors font-label text-xs font-semibold cursor-pointer"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => navigate('attendance-qr')}
                  className="px-3.5 py-1.5 rounded bg-primary text-on-primary hover:bg-primary-hover transition-colors font-label text-xs font-semibold cursor-pointer"
                >
                  View Attendance
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Activity Log Feed */}
      <section className="bg-surface-container-lowest border border-outline-variant rounded-md p-6 shadow-sm flex flex-col gap-3">
        <h2 className="font-title text-lg font-semibold text-on-surface pb-2 border-b border-outline-variant">
          Activity Log
        </h2>
        <ul className="divide-y divide-outline-variant">
          {officerLogs.map((log) => (
            <li key={log.id} className="py-2.5 flex items-center justify-between gap-4">
              <span className="font-body text-sm text-on-surface">{log.action}</span>
              <span className="font-body text-xs text-on-surface-variant tabular-nums shrink-0">{log.timestamp}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* Quick Facility Request Modal */}
      {facilityModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-scrim/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="quick-fac-title"
        >
          <div className="bg-surface-container-lowest border border-outline-variant rounded-md shadow-xl max-w-md w-full p-6 flex flex-col gap-4">
            <div className="flex items-center justify-between pb-3 border-b border-outline-variant">
              <h2 id="quick-fac-title" className="font-headline text-lg font-semibold text-on-surface">
                Request Facility / Equipment
              </h2>
              <button
                type="button"
                onClick={() => setFacilityModalOpen(false)}
                className="p-1.5 rounded text-on-surface-variant hover:bg-surface-container-low cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleFacilitySubmit} className="flex flex-col gap-4">
              <label className="flex flex-col gap-1">
                <span className="font-label text-xs font-semibold text-on-surface">Venue / Room</span>
                <select
                  value={facVenue}
                  onChange={(e) => setFacVenue(e.target.value)}
                  className="rounded border border-outline-variant px-3 py-2 text-sm text-on-surface"
                >
                  <option>Nelson Mandela Hall (Sidist Kilo)</option>
                  <option>5 Kilo Lab 302 (Technology)</option>
                  <option>Eshetu Chole Hall (FBE Campus)</option>
                  <option>Ras Mekonnen Hall (Sidist Kilo)</option>
                </select>
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-xs font-semibold text-on-surface">Date</span>
                <input
                  type="text"
                  value={facDate}
                  onChange={(e) => setFacDate(e.target.value)}
                  className="rounded border border-outline-variant px-3 py-2 text-sm text-on-surface"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-xs font-semibold text-on-surface">Equipment Needed</span>
                <input
                  type="text"
                  required
                  value={facEquipment}
                  onChange={(e) => setFacEquipment(e.target.value)}
                  placeholder="e.g. 15 Sensor Kits, Projector, 2 Mics"
                  className="rounded border border-outline-variant px-3 py-2 text-sm text-on-surface"
                />
              </label>
              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setFacilityModalOpen(false)}
                  className="px-4 py-2 rounded border border-outline-variant text-sm font-semibold text-on-surface-variant cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded bg-primary text-on-primary text-sm font-semibold hover:bg-primary-hover cursor-pointer"
                >
                  Submit to Admin
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
