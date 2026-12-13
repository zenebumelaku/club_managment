import React, { useMemo, useState } from 'react';
import { Download, Eye, FileText, X, CheckCircle2 } from 'lucide-react';
import { useUniSphere } from '../../context/UniSphereContext';
import { ClubReport } from '../../types/unisphere';

export const ReportsAnalyticsAdmin: React.FC = () => {
  const { clubs, reports, events, attendance, markReportReviewed, notify } = useUniSphere();

  const [dateRange, setDateRange] = useState('2025/26 Semester II');
  const [selectedClub, setSelectedClub] = useState('All 48 Chartered Clubs');
  const [selectedCategory, setSelectedCategory] = useState('All Categories');
  const [previewReport, setPreviewReport] = useState<ClubReport | null>(null);

  const filteredReports = useMemo(() => {
    return reports.filter((rep) => {
      if (selectedClub !== 'All 48 Chartered Clubs' && rep.clubName !== selectedClub) {
        return false;
      }
      if (selectedCategory !== 'All Categories') {
        const club = clubs.find((c) => c.id === rep.clubId || c.name === rep.clubName);
        if (club && club.category !== selectedCategory) return false;
      }
      return true;
    });
  }, [reports, selectedClub, selectedCategory, clubs]);

  const metrics = useMemo(() => {
    const scale =
      dateRange === 'Full Academic Year' ? 1.8 : dateRange === '2025/26 Semester I' ? 0.9 : 1;
    const clubFactor = selectedClub === 'All 48 Chartered Clubs' ? 1 : 0.14;
    const categoryFactor = selectedCategory === 'All Categories' ? 1 : 0.35;

    const totalEvents = Math.max(
      events.length,
      Math.round(124 * scale * clubFactor * categoryFactor)
    );
    const totalCheckins = Math.max(
      attendance.filter((a) => a.status === 'Checked In').length,
      Math.round(9410 * scale * clubFactor * categoryFactor)
    );
    const totalReports = Math.max(
      filteredReports.length,
      Math.round(38 * scale * clubFactor * categoryFactor)
    );
    const pendingReviewCount = filteredReports.filter(
      (r) => r.status === 'Pending Admin Review'
    ).length;

    return { totalEvents, totalCheckins, totalReports, pendingReviewCount };
  }, [dateRange, selectedClub, selectedCategory, events.length, attendance, filteredReports]);

  const handleExportPdf = () => {
    notify('Preparing printable University Reports & Analytics summary...', 'info');
    window.print();
  };

  const handleExportExcel = () => {
    const header = ['Club', 'Report Title', 'Type', 'Period / Event', 'Submitted On', 'Status'];
    const rows = filteredReports.map((r) => [
      `"${r.clubName.replace(/"/g, '""')}"`,
      `"${r.fileName.replace(/"/g, '""')}"`,
      `"${r.reportType.replace(/"/g, '""')}"`,
      `"${r.periodOrEvent.replace(/"/g, '""')}"`,
      `"${r.submittedOn}"`,
      `"${r.status}"`,
    ]);
    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'AAU_UniSphere_Club_Reports.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    notify('Exported filtered club reports to CSV/Excel.', 'success');
  };

  const handleDownloadSingleReport = (report: ClubReport) => {
    const content = [
      'ADDIS ABABA UNIVERSITY — UNISPHERE CLUB REPORT',
      '================================================',
      `Club: ${report.clubName}`,
      `Report Title: ${report.fileName}`,
      `Type: ${report.reportType}`,
      `Period / Event: ${report.periodOrEvent}`,
      `Submitted On: ${report.submittedOn}`,
      `Review Status: ${report.status}`,
      '',
      'Executive Summary:',
      report.summary,
    ].join('\n');
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${report.fileName.replace(/\.[^.]+$/, '')}_summary.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    notify(`Downloaded ${report.fileName}.`, 'success');
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Filter Bar & Export */}
      <section className="bg-surface-container-lowest border border-outline-variant rounded-md p-6 shadow-sm flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex flex-col gap-1">
            <h1 className="font-headline text-2xl sm:text-3xl font-bold text-on-surface">
              University Reports &amp; Analytics
            </h1>
            <p className="text-sm text-on-surface-variant">
              Analyze club participation across AAU and review or download submitted club activity reports.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleExportPdf}
              className="px-4 py-2 rounded bg-surface-container-lowest text-primary border border-outline-variant hover:bg-primary-container font-label text-xs font-semibold cursor-pointer whitespace-nowrap transition-colors"
            >
              Export PDF
            </button>
            <button
              type="button"
              onClick={handleExportExcel}
              className="px-4 py-2 rounded bg-primary text-on-primary hover:bg-primary-hover font-label text-xs font-semibold cursor-pointer whitespace-nowrap transition-colors"
            >
              Export Excel
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-3 border-t border-outline-variant">
          <label className="flex flex-col gap-1">
            <span className="font-label text-xs font-semibold text-on-surface-variant">Date Range</span>
            <select
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value)}
              className="rounded border border-outline-variant bg-surface-container-lowest px-3 py-2 text-sm text-on-surface"
            >
              <option>2025/26 Semester II</option>
              <option>2025/26 Semester I</option>
              <option>Full Academic Year</option>
            </select>
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label text-xs font-semibold text-on-surface-variant">Club</span>
            <select
              value={selectedClub}
              onChange={(e) => setSelectedClub(e.target.value)}
              className="rounded border border-outline-variant bg-surface-container-lowest px-3 py-2 text-sm text-on-surface"
            >
              <option>All 48 Chartered Clubs</option>
              {clubs.map((c) => (
                <option key={c.id} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label text-xs font-semibold text-on-surface-variant">Event Category</span>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="rounded border border-outline-variant bg-surface-container-lowest px-3 py-2 text-sm text-on-surface"
            >
              <option>All Categories</option>
              <option>Technology</option>
              <option>Academic</option>
              <option>Volunteer</option>
              <option>Arts &amp; Culture</option>
              <option>Sports</option>
            </select>
          </label>
        </div>
      </section>

      {/* Participation & Attendance Analytics Cards */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <article className="bg-surface-container-lowest border border-outline-variant rounded-md p-5 shadow-sm flex flex-col gap-2">
          <span className="font-label text-xs font-semibold text-on-surface-variant">Total Events Held</span>
          <span className="font-headline text-3xl font-bold text-primary tabular-nums">
            {metrics.totalEvents}
          </span>
          <div className="w-full h-2 rounded-full bg-surface-container-low overflow-hidden">
            <div className="h-full bg-primary w-4/5" />
          </div>
          <span className="text-xs text-on-surface-variant">80% of annual target</span>
        </article>

        <article className="bg-surface-container-lowest border border-outline-variant rounded-md p-5 shadow-sm flex flex-col gap-2">
          <span className="font-label text-xs font-semibold text-on-surface-variant">
            Total Event Check-ins
          </span>
          <span className="font-headline text-3xl font-bold text-on-surface tabular-nums">
            {metrics.totalCheckins.toLocaleString()}
          </span>
          <div className="w-full h-2 rounded-full bg-surface-container-low overflow-hidden">
            <div className="h-full bg-success w-11/12" />
          </div>
          <span className="text-xs text-success font-medium">86.4% QR attendance rate</span>
        </article>

        <article className="bg-surface-container-lowest border border-outline-variant rounded-md p-5 shadow-sm flex flex-col gap-2">
          <span className="font-label text-xs font-semibold text-on-surface-variant">
            Submitted Club Reports
          </span>
          <span className="font-headline text-3xl font-bold text-on-surface tabular-nums">
            {metrics.totalReports}
          </span>
          <div className="w-full h-2 rounded-full bg-surface-container-low overflow-hidden">
            <div className="h-full bg-gold w-3/4" />
          </div>
          <span className="text-xs text-on-surface-variant tabular-nums">
            {metrics.pendingReviewCount} awaiting admin review in current view
          </span>
        </article>
      </section>

      {/* Submitted Club Reports & History */}
      <section className="bg-surface-container-lowest border border-outline-variant rounded-md p-6 shadow-sm flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-outline-variant">
          <h2 className="font-title text-lg font-semibold text-on-surface">
            Submitted Club Reports &amp; History
          </h2>
          <span className="text-xs text-on-surface-variant">
            Event &amp; Quarterly Reports from Club Officers
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-surface-container-low border-b border-outline-variant">
              <tr>
                <th scope="col" className="px-4 py-3 font-label text-xs font-semibold text-on-surface-variant">
                  Club
                </th>
                <th scope="col" className="px-4 py-3 font-label text-xs font-semibold text-on-surface-variant">
                  Report Title / File
                </th>
                <th scope="col" className="px-4 py-3 font-label text-xs font-semibold text-on-surface-variant">
                  Type
                </th>
                <th scope="col" className="px-4 py-3 font-label text-xs font-semibold text-on-surface-variant">
                  Submitted
                </th>
                <th scope="col" className="px-4 py-3 font-label text-xs font-semibold text-on-surface-variant">
                  Status
                </th>
                <th
                  scope="col"
                  className="px-4 py-3 font-label text-xs font-semibold text-on-surface-variant text-right"
                >
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant">
              {filteredReports.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-sm text-on-surface-variant">
                    No club reports match the selected filters.
                  </td>
                </tr>
              ) : (
                filteredReports.map((rep, idx) => {
                  const isReviewed = rep.status === 'Reviewed by Admin';
                  return (
                    <tr
                      key={rep.id}
                      className={idx % 2 === 0 ? 'bg-surface-container-lowest' : 'bg-surface-container-low'}
                    >
                      <td className="px-4 py-3 font-label text-xs font-semibold text-on-surface whitespace-nowrap">
                        {rep.clubName}
                      </td>
                      <td className="px-4 py-3 text-sm text-on-surface font-mono">{rep.fileName}</td>
                      <td className="px-4 py-3 text-xs text-on-surface-variant whitespace-nowrap">
                        {rep.reportType}
                      </td>
                      <td className="px-4 py-3 text-xs text-on-surface-variant tabular-nums whitespace-nowrap">
                        {rep.submittedOn}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span
                          className={`px-2.5 py-0.5 rounded-full font-label text-xs font-semibold whitespace-nowrap ${
                            isReviewed
                              ? 'bg-success-container text-on-success-container'
                              : 'bg-warning-container text-on-warning-container'
                          }`}
                        >
                          {isReviewed ? 'Reviewed' : 'Pending Review'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setPreviewReport(rep)}
                            className="inline-flex items-center gap-1 px-3 py-1 rounded bg-surface-container-lowest text-primary border border-outline-variant hover:bg-primary-container font-label text-xs font-semibold cursor-pointer whitespace-nowrap"
                          >
                            <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>View</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDownloadSingleReport(rep)}
                            className="inline-flex items-center gap-1 px-3 py-1 rounded bg-primary text-on-primary hover:bg-primary-hover font-label text-xs font-semibold cursor-pointer whitespace-nowrap"
                          >
                            <Download className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Download</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Report Viewer Modal */}
      {previewReport && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="report-preview-title"
          className="fixed inset-0 z-50 bg-scrim/50 flex items-center justify-center p-4"
        >
          <div className="bg-surface-container-lowest border border-outline-variant rounded-md shadow-xl max-w-lg w-full p-6 flex flex-col gap-4">
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-outline-variant">
              <div className="flex items-start gap-2.5">
                <FileText className="w-5 h-5 text-primary shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <h3 id="report-preview-title" className="font-title text-base font-semibold text-on-surface">
                    {previewReport.fileName}
                  </h3>
                  <p className="text-xs text-on-surface-variant">
                    {previewReport.clubName} · {previewReport.reportType}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPreviewReport(null)}
                aria-label="Close report preview"
                className="p-1 rounded text-on-surface-variant hover:bg-surface-container-low cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs bg-surface-container-low p-3 rounded border border-outline-variant">
              <div>
                <span className="font-semibold text-on-surface-variant block">Period / Event</span>
                <span className="text-on-surface">{previewReport.periodOrEvent}</span>
              </div>
              <div>
                <span className="font-semibold text-on-surface-variant block">Submitted On</span>
                <span className="text-on-surface tabular-nums">{previewReport.submittedOn}</span>
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <span className="font-label text-xs font-semibold text-on-surface">Report Executive Summary</span>
              <p className="text-sm text-on-surface-variant leading-relaxed">{previewReport.summary}</p>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 pt-3 border-t border-outline-variant">
              {previewReport.status !== 'Reviewed by Admin' && (
                <button
                  type="button"
                  onClick={() => {
                    markReportReviewed(previewReport.id);
                    setPreviewReport({ ...previewReport, status: 'Reviewed by Admin' });
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-success text-on-success hover:opacity-90 font-label text-xs font-semibold cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                  <span>Mark as Reviewed</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => handleDownloadSingleReport(previewReport)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-primary text-on-primary hover:bg-primary-hover font-label text-xs font-semibold cursor-pointer"
              >
                <Download className="w-4 h-4" aria-hidden="true" />
                <span>Download File</span>
              </button>
              <button
                type="button"
                onClick={() => setPreviewReport(null)}
                className="px-4 py-2 rounded border border-outline-variant text-on-surface-variant hover:bg-surface-container-low font-label text-xs font-semibold cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
