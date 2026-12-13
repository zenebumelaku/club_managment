import React, { useState } from 'react';
import { Send, Upload } from 'lucide-react';
import { useUniSphere } from '../../context/UniSphereContext';
import { OFFICER_PROFILE } from '../../data/seedData';

export const AnnouncementsReportsOfficer: React.FC = () => {
  const { reports, events, publishAnnouncement, submitClubReport, notify } = useUniSphere();

  const [annTitle, setAnnTitle] = useState('');
  const [relatedEvent, setRelatedEvent] = useState('General Club Announcement');
  const [annMessage, setAnnMessage] = useState('');

  const [reportType, setReportType] = useState('Event Activity Report');
  const [periodOrEvent, setPeriodOrEvent] = useState('Q1 2026 (Oct – Dec)');
  const [selectedFileName, setSelectedFileName] = useState('');

  const clubEvents = events.filter((e) => e.clubId === OFFICER_PROFILE.assignedClubId);
  const clubReports = reports.filter((r) => r.clubId === OFFICER_PROFILE.assignedClubId);

  const handleAnnouncementSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!annTitle.trim() || !annMessage.trim()) return;
    publishAnnouncement({
      title: annTitle.trim(),
      relatedEvent,
      message: annMessage.trim(),
    });
    setAnnTitle('');
    setAnnMessage('');
  };

  const handleReportSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitClubReport({
      reportType,
      periodOrEvent,
      fileName: selectedFileName || `Robotics_Report_${Date.now()}.pdf`,
    });
    setSelectedFileName('');
  };

  const handleExport = (format: 'PDF' | 'Excel') => {
    const csvRows = [
      ['Report File', 'Type', 'Submitted On', 'Status'],
      ...clubReports.map((r) => [r.fileName, r.reportType, r.submittedOn, r.status]),
    ];
    if (format === 'Excel') {
      const csv = csvRows.map((row) => row.join(',')).join('\n');
      const blob = new Blob([csv], { type: 'text/csv' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'aau_robotics_reports.csv';
      a.click();
      URL.revokeObjectURL(url);
      notify('Exported club reports CSV for Excel.', 'success');
    } else {
      window.print();
    }
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Top Grid: Create Announcement + Submit Report to Admin */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        <section className="bg-surface-container-lowest border border-outline-variant rounded-md p-6 shadow-sm flex flex-col gap-4">
          <h1 className="font-title text-lg font-semibold text-on-surface pb-3 border-b border-outline-variant">
            Create Club Announcement
          </h1>
          <form onSubmit={handleAnnouncementSubmit} className="flex flex-col gap-4">
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-xs font-semibold text-on-surface">Announcement Title</span>
              <input
                type="text"
                required
                value={annTitle}
                onChange={(e) => setAnnTitle(e.target.value)}
                placeholder="e.g. Hardware Lab Hours Extended"
                className="w-full rounded border border-outline-variant bg-surface-container-lowest px-3.5 py-2.5 text-sm text-on-surface focus:border-primary focus:ring-2 focus:ring-primary-container focus:outline-none"
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="font-label text-xs font-semibold text-on-surface">Related Event (Optional)</span>
              <select
                value={relatedEvent}
                onChange={(e) => setRelatedEvent(e.target.value)}
                className="w-full rounded border border-outline-variant bg-surface-container-lowest px-3.5 py-2.5 text-sm text-on-surface focus:border-primary focus:ring-2 focus:ring-primary-container focus:outline-none"
              >
                <option>General Club Announcement</option>
                {clubEvents.map((ev) => (
                  <option key={ev.id}>{ev.title}</option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="font-label text-xs font-semibold text-on-surface">Message</span>
              <textarea
                rows={3}
                required
                value={annMessage}
                onChange={(e) => setAnnMessage(e.target.value)}
                placeholder="Write announcement for all club members..."
                className="w-full rounded border border-outline-variant bg-surface-container-lowest px-3.5 py-2.5 text-sm text-on-surface focus:border-primary focus:ring-2 focus:ring-primary-container focus:outline-none"
              />
            </label>

            <button
              type="submit"
              className="self-end px-5 py-2.5 rounded bg-primary text-on-primary hover:bg-primary-hover font-label text-sm font-semibold shadow-sm cursor-pointer"
            >
              Publish Announcement
            </button>
          </form>
        </section>

        {/* Import & Submit Report to Admin */}
        <section className="bg-surface-container-lowest border border-outline-variant rounded-md p-6 shadow-sm flex flex-col gap-4">
          <div className="flex items-center justify-between pb-3 border-b border-outline-variant">
            <h2 className="font-title text-lg font-semibold text-on-surface">Submit Report to Admin</h2>
            <span className="px-2.5 py-0.5 rounded-full bg-primary-container text-on-primary-container font-label text-xs font-semibold">
              Event / Quarterly
            </span>
          </div>

          <form onSubmit={handleReportSubmit} className="flex flex-col gap-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="flex flex-col gap-1.5">
                <span className="font-label text-xs font-semibold text-on-surface">Report Type</span>
                <select
                  value={reportType}
                  onChange={(e) => setReportType(e.target.value)}
                  className="w-full rounded border border-outline-variant bg-surface-container-lowest px-3.5 py-2.5 text-sm text-on-surface focus:border-primary focus:ring-2 focus:ring-primary-container focus:outline-none"
                >
                  <option>Event Activity Report</option>
                  <option>Quarterly Club Activity Report</option>
                  <option>Annual Club Summary</option>
                </select>
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="font-label text-xs font-semibold text-on-surface">Period or Event</span>
                <select
                  value={periodOrEvent}
                  onChange={(e) => setPeriodOrEvent(e.target.value)}
                  className="w-full rounded border border-outline-variant bg-surface-container-lowest px-3.5 py-2.5 text-sm text-on-surface focus:border-primary focus:ring-2 focus:ring-primary-container focus:outline-none"
                >
                  <option>Q1 2026 (Oct – Dec)</option>
                  {clubEvents.map((ev) => (
                    <option key={ev.id}>{ev.title}</option>
                  ))}
                </select>
              </label>
            </div>

            <label className="p-5 rounded-md border-2 border-dashed border-outline-variant bg-surface hover:border-primary transition-colors flex flex-col items-center text-center gap-1.5 cursor-pointer">
              <Upload className="w-7 h-7 text-primary" aria-hidden="true" />
              <span className="font-label text-sm font-semibold text-on-surface">
                {selectedFileName ? `Selected: ${selectedFileName}` : 'Import Report File for Admin Review'}
              </span>
              <span className="font-body text-xs text-on-surface-variant">
                Supports PDF, DOCX, or XLSX (max 15 MB)
              </span>
              <input
                type="file"
                accept=".pdf,.docx,.xlsx"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) setSelectedFileName(file.name);
                }}
              />
            </label>

            <button
              type="submit"
              className="self-end inline-flex items-center gap-2 px-5 py-2.5 rounded bg-primary text-on-primary hover:bg-primary-hover font-label text-sm font-semibold shadow-sm cursor-pointer"
            >
              <Send className="w-[18px] h-[18px]" aria-hidden="true" />
              Submit Report to Admin
            </button>
          </form>
        </section>
      </div>

      {/* Club Activity Summary & Export */}
      <section className="bg-surface-container-lowest border border-outline-variant rounded-md p-6 shadow-sm flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-3 border-b border-outline-variant">
          <h2 className="font-title text-lg font-semibold text-on-surface">
            Club Activity Metrics &amp; Submitted Reports
          </h2>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleExport('PDF')}
              className="px-3.5 py-2 rounded bg-surface-container-lowest text-primary border border-outline-variant hover:bg-primary-container font-label text-xs font-semibold cursor-pointer"
            >
              Export PDF
            </button>
            <button
              type="button"
              onClick={() => handleExport('Excel')}
              className="px-3.5 py-2 rounded bg-surface-container-lowest text-primary border border-outline-variant hover:bg-primary-container font-label text-xs font-semibold cursor-pointer"
            >
              Export Excel
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-4 rounded bg-surface-container-low border border-outline-variant flex flex-col gap-1">
            <span className="font-label text-xs font-semibold text-on-surface-variant">Events Hosted (2025/26)</span>
            <span className="font-headline text-[28px] leading-[36px] font-bold text-primary tabular-nums">11</span>
          </div>
          <div className="p-4 rounded bg-surface-container-low border border-outline-variant flex flex-col gap-1">
            <span className="font-label text-xs font-semibold text-on-surface-variant">Average Attendance Rate</span>
            <span className="font-headline text-[28px] leading-[36px] font-bold text-success tabular-nums">88.5%</span>
          </div>
          <div className="p-4 rounded bg-surface-container-low border border-outline-variant flex flex-col gap-1">
            <span className="font-label text-xs font-semibold text-on-surface-variant">
              Reports Submitted to Admin
            </span>
            <span className="font-headline text-[28px] leading-[36px] font-bold text-on-surface tabular-nums">
              {clubReports.length + 2}
            </span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-surface-container-low border-b border-outline-variant">
              <tr>
                <th scope="col" className="px-4 py-2.5 font-label text-xs font-semibold text-on-surface-variant">
                  Report File
                </th>
                <th scope="col" className="px-4 py-2.5 font-label text-xs font-semibold text-on-surface-variant">
                  Type
                </th>
                <th scope="col" className="px-4 py-2.5 font-label text-xs font-semibold text-on-surface-variant">
                  Submitted On
                </th>
                <th scope="col" className="px-4 py-2.5 font-label text-xs font-semibold text-on-surface-variant">
                  Admin Status
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant">
              {clubReports.map((rep, idx) => (
                <tr key={rep.id} className={idx % 2 === 0 ? 'bg-surface-container-lowest' : 'bg-surface-container-low'}>
                  <td className="px-4 py-3 font-body text-sm text-on-surface">{rep.fileName}</td>
                  <td className="px-4 py-3 font-body text-sm text-on-surface-variant">{rep.reportType}</td>
                  <td className="px-4 py-3 font-body text-xs text-on-surface-variant tabular-nums">{rep.submittedOn}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`px-2.5 py-0.5 rounded-full font-label text-xs font-semibold ${
                        rep.status === 'Pending Admin Review'
                          ? 'bg-warning-container text-on-warning-container'
                          : 'bg-success-container text-on-success-container'
                      }`}
                    >
                      {rep.status}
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
