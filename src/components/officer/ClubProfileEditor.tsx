import React, { useState } from 'react';
import { FileText, Upload, X } from 'lucide-react';
import { useUniSphere } from '../../context/UniSphereContext';
import { OFFICER_PROFILE } from '../../data/seedData';
import { ClubCategory } from '../../types/unisphere';
import { ClubIcon } from '../ClubIcon';

export const ClubProfileEditor: React.FC = () => {
  const { clubs, updateClubProfile, addExecutiveOfficer, removeExecutiveOfficer, notify } = useUniSphere();
  const club = clubs.find((c) => c.id === OFFICER_PROFILE.assignedClubId) || clubs[0];

  const [name, setName] = useState(club.name);
  const [category, setCategory] = useState<ClubCategory>(club.category);
  const [description, setDescription] = useState(club.description);
  const [telegramUrl, setTelegramUrl] = useState(club.telegramUrl);
  const [email, setEmail] = useState(club.email);
  const [constitutionFile, setConstitutionFile] = useState(club.constitutionFile);

  const [previewOpen, setPreviewOpen] = useState(false);
  const [addOfficerOpen, setAddOfficerOpen] = useState(false);
  const [offName, setOffName] = useState('');
  const [offRole, setOffRole] = useState('Secretary');
  const [offId, setOffId] = useState('');

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateClubProfile(club.id, {
      name,
      category,
      description,
      telegramUrl,
      email,
      constitutionFile,
    });
  };

  const handleAddOfficer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!offName.trim() || !offId.trim()) return;
    addExecutiveOfficer(club.id, {
      name: offName.trim(),
      role: offRole.trim(),
      studentId: offId.trim().toUpperCase(),
    });
    setOffName('');
    setOffId('');
    setAddOfficerOpen(false);
  };

  return (
    <div className="max-w-5xl w-full mx-auto flex flex-col gap-6">
      {/* Header & Actions */}
      <section className="bg-surface-container-lowest border border-outline-variant rounded-md p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="font-headline text-[28px] leading-[36px] tracking-[-0.25px] font-bold text-on-surface">
            Edit Club Profile
          </h1>
          <p className="font-body text-sm text-on-surface-variant">
            Update your club&apos;s public directory details, leadership roster, and governing constitution.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setPreviewOpen(true)}
            className="px-4 py-2.5 rounded bg-surface-container-lowest text-primary border border-outline-variant hover:bg-primary-container font-label text-sm font-semibold cursor-pointer"
          >
            Preview Profile
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="px-5 py-2.5 rounded bg-primary text-on-primary hover:bg-primary-hover font-label text-sm font-semibold shadow-sm cursor-pointer"
          >
            Save Changes
          </button>
        </div>
      </section>

      <form onSubmit={handleSave} className="flex flex-col gap-6">
        <section className="bg-surface-container-lowest border border-outline-variant rounded-md p-6 shadow-sm flex flex-col gap-5">
          <h2 className="font-title text-lg font-semibold text-on-surface pb-3 border-b border-outline-variant">
            Basic Information
          </h2>

          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
            <div className="w-16 h-16 rounded-md bg-primary-container text-on-primary-container flex items-center justify-center shrink-0">
              <ClubIcon iconName={club.iconName} className="w-8 h-8" />
            </div>
            <div className="flex flex-col gap-1.5">
              <span className="font-label text-xs font-semibold text-on-surface">Club Logo</span>
              <div className="flex items-center gap-3">
                <label className="px-3.5 py-2 rounded bg-surface-container-lowest text-primary border border-outline-variant hover:bg-primary-container font-label text-xs font-semibold cursor-pointer">
                  Upload New Logo
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) notify(`Logo "${file.name}" selected for club profile.`, 'success');
                    }}
                  />
                </label>
                <span className="font-body text-xs text-on-surface-variant">PNG or JPG, max 2 MB</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-xs font-semibold text-on-surface">Club Name</span>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded border border-outline-variant bg-surface-container-lowest px-3.5 py-2.5 text-sm text-on-surface focus:border-primary focus:ring-2 focus:ring-primary-container focus:outline-none"
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="font-label text-xs font-semibold text-on-surface">Category</span>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ClubCategory)}
                className="w-full rounded border border-outline-variant bg-surface-container-lowest px-3.5 py-2.5 text-sm text-on-surface focus:border-primary focus:ring-2 focus:ring-primary-container focus:outline-none"
              >
                <option value="Technology">Technology</option>
                <option value="Academic">Academic</option>
                <option value="Volunteer">Volunteer</option>
                <option value="Arts & Culture">Arts &amp; Culture</option>
                <option value="Sports">Sports</option>
              </select>
            </label>
          </div>

          <label className="flex flex-col gap-1.5">
            <span className="font-label text-xs font-semibold text-on-surface">Club Description</span>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded border border-outline-variant bg-surface-container-lowest px-3.5 py-2.5 text-sm text-on-surface focus:border-primary focus:ring-2 focus:ring-primary-container focus:outline-none"
            />
          </label>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-xs font-semibold text-on-surface">Telegram Channel</span>
              <input
                type="url"
                value={telegramUrl}
                onChange={(e) => setTelegramUrl(e.target.value)}
                className="w-full rounded border border-outline-variant bg-surface-container-lowest px-3.5 py-2.5 text-sm text-on-surface focus:border-primary focus:ring-2 focus:ring-primary-container focus:outline-none"
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-xs font-semibold text-on-surface">Official Club Email</span>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded border border-outline-variant bg-surface-container-lowest px-3.5 py-2.5 text-sm text-on-surface focus:border-primary focus:ring-2 focus:ring-primary-container focus:outline-none"
              />
            </label>
          </div>
        </section>

        {/* Officers Roster & Governance Documents */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <section className="bg-surface-container-lowest border border-outline-variant rounded-md p-6 shadow-sm flex flex-col gap-4">
            <div className="flex items-center justify-between pb-3 border-b border-outline-variant">
              <h2 className="font-title text-lg font-semibold text-on-surface">Executive Officers</h2>
              <button
                type="button"
                onClick={() => setAddOfficerOpen(true)}
                className="font-label text-xs font-semibold text-primary hover:underline cursor-pointer"
              >
                + Add Officer
              </button>
            </div>
            <ul className="divide-y divide-outline-variant">
              {club.officers.map((off) => (
                <li key={off.id} className="py-3 flex items-center justify-between gap-2">
                  <div className="flex flex-col">
                    <span className="font-label text-xs font-semibold text-on-surface">{off.name}</span>
                    <span className="font-body text-xs text-on-surface-variant tabular-nums">
                      {off.role} · {off.studentId}
                    </span>
                  </div>
                  {off.isPrimary ? (
                    <span className="px-2.5 py-0.5 rounded-full bg-secondary-container text-on-secondary-container border border-gold font-label text-xs font-semibold">
                      Primary
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => removeExecutiveOfficer(club.id, off.id)}
                      className="font-label text-xs font-semibold text-error hover:underline cursor-pointer"
                    >
                      Remove
                    </button>
                  )}
                </li>
              ))}
            </ul>
          </section>

          <section className="bg-surface-container-lowest border border-outline-variant rounded-md p-6 shadow-sm flex flex-col gap-4">
            <h2 className="font-title text-lg font-semibold text-on-surface pb-3 border-b border-outline-variant">
              Constitution &amp; Required Documents
            </h2>
            <label className="p-6 rounded-md border-2 border-dashed border-outline-variant bg-surface hover:border-primary transition-colors flex flex-col items-center text-center gap-2 cursor-pointer">
              <Upload className="w-8 h-8 text-primary" aria-hidden="true" />
              <span className="font-label text-sm font-semibold text-on-surface">
                Upload Updated Constitution or Charter
              </span>
              <span className="font-body text-xs text-on-surface-variant">PDF only, max 10 MB</span>
              <input
                type="file"
                accept=".pdf"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    setConstitutionFile(file.name);
                    notify(`Uploaded "${file.name}".`, 'success');
                  }
                }}
              />
            </label>
            <div className="p-3 rounded bg-surface-container-low border border-outline-variant flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <FileText className="w-5 h-5 text-primary shrink-0" aria-hidden="true" />
                <div className="flex flex-col">
                  <span className="font-label text-xs font-semibold text-on-surface">{constitutionFile}</span>
                  <span className="font-body text-xs text-success">Verified by Dean of Students</span>
                </div>
              </div>
            </div>
          </section>
        </div>
      </form>

      {/* Preview Profile Modal */}
      {previewOpen && (
        <div
          className="fixed inset-0 z-50 bg-scrim/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="preview-club-title"
        >
          <div className="bg-surface-container-lowest border border-outline-variant rounded-md shadow-xl max-w-md w-full p-6 flex flex-col gap-4">
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-outline-variant">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-md bg-primary-container text-on-primary-container flex items-center justify-center">
                  <ClubIcon iconName={club.iconName} className="w-6 h-6" />
                </div>
                <div>
                  <h3 id="preview-club-title" className="font-headline text-lg font-semibold text-on-surface">
                    {name}
                  </h3>
                  <span className="text-xs text-on-surface-variant">
                    {club.campus} · {club.memberCount} Members
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPreviewOpen(false)}
                className="p-1.5 rounded text-on-surface-variant hover:bg-surface-container-low cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <span className="self-start px-2.5 py-0.5 rounded-full bg-primary-container text-on-primary-container font-label text-xs font-semibold">
              {category}
            </span>
            <p className="text-sm text-on-surface-variant">{description}</p>
            <div className="text-xs text-on-surface-variant border-t border-outline-variant pt-3 flex flex-col gap-1">
              <span>Email: {email}</span>
              <span>Telegram: {telegramUrl}</span>
            </div>
            <button
              type="button"
              onClick={() => setPreviewOpen(false)}
              className="mt-1 px-4 py-2 rounded bg-primary text-on-primary text-sm font-semibold cursor-pointer"
            >
              Close Preview
            </button>
          </div>
        </div>
      )}

      {/* Add Officer Modal */}
      {addOfficerOpen && (
        <div
          className="fixed inset-0 z-50 bg-scrim/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-officer-title"
        >
          <div className="bg-surface-container-lowest border border-outline-variant rounded-md shadow-xl max-w-md w-full p-6 flex flex-col gap-4">
            <div className="flex items-center justify-between pb-3 border-b border-outline-variant">
              <h3 id="add-officer-title" className="font-headline text-lg font-semibold text-on-surface">
                Add Executive Officer
              </h3>
              <button
                type="button"
                onClick={() => setAddOfficerOpen(false)}
                className="p-1.5 rounded text-on-surface-variant hover:bg-surface-container-low cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleAddOfficer} className="flex flex-col gap-4">
              <label className="flex flex-col gap-1">
                <span className="font-label text-xs font-semibold text-on-surface">Student Name</span>
                <input
                  type="text"
                  required
                  value={offName}
                  onChange={(e) => setOffName(e.target.value)}
                  placeholder="e.g. Samuel Tesfaye"
                  className="rounded border border-outline-variant px-3 py-2 text-sm text-on-surface"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-xs font-semibold text-on-surface">Student ID</span>
                <input
                  type="text"
                  required
                  value={offId}
                  onChange={(e) => setOffId(e.target.value)}
                  placeholder="e.g. UGR/5120/15"
                  className="rounded border border-outline-variant px-3 py-2 text-sm text-on-surface font-mono"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-xs font-semibold text-on-surface">Executive Role</span>
                <input
                  type="text"
                  required
                  value={offRole}
                  onChange={(e) => setOffRole(e.target.value)}
                  className="rounded border border-outline-variant px-3 py-2 text-sm text-on-surface"
                />
              </label>
              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAddOfficerOpen(false)}
                  className="px-4 py-2 rounded border border-outline-variant text-sm font-semibold text-on-surface-variant cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded bg-primary text-on-primary text-sm font-semibold hover:bg-primary-hover cursor-pointer"
                >
                  Add Officer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
