import React, { useState } from 'react';
import { Search, ShieldCheck, Building2, CalendarCheck } from 'lucide-react';
import { useUniSphere } from '../../context/UniSphereContext';
import { UserRole } from '../../types/unisphere';

export const UserRoleManagement: React.FC = () => {
  const { managedUsers, updateUserRole, toggleUserActive } = useUniSphere();
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | UserRole>('all');

  const filtered = managedUsers.filter((u) => {
    const matchesRole = roleFilter === 'all' || u.role === roleFilter;
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      u.name.toLowerCase().includes(q) ||
      u.identifier.toLowerCase().includes(q) ||
      u.department.toLowerCase().includes(q);
    return matchesRole && matchesSearch;
  });

  return (
    <div className="flex flex-col gap-6">
      <section className="bg-surface-container-lowest border border-outline-variant rounded-md p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="font-headline text-2xl sm:text-3xl font-bold text-on-surface">
            User &amp; Role Management
          </h1>
          <p className="text-sm text-on-surface-variant">
            Manage portal permissions for students, verified club officers, and Dean of Students administrators.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search
              className="w-4 h-4 text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search name or ID..."
              className="pl-9 pr-3 py-2 rounded border border-outline-variant bg-surface-container-lowest text-sm text-on-surface w-56"
            />
          </div>
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value as 'all' | UserRole)}
            className="rounded border border-outline-variant bg-surface-container-lowest px-3 py-2 text-sm text-on-surface"
          >
            <option value="all">All Roles</option>
            <option value="student">Student</option>
            <option value="officer">Club Officer</option>
            <option value="admin">University Admin</option>
          </select>
        </div>
      </section>

      <section className="bg-surface-container-lowest border border-outline-variant rounded-md shadow-sm overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead className="bg-surface-container-low border-b border-outline-variant">
            <tr>
              <th scope="col" className="px-5 py-3.5 font-label text-xs font-semibold text-on-surface-variant">
                User
              </th>
              <th scope="col" className="px-5 py-3.5 font-label text-xs font-semibold text-on-surface-variant">
                ID / Staff Code
              </th>
              <th scope="col" className="px-5 py-3.5 font-label text-xs font-semibold text-on-surface-variant">
                Department / Office
              </th>
              <th scope="col" className="px-5 py-3.5 font-label text-xs font-semibold text-on-surface-variant">
                Portal Role
              </th>
              <th scope="col" className="px-5 py-3.5 font-label text-xs font-semibold text-on-surface-variant">
                Status
              </th>
              <th
                scope="col"
                className="px-5 py-3.5 font-label text-xs font-semibold text-on-surface-variant text-right"
              >
                Account
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-outline-variant">
            {filtered.map((user, idx) => (
              <tr
                key={user.id}
                className={idx % 2 === 0 ? 'bg-surface-container-lowest' : 'bg-surface-container-low'}
              >
                <td className="px-5 py-3.5">
                  <div className="flex flex-col">
                    <span className="font-label text-sm font-semibold text-on-surface">{user.name}</span>
                    <span className="text-xs text-on-surface-variant">{user.email}</span>
                  </div>
                </td>
                <td className="px-5 py-3.5 font-mono text-xs text-on-surface tabular-nums whitespace-nowrap">
                  {user.identifier}
                </td>
                <td className="px-5 py-3.5 text-xs text-on-surface-variant">
                  <div>{user.department}</div>
                  {user.assignedClub && (
                    <div className="text-primary font-semibold mt-0.5">{user.assignedClub}</div>
                  )}
                </td>
                <td className="px-5 py-3.5">
                  <select
                    aria-label={`Role for ${user.name}`}
                    value={user.role}
                    onChange={(e) => updateUserRole(user.id, e.target.value as UserRole)}
                    className="rounded border border-outline-variant bg-surface-container-lowest px-2.5 py-1.5 text-xs font-semibold text-on-surface"
                  >
                    <option value="student">Student</option>
                    <option value="officer">Club Officer</option>
                    <option value="admin">University Admin</option>
                  </select>
                </td>
                <td className="px-5 py-3.5 whitespace-nowrap">
                  <span
                    className={`px-2.5 py-0.5 rounded-full font-label text-xs font-semibold ${
                      user.status === 'Active'
                        ? 'bg-success-container text-on-success-container'
                        : 'bg-error-container text-on-error-container'
                    }`}
                  >
                    {user.status}
                  </span>
                </td>
                <td className="px-5 py-3.5 text-right whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => toggleUserActive(user.id)}
                    className="px-3 py-1 rounded border border-outline-variant bg-surface-container-lowest text-on-surface hover:bg-surface-container-low font-label text-xs font-semibold cursor-pointer"
                  >
                    {user.status === 'Active' ? 'Deactivate' : 'Activate'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
};

export const ClubManagementAdmin: React.FC = () => {
  const { clubs, pendingCharters, toggleClubStatus, decideCharter } = useUniSphere();
  const [searchQuery, setSearchQuery] = useState('');

  const filteredClubs = clubs.filter((c) => {
    const q = searchQuery.trim().toLowerCase();
    return (
      !q ||
      c.name.toLowerCase().includes(q) ||
      c.campus.toLowerCase().includes(q) ||
      c.category.toLowerCase().includes(q)
    );
  });

  const pendingOnly = pendingCharters.filter((p) => p.status === 'Pending');

  return (
    <div className="flex flex-col gap-6">
      <section className="bg-surface-container-lowest border border-outline-variant rounded-md p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="font-headline text-2xl sm:text-3xl font-bold text-on-surface">
            Club Management
          </h1>
          <p className="text-sm text-on-surface-variant">
            Oversee chartered student organizations, verify constitutions, and review new club charters.
          </p>
        </div>

        <div className="relative shrink-0">
          <Search
            className="w-4 h-4 text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter clubs or campus..."
            className="pl-9 pr-3 py-2 rounded border border-outline-variant bg-surface-container-lowest text-sm text-on-surface w-64"
          />
        </div>
      </section>

      {pendingOnly.length > 0 && (
        <section className="bg-surface-container-lowest border border-outline-variant rounded-md p-6 shadow-sm flex flex-col gap-3">
          <div className="flex items-center gap-2 pb-2 border-b border-outline-variant">
            <ShieldCheck className="w-5 h-5 text-primary" aria-hidden="true" />
            <h2 className="font-title text-base font-semibold text-on-surface">
              Pending New Club Charters ({pendingOnly.length})
            </h2>
          </div>
          <div className="divide-y divide-outline-variant">
            {pendingOnly.map((charter) => (
              <div
                key={charter.id}
                className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div>
                  <span className="font-title text-sm font-semibold text-on-surface block">
                    {charter.clubName}
                  </span>
                  <span className="text-xs text-on-surface-variant tabular-nums">
                    {charter.campus} · {charter.category} · {charter.foundingMembers} Founding Members · Submitted{' '}
                    {charter.submittedOn}
                  </span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => decideCharter(charter.id, true)}
                    className="px-3.5 py-1.5 rounded bg-primary text-on-primary hover:bg-primary-hover font-label text-xs font-semibold cursor-pointer"
                  >
                    Approve Charter
                  </button>
                  <button
                    type="button"
                    onClick={() => decideCharter(charter.id, false)}
                    className="px-3.5 py-1.5 rounded bg-error-container text-on-error-container hover:bg-error hover:text-on-error font-label text-xs font-semibold cursor-pointer transition-colors"
                  >
                    Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="bg-surface-container-lowest border border-outline-variant rounded-md shadow-sm overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead className="bg-surface-container-low border-b border-outline-variant">
            <tr>
              <th scope="col" className="px-5 py-3.5 font-label text-xs font-semibold text-on-surface-variant">
                Club Name
              </th>
              <th scope="col" className="px-5 py-3.5 font-label text-xs font-semibold text-on-surface-variant">
                Category &amp; Campus
              </th>
              <th scope="col" className="px-5 py-3.5 font-label text-xs font-semibold text-on-surface-variant">
                Members
              </th>
              <th scope="col" className="px-5 py-3.5 font-label text-xs font-semibold text-on-surface-variant">
                Constitution
              </th>
              <th scope="col" className="px-5 py-3.5 font-label text-xs font-semibold text-on-surface-variant">
                Status
              </th>
              <th
                scope="col"
                className="px-5 py-3.5 font-label text-xs font-semibold text-on-surface-variant text-right"
              >
                Action
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-outline-variant">
            {filteredClubs.map((club, idx) => (
              <tr
                key={club.id}
                className={idx % 2 === 0 ? 'bg-surface-container-lowest' : 'bg-surface-container-low'}
              >
                <td className="px-5 py-3.5">
                  <span className="font-label text-sm font-semibold text-on-surface block">{club.name}</span>
                  <span className="text-xs text-on-surface-variant">{club.email}</span>
                </td>
                <td className="px-5 py-3.5 text-xs text-on-surface-variant">
                  <div>{club.category}</div>
                  <div>{club.campus}</div>
                </td>
                <td className="px-5 py-3.5 font-label text-sm font-semibold text-on-surface tabular-nums">
                  {club.memberCount}
                </td>
                <td className="px-5 py-3.5">
                  <span className="text-xs text-success font-semibold">
                    {club.constitutionVerified ? 'Verified PDF' : 'Pending'}
                  </span>
                </td>
                <td className="px-5 py-3.5 whitespace-nowrap">
                  <span
                    className={`px-2.5 py-0.5 rounded-full font-label text-xs font-semibold ${
                      club.status === 'Active'
                        ? 'bg-success-container text-on-success-container'
                        : club.status === 'Pending Renewal'
                        ? 'bg-warning-container text-on-warning-container'
                        : 'bg-error-container text-on-error-container'
                    }`}
                  >
                    {club.status}
                  </span>
                </td>
                <td className="px-5 py-3.5 text-right whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => toggleClubStatus(club.id)}
                    className="px-3 py-1 rounded border border-outline-variant bg-surface-container-lowest text-on-surface hover:bg-surface-container-low font-label text-xs font-semibold cursor-pointer"
                  >
                    {club.status === 'Active' ? 'Suspend' : 'Activate'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
};

export const EventFacilityApprovalsAdmin: React.FC = () => {
  const { events, facilityRequests, decideEventApproval, decideFacilityApproval } = useUniSphere();

  return (
    <div className="flex flex-col gap-6">
      <section className="bg-surface-container-lowest border border-outline-variant rounded-md p-6 shadow-sm flex flex-col gap-1">
        <h1 className="font-headline text-2xl sm:text-3xl font-bold text-on-surface">
          Event &amp; Facility Approvals
        </h1>
        <p className="text-sm text-on-surface-variant">
          Review submitted club event proposals and allocate AAU auditoriums, labs, and audio-visual equipment.
        </p>
      </section>

      {/* Event Proposals Queue */}
      <section className="bg-surface-container-lowest border border-outline-variant rounded-md p-6 shadow-sm flex flex-col gap-4">
        <div className="flex items-center gap-2 pb-2 border-b border-outline-variant">
          <CalendarCheck className="w-5 h-5 text-primary" aria-hidden="true" />
          <h2 className="font-title text-lg font-semibold text-on-surface">Club Event Proposals</h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-surface-container-low border-b border-outline-variant">
              <tr>
                <th scope="col" className="px-4 py-2.5 font-label text-xs font-semibold text-on-surface-variant">
                  Event Title
                </th>
                <th scope="col" className="px-4 py-2.5 font-label text-xs font-semibold text-on-surface-variant">
                  Organizing Club
                </th>
                <th scope="col" className="px-4 py-2.5 font-label text-xs font-semibold text-on-surface-variant">
                  Schedule &amp; Venue
                </th>
                <th scope="col" className="px-4 py-2.5 font-label text-xs font-semibold text-on-surface-variant">
                  Status
                </th>
                <th
                  scope="col"
                  className="px-4 py-2.5 font-label text-xs font-semibold text-on-surface-variant text-right"
                >
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant">
              {events.map((evt, idx) => (
                <tr
                  key={evt.id}
                  className={idx % 2 === 0 ? 'bg-surface-container-lowest' : 'bg-surface-container-low'}
                >
                  <td className="px-4 py-3 font-label text-sm font-semibold text-on-surface">{evt.title}</td>
                  <td className="px-4 py-3 text-xs text-on-surface-variant">{evt.clubName}</td>
                  <td className="px-4 py-3 text-xs text-on-surface-variant tabular-nums">
                    <div>{evt.dateTimeLabel}</div>
                    <div>{evt.venue}</div>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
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
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    {evt.status === 'Pending Approval' ? (
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => decideEventApproval(evt.id, true)}
                          className="px-3 py-1 rounded bg-primary text-on-primary hover:bg-primary-hover font-label text-xs font-semibold cursor-pointer"
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          onClick={() => decideEventApproval(evt.id, false)}
                          className="px-3 py-1 rounded bg-error-container text-on-error-container hover:bg-error hover:text-on-error font-label text-xs font-semibold cursor-pointer transition-colors"
                        >
                          Reject
                        </button>
                      </div>
                    ) : (
                      <span className="text-xs text-on-surface-variant">Processed</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Facility Booking Queue */}
      <section className="bg-surface-container-lowest border border-outline-variant rounded-md p-6 shadow-sm flex flex-col gap-4">
        <div className="flex items-center gap-2 pb-2 border-b border-outline-variant">
          <Building2 className="w-5 h-5 text-primary" aria-hidden="true" />
          <h2 className="font-title text-lg font-semibold text-on-surface">
            Campus Facility &amp; Equipment Requests
          </h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-surface-container-low border-b border-outline-variant">
              <tr>
                <th scope="col" className="px-4 py-2.5 font-label text-xs font-semibold text-on-surface-variant">
                  Venue
                </th>
                <th scope="col" className="px-4 py-2.5 font-label text-xs font-semibold text-on-surface-variant">
                  Club &amp; Event
                </th>
                <th scope="col" className="px-4 py-2.5 font-label text-xs font-semibold text-on-surface-variant">
                  Equipment
                </th>
                <th scope="col" className="px-4 py-2.5 font-label text-xs font-semibold text-on-surface-variant">
                  Date
                </th>
                <th scope="col" className="px-4 py-2.5 font-label text-xs font-semibold text-on-surface-variant">
                  Status
                </th>
                <th
                  scope="col"
                  className="px-4 py-2.5 font-label text-xs font-semibold text-on-surface-variant text-right"
                >
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant">
              {facilityRequests.map((fac, idx) => (
                <tr
                  key={fac.id}
                  className={idx % 2 === 0 ? 'bg-surface-container-lowest' : 'bg-surface-container-low'}
                >
                  <td className="px-4 py-3 font-label text-sm font-semibold text-on-surface">{fac.venue}</td>
                  <td className="px-4 py-3 text-xs text-on-surface-variant">
                    <div className="font-semibold text-on-surface">{fac.clubName}</div>
                    <div>{fac.eventTitle}</div>
                  </td>
                  <td className="px-4 py-3 text-xs text-on-surface-variant">{fac.equipment}</td>
                  <td className="px-4 py-3 text-xs text-on-surface-variant tabular-nums whitespace-nowrap">
                    {fac.eventDate}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <span
                      className={`px-2.5 py-0.5 rounded-full font-label text-xs font-semibold ${
                        fac.status === 'Approved' || fac.status === 'Completed'
                          ? 'bg-success-container text-on-success-container'
                          : fac.status === 'Pending Admin'
                          ? 'bg-warning-container text-on-warning-container'
                          : 'bg-error-container text-on-error-container'
                      }`}
                    >
                      {fac.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    {fac.status === 'Pending Admin' ? (
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => decideFacilityApproval(fac.id, true)}
                          className="px-3 py-1 rounded bg-primary text-on-primary hover:bg-primary-hover font-label text-xs font-semibold cursor-pointer"
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          onClick={() => decideFacilityApproval(fac.id, false)}
                          className="px-3 py-1 rounded bg-error-container text-on-error-container hover:bg-error hover:text-on-error font-label text-xs font-semibold cursor-pointer transition-colors"
                        >
                          Reject
                        </button>
                      </div>
                    ) : (
                      <span className="text-xs text-on-surface-variant">Processed</span>
                    )}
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
