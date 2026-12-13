import React, { useState } from 'react';
import { Info, Search } from 'lucide-react';
import { useUniSphere } from '../../context/UniSphereContext';
import { OFFICER_PROFILE } from '../../data/seedData';

export const AttendanceQROfficer: React.FC = () => {
  const { events, attendance, manualCheckIn } = useUniSphere();
  const clubEvents = events.filter((e) => e.clubId === OFFICER_PROFILE.assignedClubId);
  const [selectedEventId, setSelectedEventId] = useState(clubEvents[0]?.id || 'evt-symposium');
  const [studentQuery, setStudentQuery] = useState('');

  const selectedEvent = clubEvents.find((e) => e.id === selectedEventId) || clubEvents[0];
  const eventRoster = attendance.filter((a) => a.eventId === selectedEvent?.id);
  const checkedInCount =
    (selectedEvent?.id === 'evt-symposium' ? 110 : 0) +
    eventRoster.filter((a) => a.status === 'Checked In').length;

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEvent) return;
    manualCheckIn(selectedEvent.id, studentQuery);
    setStudentQuery('');
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Event Selector Header */}
      <section className="bg-surface-container-lowest border border-outline-variant rounded-md p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="font-headline text-[28px] leading-[36px] tracking-[-0.25px] font-bold text-on-surface">
            Event Attendance &amp; Check-in QR
          </h1>
          <p className="font-body text-sm text-on-surface-variant">
            Display this QR code at the event entrance for students to scan and check in.
          </p>
        </div>
        <label className="flex flex-col gap-1 w-full md:w-80">
          <span className="font-label text-xs font-semibold text-on-surface-variant">Select Event</span>
          <select
            value={selectedEvent?.id}
            onChange={(e) => setSelectedEventId(e.target.value)}
            className="w-full rounded border border-outline-variant bg-surface-container-lowest px-3.5 py-2.5 text-sm text-on-surface focus:border-primary focus:ring-2 focus:ring-primary-container focus:outline-none"
          >
            {clubEvents.map((ev) => (
              <option key={ev.id} value={ev.id}>
                {ev.title}
              </option>
            ))}
          </select>
        </label>
      </section>

      {/* QR Display + Manual Check-in Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Large Event QR Code Display */}
        <section className="bg-surface-container-lowest border border-outline-variant rounded-md p-6 shadow-sm flex flex-col items-center text-center gap-4">
          <h2 className="font-title text-base font-semibold text-on-surface">Entrance Check-in QR</h2>
          <div className="p-4 rounded-md border-2 border-primary bg-surface-container-lowest">
            <svg
              width="180"
              height="180"
              viewBox="0 0 180 180"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              role="img"
              aria-label={`Event Check-in QR Code for ${selectedEvent?.title}`}
            >
              <rect width="180" height="180" fill="#FFFFFF" />
              <rect x="12" y="12" width="44" height="44" stroke="#004B87" strokeWidth="8" />
              <rect x="24" y="24" width="20" height="20" fill="#004B87" />
              <rect x="124" y="12" width="44" height="44" stroke="#004B87" strokeWidth="8" />
              <rect x="136" y="24" width="20" height="20" fill="#004B87" />
              <rect x="12" y="124" width="44" height="44" stroke="#004B87" strokeWidth="8" />
              <rect x="24" y="136" width="20" height="20" fill="#004B87" />
              <rect x="72" y="16" width="12" height="12" fill="#0B1C30" />
              <rect x="96" y="16" width="12" height="24" fill="#0B1C30" />
              <rect x="72" y="40" width="12" height="12" fill="#0B1C30" />
              <rect x="16" y="72" width="24" height="12" fill="#0B1C30" />
              <rect x="52" y="72" width="24" height="24" fill="#004B87" />
              <rect x="88" y="72" width="12" height="36" fill="#0B1C30" />
              <rect x="112" y="72" width="24" height="12" fill="#0B1C30" />
              <rect x="148" y="72" width="20" height="24" fill="#0B1C30" />
              <rect x="16" y="96" width="12" height="12" fill="#0B1C30" />
              <rect x="72" y="116" width="24" height="12" fill="#0B1C30" />
              <rect x="112" y="108" width="24" height="24" fill="#004B87" />
              <rect x="148" y="120" width="20" height="12" fill="#0B1C30" />
              <rect x="72" y="144" width="36" height="12" fill="#0B1C30" />
              <rect x="124" y="148" width="12" height="20" fill="#0B1C30" />
              <rect x="148" y="144" width="20" height="24" fill="#004B87" />
            </svg>
          </div>
          <div className="flex flex-col gap-1">
            <span className="font-mono text-[13px] text-primary tabular-nums">
              CODE: {selectedEvent?.checkInCode}
            </span>
            <span className="font-body text-xs text-on-surface-variant tabular-nums">
              {checkedInCount} / {selectedEvent?.registeredCount || 0} Registered Checked In
            </span>
          </div>
        </section>

        {/* Manual Check-in & Participants Table */}
        <section className="lg:col-span-2 bg-surface-container-lowest border border-outline-variant rounded-md p-6 shadow-sm flex flex-col gap-4">
          <form onSubmit={handleManualSubmit} className="flex flex-col gap-3 pb-4 border-b border-outline-variant">
            <h2 className="font-title text-lg font-semibold text-on-surface">Manual Check-in &amp; Roster</h2>
            <div className="flex flex-col sm:flex-row gap-3">
              <label className="relative flex-1 flex items-center">
                <Search
                  className="w-[18px] h-[18px] text-on-surface-variant absolute left-3 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={studentQuery}
                  onChange={(e) => setStudentQuery(e.target.value)}
                  placeholder="Enter Student ID (e.g. UGR/3398/15) or name..."
                  className="w-full rounded border border-outline-variant bg-surface-container-lowest pl-10 pr-3.5 py-2.5 text-sm text-on-surface focus:border-primary focus:ring-2 focus:ring-primary-container focus:outline-none"
                />
              </label>
              <button
                type="submit"
                className="px-5 py-2.5 rounded bg-primary text-on-primary hover:bg-primary-hover font-label text-sm font-semibold cursor-pointer shrink-0"
              >
                Record Attendance
              </button>
            </div>
            <div className="p-3 rounded bg-primary-container/60 border border-outline-variant flex items-center gap-2">
              <Info className="w-[18px] h-[18px] text-primary shrink-0" aria-hidden="true" />
              <span className="font-body text-xs text-on-primary-container">
                Duplicate prevention active: students already checked in via QR scan cannot be recorded twice.
              </span>
            </div>
          </form>

          {/* Registered Participants Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-surface-container-low border-b border-outline-variant">
                <tr>
                  <th scope="col" className="px-4 py-2.5 font-label text-xs font-semibold text-on-surface-variant">
                    Student
                  </th>
                  <th scope="col" className="px-4 py-2.5 font-label text-xs font-semibold text-on-surface-variant">
                    Student ID
                  </th>
                  <th scope="col" className="px-4 py-2.5 font-label text-xs font-semibold text-on-surface-variant">
                    Check-in Time
                  </th>
                  <th scope="col" className="px-4 py-2.5 font-label text-xs font-semibold text-on-surface-variant">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {eventRoster.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-4 py-6 text-center text-sm text-on-surface-variant">
                      No check-in records for this event yet.
                    </td>
                  </tr>
                ) : (
                  eventRoster.map((rec, idx) => (
                    <tr
                      key={rec.id}
                      className={idx % 2 === 0 ? 'bg-surface-container-lowest' : 'bg-surface-container-low'}
                    >
                      <td className="px-4 py-3 font-body text-sm text-on-surface">{rec.studentName}</td>
                      <td className="px-4 py-3 font-mono text-[13px] text-on-surface-variant tabular-nums">
                        {rec.studentId}
                      </td>
                      <td className="px-4 py-3 font-body text-xs text-on-surface-variant tabular-nums">
                        {rec.status === 'Checked In' ? `${rec.checkInTime} (${rec.method})` : '—'}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`px-2.5 py-0.5 rounded-full font-label text-xs font-semibold ${
                            rec.status === 'Checked In'
                              ? 'bg-success-container text-on-success-container'
                              : 'bg-surface-container text-on-surface-variant'
                          }`}
                        >
                          {rec.status}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
};
