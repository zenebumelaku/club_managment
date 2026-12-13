import React, { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { useUniSphere } from '../../context/UniSphereContext';
import { OFFICER_PROFILE } from '../../data/seedData';

export const MembershipManagement: React.FC = () => {
  const {
    clubs,
    clubMembers,
    joinRequests,
    decideJoinRequest,
    toggleMemberStatus,
    removeMember,
  } = useUniSphere();

  const [activeTab, setActiveTab] = useState<'all' | 'pending'>('all');
  const [search, setSearch] = useState('');

  const club = clubs.find((c) => c.id === OFFICER_PROFILE.assignedClubId) || clubs[0];
  const members = useMemo(() => {
    const q = search.trim().toLowerCase();
    return clubMembers.filter(
      (m) =>
        m.clubId === club.id &&
        (!q ||
          m.name.toLowerCase().includes(q) ||
          m.studentId.toLowerCase().includes(q) ||
          m.department.toLowerCase().includes(q))
    );
  }, [clubMembers, club.id, search]);

  const pending = useMemo(() => {
    const q = search.trim().toLowerCase();
    return joinRequests.filter(
      (r) =>
        r.clubId === club.id &&
        r.status === 'Pending' &&
        (!q ||
          r.studentName.toLowerCase().includes(q) ||
          r.studentId.toLowerCase().includes(q) ||
          r.department.toLowerCase().includes(q))
    );
  }, [joinRequests, club.id, search]);

  return (
    <div className="flex flex-col gap-6">
      {/* Header & Tabs */}
      <section className="bg-surface-container-lowest border border-outline-variant rounded-md p-6 shadow-sm flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex flex-col gap-1">
            <h1 className="font-headline text-[28px] leading-[36px] tracking-[-0.25px] font-bold text-on-surface">
              Club Members &amp; Requests
            </h1>
            <p className="font-body text-sm text-on-surface-variant tabular-nums">
              {club.name} · {club.memberCount} Active Members · {pending.length} Pending Join Requests
            </p>
          </div>

          <label className="relative w-full sm:w-72 flex items-center">
            <Search
              className="w-[18px] h-[18px] text-on-surface-variant absolute left-3 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name or ID..."
              className="w-full rounded border border-outline-variant bg-surface-container-lowest pl-10 pr-3.5 py-2 text-sm text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:ring-2 focus:ring-primary-container focus:outline-none"
            />
          </label>
        </div>

        <div role="tablist" aria-label="Membership views" className="flex flex-wrap items-center gap-2 pt-2 border-t border-outline-variant">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'all'}
            onClick={() => setActiveTab('all')}
            className={`px-4 py-2 rounded font-label text-xs font-semibold cursor-pointer transition-colors ${
              activeTab === 'all'
                ? 'bg-primary text-on-primary'
                : 'bg-surface-container-low text-on-surface-variant hover:text-on-surface'
            }`}
          >
            All Members ({club.memberCount})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'pending'}
            onClick={() => setActiveTab('pending')}
            className={`px-4 py-2 rounded font-label text-xs font-semibold cursor-pointer transition-colors ${
              activeTab === 'pending'
                ? 'bg-primary text-on-primary'
                : 'bg-surface-container-low text-on-surface-variant hover:text-on-surface'
            }`}
          >
            Pending Requests ({pending.length})
          </button>
        </div>
      </section>

      {activeTab === 'all' ? (
        <section className="bg-surface-container-lowest border border-outline-variant rounded-md shadow-sm overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-surface-container-low border-b border-outline-variant">
              <tr>
                <th scope="col" className="px-5 py-3.5 font-label text-xs font-semibold text-on-surface-variant">
                  Student Name
                </th>
                <th scope="col" className="px-5 py-3.5 font-label text-xs font-semibold text-on-surface-variant">
                  Student ID
                </th>
                <th scope="col" className="px-5 py-3.5 font-label text-xs font-semibold text-on-surface-variant">
                  Department
                </th>
                <th scope="col" className="px-5 py-3.5 font-label text-xs font-semibold text-on-surface-variant">
                  Join Date
                </th>
                <th scope="col" className="px-5 py-3.5 font-label text-xs font-semibold text-on-surface-variant">
                  Status
                </th>
                <th scope="col" className="px-5 py-3.5 font-label text-xs font-semibold text-on-surface-variant text-right">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant">
              {members.map((m, idx) => (
                <tr key={m.id} className={idx % 2 === 0 ? 'bg-surface-container-lowest' : 'bg-surface-container-low'}>
                  <td className="px-5 py-3.5 font-body text-sm text-on-surface">{m.name}</td>
                  <td className="px-5 py-3.5 font-mono text-[13px] text-on-surface-variant tabular-nums">
                    {m.studentId}
                  </td>
                  <td className="px-5 py-3.5 font-body text-sm text-on-surface-variant">{m.department}</td>
                  <td className="px-5 py-3.5 font-body text-xs text-on-surface-variant tabular-nums">{m.joinDate}</td>
                  <td className="px-5 py-3.5">
                    <span
                      className={`px-2.5 py-0.5 rounded-full font-label text-xs font-semibold ${
                        m.status === 'Active'
                          ? 'bg-success-container text-on-success-container'
                          : m.status === 'Officer'
                          ? 'bg-secondary-container text-on-secondary-container border border-gold'
                          : 'bg-surface-container text-on-surface-variant'
                      }`}
                    >
                      {m.status}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    {m.status === 'Inactive' ? (
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => toggleMemberStatus(m.id)}
                          className="px-3 py-1 rounded bg-primary-container text-on-primary-container font-label text-xs font-semibold cursor-pointer"
                        >
                          Reactivate
                        </button>
                        <button
                          type="button"
                          onClick={() => removeMember(m.id)}
                          className="px-3 py-1 rounded bg-error-container text-on-error-container hover:bg-error hover:text-on-error font-label text-xs font-semibold cursor-pointer"
                        >
                          Remove
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => toggleMemberStatus(m.id)}
                        className="px-3 py-1 rounded bg-error-container text-on-error-container hover:bg-error hover:text-on-error font-label text-xs font-semibold cursor-pointer"
                      >
                        Deactivate
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ) : (
        <section className="bg-surface-container-lowest border border-outline-variant rounded-md shadow-sm overflow-x-auto">
          {pending.length === 0 ? (
            <div className="p-8 text-center text-sm text-on-surface-variant">No pending membership requests.</div>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead className="bg-surface-container-low border-b border-outline-variant">
                <tr>
                  <th scope="col" className="px-5 py-3.5 font-label text-xs font-semibold text-on-surface-variant">
                    Applicant Name
                  </th>
                  <th scope="col" className="px-5 py-3.5 font-label text-xs font-semibold text-on-surface-variant">
                    Student ID
                  </th>
                  <th scope="col" className="px-5 py-3.5 font-label text-xs font-semibold text-on-surface-variant">
                    Department
                  </th>
                  <th scope="col" className="px-5 py-3.5 font-label text-xs font-semibold text-on-surface-variant">
                    Requested On
                  </th>
                  <th scope="col" className="px-5 py-3.5 font-label text-xs font-semibold text-on-surface-variant text-right">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {pending.map((req, idx) => (
                  <tr
                    key={req.id}
                    className={idx % 2 === 0 ? 'bg-surface-container-lowest' : 'bg-surface-container-low'}
                  >
                    <td className="px-5 py-3.5 font-body text-sm text-on-surface">{req.studentName}</td>
                    <td className="px-5 py-3.5 font-mono text-[13px] text-on-surface-variant tabular-nums">
                      {req.studentId}
                    </td>
                    <td className="px-5 py-3.5 font-body text-sm text-on-surface-variant">{req.department}</td>
                    <td className="px-5 py-3.5 font-body text-xs text-on-surface-variant tabular-nums">
                      {req.requestedOn}
                    </td>
                    <td className="px-5 py-3.5 text-right flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => decideJoinRequest(req.id, true)}
                        className="px-3.5 py-1.5 rounded bg-primary text-on-primary hover:bg-primary-hover font-label text-xs font-semibold cursor-pointer"
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        onClick={() => decideJoinRequest(req.id, false)}
                        className="px-3.5 py-1.5 rounded bg-error-container text-on-error-container hover:bg-error hover:text-on-error font-label text-xs font-semibold cursor-pointer"
                      >
                        Reject
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      )}
    </div>
  );
};
