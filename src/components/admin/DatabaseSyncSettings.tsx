import React, { useState } from 'react';
import { RefreshCw, CheckCircle2, Plus } from 'lucide-react';
import { useUniSphere } from '../../context/UniSphereContext';

export const DatabaseSyncSettings: React.FC = () => {
  const {
    syncWarnings,
    lastSyncedLabel,
    academicYear,
    resolveSyncWarning,
    runRegistrarSync,
    setAcademicYear,
    notify,
  } = useUniSphere();

  const [venues, setVenues] = useState<string[]>([
    'Nelson Mandela Hall',
    'Eshetu Chole Hall',
    'Ras Mekonnen Hall',
    '5 Kilo Lab 302',
    '4 Kilo Auditorium',
  ]);
  const [newVenue, setNewVenue] = useState('');
  const [categories, setCategories] = useState<string[]>([
    'Technology & Engineering',
    'Academic',
    'Volunteer',
    'Arts & Culture',
    'Sports',
  ]);
  const [newCategory, setNewCategory] = useState('');

  const unresolvedWarnings = syncWarnings.filter((w) => !w.resolved);

  const handleAddVenue = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newVenue.trim();
    if (!trimmed) return;
    if (!venues.includes(trimmed)) {
      setVenues((prev) => [...prev, trimmed]);
      notify(`Added managed venue: ${trimmed}`, 'success');
    }
    setNewVenue('');
  };

  const handleAddCategory = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newCategory.trim();
    if (!trimmed) return;
    if (!categories.includes(trimmed)) {
      setCategories((prev) => [...prev, trimmed]);
      notify(`Added club category: ${trimmed}`, 'success');
    }
    setNewCategory('');
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Registrar Sync Status Card */}
      <section className="bg-surface-container-lowest border border-outline-variant rounded-md p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="font-headline text-2xl sm:text-3xl font-bold text-on-surface">
              AAU Registrar Database Sync
            </h1>
            <span className="px-2.5 py-0.5 rounded-full bg-success-container text-on-success-container font-label text-xs font-semibold whitespace-nowrap">
              Connected
            </span>
          </div>
          <p className="text-sm text-on-surface-variant tabular-nums">
            Last synced: {lastSyncedLabel} · 18,420 student enrollment records verified.
          </p>
        </div>

        <button
          type="button"
          onClick={runRegistrarSync}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded bg-primary text-on-primary hover:bg-primary-hover font-label text-sm font-semibold shadow-sm cursor-pointer shrink-0 whitespace-nowrap transition-colors"
        >
          <RefreshCw className="w-4 h-4" aria-hidden="true" />
          <span>Sync Now</span>
        </button>
      </section>

      {/* Mismatch Warnings Table */}
      <section className="bg-surface-container-lowest border border-outline-variant rounded-md p-6 shadow-sm flex flex-col gap-4">
        <div className="flex items-center justify-between pb-2 border-b border-outline-variant">
          <h2 className="font-title text-lg font-semibold text-on-surface tabular-nums">
            Enrollment Mismatch Warnings ({unresolvedWarnings.length})
          </h2>
          {unresolvedWarnings.length === 0 && (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-success">
              <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
              <span>All Synced</span>
            </span>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-surface-container-low border-b border-outline-variant">
              <tr>
                <th scope="col" className="px-4 py-2.5 font-label text-xs font-semibold text-on-surface-variant">
                  Student ID
                </th>
                <th scope="col" className="px-4 py-2.5 font-label text-xs font-semibold text-on-surface-variant">
                  Issue Description
                </th>
                <th
                  scope="col"
                  className="px-4 py-2.5 font-label text-xs font-semibold text-on-surface-variant text-right"
                >
                  Action
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant">
              {syncWarnings.map((warn, idx) => (
                <tr
                  key={warn.id}
                  className={idx % 2 === 0 ? 'bg-surface-container-lowest' : 'bg-surface-container-low'}
                >
                  <td className="px-4 py-3 font-mono text-xs font-medium text-on-surface tabular-nums whitespace-nowrap">
                    {warn.studentId}
                  </td>
                  <td className="px-4 py-3 text-sm text-on-surface-variant">{warn.issue}</td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    {warn.resolved ? (
                      <span className="px-2.5 py-0.5 rounded-full bg-success-container text-on-success-container font-label text-xs font-semibold">
                        Resolved
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => resolveSyncWarning(warn.id)}
                        className={`px-3 py-1 rounded font-label text-xs font-semibold cursor-pointer whitespace-nowrap transition-colors ${
                          warn.actionLabel === 'Deactivate'
                            ? 'bg-error-container text-on-error-container hover:bg-error hover:text-on-error'
                            : 'bg-primary text-on-primary hover:bg-primary-hover'
                        }`}
                      >
                        {warn.actionLabel}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* System Configuration Settings */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-surface-container-lowest border border-outline-variant rounded-md p-6 shadow-sm flex flex-col gap-4">
          <h2 className="font-title text-lg font-semibold text-on-surface pb-2 border-b border-outline-variant">
            Academic Year &amp; Membership Types
          </h2>
          <label className="flex flex-col gap-1.5">
            <span className="font-label text-xs font-semibold text-on-surface">Active Academic Year</span>
            <select
              value={academicYear}
              onChange={(e) => setAcademicYear(e.target.value)}
              className="rounded border border-outline-variant bg-surface-container-lowest px-3.5 py-2.5 text-sm text-on-surface"
            >
              <option value="2025/26 Academic Year (Semester II)">
                2025/26 Academic Year (Semester II)
              </option>
              <option value="2026/27 Academic Year (Upcoming)">
                2026/27 Academic Year (Upcoming)
              </option>
            </select>
          </label>
          <div className="flex flex-col gap-2">
            <span className="font-label text-xs font-semibold text-on-surface">Membership Types</span>
            <div className="flex flex-wrap gap-2">
              <span className="px-3 py-1 rounded-full bg-primary-container text-on-primary-container font-label text-xs font-semibold">
                Regular Member
              </span>
              <span className="px-3 py-1 rounded-full bg-secondary-container text-on-secondary-container border border-gold font-label text-xs font-semibold">
                Executive Officer
              </span>
              <span className="px-3 py-1 rounded-full bg-surface-container-low text-on-surface-variant font-label text-xs font-semibold">
                Faculty Advisor
              </span>
            </div>
          </div>
        </div>

        <div className="bg-surface-container-lowest border border-outline-variant rounded-md p-6 shadow-sm flex flex-col gap-4">
          <h2 className="font-title text-lg font-semibold text-on-surface pb-2 border-b border-outline-variant">
            Campus Venues &amp; Club Categories
          </h2>

          <div className="flex flex-col gap-2">
            <span className="font-label text-xs font-semibold text-on-surface">Managed Campus Venues</span>
            <p className="text-xs text-on-surface-variant">{venues.join(', ')}</p>
            <form onSubmit={handleAddVenue} className="flex gap-2 mt-1">
              <input
                type="text"
                value={newVenue}
                onChange={(e) => setNewVenue(e.target.value)}
                placeholder="Add AAU campus hall..."
                className="flex-1 rounded border border-outline-variant bg-surface-container-lowest px-3 py-1.5 text-xs text-on-surface"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-surface-container-low text-primary border border-outline-variant hover:bg-primary-container font-label text-xs font-semibold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Add</span>
              </button>
            </form>
          </div>

          <div className="flex flex-col gap-2 pt-2 border-t border-outline-variant">
            <span className="font-label text-xs font-semibold text-on-surface">Club Categories</span>
            <p className="text-xs text-on-surface-variant">{categories.join(', ')}</p>
            <form onSubmit={handleAddCategory} className="flex gap-2 mt-1">
              <input
                type="text"
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                placeholder="Add official category..."
                className="flex-1 rounded border border-outline-variant bg-surface-container-lowest px-3 py-1.5 text-xs text-on-surface"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-surface-container-low text-primary border border-outline-variant hover:bg-primary-container font-label text-xs font-semibold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Add</span>
              </button>
            </form>
          </div>
        </div>
      </section>
    </div>
  );
};
