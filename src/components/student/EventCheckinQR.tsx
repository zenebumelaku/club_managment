import React, { useState } from 'react';
import { QrCode, ScanLine, CheckCircle2 } from 'lucide-react';
import { useUniSphere } from '../../context/UniSphereContext';

export const EventCheckinQR: React.FC = () => {
  const { studentProfile, attendance, events, checkInByCode } = useUniSphere();
  const [manualCode, setManualCode] = useState('AAU-TECH-2026');
  const [lastCheckedEventId, setLastCheckedEventId] = useState('evt-symposium');

  const myCheckins = attendance.filter(
    (a) => a.studentId === studentProfile.studentId && a.status === 'Checked In'
  );

  const activeConfirmation =
    myCheckins.find((c) => c.eventId === lastCheckedEventId) ||
    myCheckins[0] || {
      eventTitle: 'Annual AAU Tech & AI Symposium',
      clubName: 'AAU Robotics & AI Club',
      checkInTime: 'Dec 14, 2026 · 2:04 PM',
    };

  const matchedEvent = events.find((e) => e.title === activeConfirmation.eventTitle);

  const handleScan = (code: string) => {
    const res = checkInByCode(code);
    if (res.ok && res.eventTitle) {
      const ev = events.find((e) => e.title === res.eventTitle);
      if (ev) setLastCheckedEventId(ev.id);
    }
  };

  return (
    <div className="max-w-5xl w-full mx-auto flex flex-col gap-6">
      {/* Scanner + Confirmation Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* QR Scanner Card */}
        <section className="bg-surface-container-lowest border border-outline-variant rounded-md p-6 shadow-sm flex flex-col gap-5">
          <div className="flex flex-col gap-1">
            <h1 className="font-headline text-[22px] leading-[28px] font-semibold text-on-surface">
              Scan Event QR Code
            </h1>
            <p className="font-body text-sm text-on-surface-variant text-pretty">
              Point your camera at the event QR code displayed at the entrance to record your attendance.
            </p>
          </div>

          {/* Camera Viewfinder */}
          <div className="relative aspect-square max-w-xs w-full mx-auto rounded-md bg-on-surface flex flex-col items-center justify-center p-6 text-on-primary overflow-hidden">
            <div className="w-48 h-48 border-2 border-gold rounded-md flex flex-col items-center justify-center gap-2 bg-primary-hover/40">
              <QrCode className="w-12 h-12 text-gold" aria-hidden="true" />
              <span className="font-label text-xs font-semibold text-on-primary">Align Event QR Inside Frame</span>
            </div>
            <span className="mt-4 font-body text-xs text-primary-container">Camera Active · Back Lens</span>
          </div>

          <div className="flex flex-col gap-3">
            <button
              type="button"
              onClick={() => handleScan(manualCode)}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded bg-primary text-on-primary hover:bg-primary-hover transition-colors shadow-sm cursor-pointer"
            >
              <ScanLine className="w-[18px] h-[18px]" aria-hidden="true" />
              <span className="font-label text-sm font-semibold">Scan Event QR Code</span>
            </button>

            {/* Manual Code Fallback */}
            <div className="pt-3 border-t border-outline-variant flex flex-col gap-2">
              <span className="font-label text-xs font-semibold text-on-surface-variant">
                Or enter event check-in code
              </span>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={manualCode}
                  onChange={(e) => setManualCode(e.target.value)}
                  aria-label="Event check-in code"
                  className="flex-1 rounded border border-outline-variant bg-surface-container-lowest px-3 py-2 font-mono text-[13px] text-on-surface focus:border-primary focus:ring-2 focus:ring-primary-container focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => handleScan(manualCode)}
                  className="px-4 py-2 rounded bg-surface-container-lowest text-primary border border-outline-variant hover:bg-primary-container font-label text-sm font-semibold cursor-pointer"
                >
                  Check In
                </button>
              </div>
              <span className="text-xs text-on-surface-variant">
                Available codes: <span className="font-mono">AAU-TECH-2026</span>,{' '}
                <span className="font-mono">AAU-MUN-2026</span>, <span className="font-mono">AAU-GREEN-2026</span>
              </span>
            </div>
          </div>
        </section>

        {/* Check-in Confirmation Card */}
        <section className="bg-surface-container-lowest border-2 border-success rounded-md p-6 shadow-sm flex flex-col gap-5">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-full bg-success-container text-on-success-container flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-7 h-7" aria-hidden="true" />
            </div>
            <div className="flex flex-col gap-0.5">
              <span className="font-label text-xs font-semibold text-success">Attendance Recorded</span>
              <h2 className="font-headline text-[22px] leading-[28px] font-semibold text-on-surface">
                You are checked in!
              </h2>
            </div>
          </div>

          <div className="p-4 rounded bg-success-container/30 border border-outline-variant flex flex-col gap-2">
            <span className="font-label text-xs font-semibold text-on-surface-variant">Event Attended</span>
            <h3 className="font-title text-base font-semibold text-on-surface">{activeConfirmation.eventTitle}</h3>
            <p className="font-body text-xs text-on-surface-variant tabular-nums">
              {activeConfirmation.clubName} · {matchedEvent ? matchedEvent.venue : 'Nelson Mandela Hall'}
            </p>
          </div>

          <dl className="grid grid-cols-2 gap-4 pt-2 border-t border-outline-variant">
            <div className="flex flex-col gap-0.5">
              <dt className="font-label text-xs font-semibold text-on-surface-variant">Student Name</dt>
              <dd className="font-body text-sm text-on-surface">{studentProfile.name}</dd>
            </div>
            <div className="flex flex-col gap-0.5">
              <dt className="font-label text-xs font-semibold text-on-surface-variant">Student ID</dt>
              <dd className="font-mono text-[13px] text-on-surface tabular-nums">{studentProfile.studentId}</dd>
            </div>
            <div className="flex flex-col gap-0.5">
              <dt className="font-label text-xs font-semibold text-on-surface-variant">Check-in Time</dt>
              <dd className="font-body text-sm text-on-surface tabular-nums">{activeConfirmation.checkInTime}</dd>
            </div>
            <div className="flex flex-col gap-0.5">
              <dt className="font-label text-xs font-semibold text-on-surface-variant">Verification</dt>
              <dd className="font-label text-xs font-semibold text-success">QR Verified</dd>
            </div>
          </dl>
        </section>
      </div>

      {/* Recent Check-ins Table */}
      <section className="bg-surface-container-lowest border border-outline-variant rounded-md p-6 shadow-sm flex flex-col gap-4">
        <h2 className="font-title text-lg font-semibold text-on-surface pb-2 border-b border-outline-variant">
          My Recent Event Check-ins
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-surface-container-low border-b border-outline-variant">
              <tr>
                <th scope="col" className="px-4 py-2.5 font-label text-xs font-semibold text-on-surface-variant">
                  Event
                </th>
                <th scope="col" className="px-4 py-2.5 font-label text-xs font-semibold text-on-surface-variant">
                  Club
                </th>
                <th scope="col" className="px-4 py-2.5 font-label text-xs font-semibold text-on-surface-variant">
                  Checked In
                </th>
                <th scope="col" className="px-4 py-2.5 font-label text-xs font-semibold text-on-surface-variant">
                  Status
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant">
              {myCheckins.map((rec, idx) => (
                <tr key={rec.id} className={idx % 2 === 0 ? 'bg-surface-container-lowest' : 'bg-surface-container-low'}>
                  <td className="px-4 py-3 font-body text-sm text-on-surface">{rec.eventTitle}</td>
                  <td className="px-4 py-3 font-body text-sm text-on-surface-variant">{rec.clubName}</td>
                  <td className="px-4 py-3 font-body text-xs text-on-surface-variant tabular-nums">
                    {rec.checkInTime}
                  </td>
                  <td className="px-4 py-3">
                    <span className="px-2.5 py-0.5 rounded-full bg-success-container text-on-success-container font-label text-xs font-semibold">
                      Attended
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
