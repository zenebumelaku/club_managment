import React, { useState } from 'react';
import { useUniSphere } from '../../context/UniSphereContext';

export const UniversityRequestsHub: React.FC = () => {
  const { universityRequests, decideUniversityRequest } = useUniSphere();
  const [statusFilter, setStatusFilter] = useState<'All' | 'Pending' | 'Approved' | 'Rejected'>('All');

  const filteredRequests = universityRequests.filter((req) =>
    statusFilter === 'All' ? true : req.status === statusFilter
  );

  return (
    <div className="flex flex-col gap-6">
      <section className="bg-surface-container-lowest border border-outline-variant rounded-md p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="font-headline text-2xl sm:text-3xl font-bold text-on-surface">
            University Requests Hub
          </h1>
          <p className="text-sm text-on-surface-variant">
            Central administrative inbox for guest speaker clearances, off-campus trips, promotion requests, and official certificates.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          {(['All', 'Pending', 'Approved', 'Rejected'] as const).map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setStatusFilter(status)}
              className={`px-3 py-1.5 rounded font-label text-xs font-semibold cursor-pointer whitespace-nowrap transition-colors ${
                statusFilter === status
                  ? 'bg-primary text-on-primary'
                  : 'bg-surface-container-low text-on-surface-variant hover:text-on-surface'
              }`}
            >
              {status}
            </button>
          ))}
        </div>
      </section>

      <section className="bg-surface-container-lowest border border-outline-variant rounded-md shadow-sm overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead className="bg-surface-container-low border-b border-outline-variant">
            <tr>
              <th scope="col" className="px-5 py-3.5 font-label text-xs font-semibold text-on-surface-variant">
                Request Type
              </th>
              <th scope="col" className="px-5 py-3.5 font-label text-xs font-semibold text-on-surface-variant">
                Club
              </th>
              <th scope="col" className="px-5 py-3.5 font-label text-xs font-semibold text-on-surface-variant">
                Details
              </th>
              <th scope="col" className="px-5 py-3.5 font-label text-xs font-semibold text-on-surface-variant">
                Date
              </th>
              <th scope="col" className="px-5 py-3.5 font-label text-xs font-semibold text-on-surface-variant">
                Status
              </th>
              <th
                scope="col"
                className="px-5 py-3.5 font-label text-xs font-semibold text-on-surface-variant text-right"
              >
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-outline-variant">
            {filteredRequests.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-5 py-8 text-center text-sm text-on-surface-variant">
                  No requests match the selected status filter.
                </td>
              </tr>
            ) : (
              filteredRequests.map((req, idx) => (
                <tr
                  key={req.id}
                  className={idx % 2 === 0 ? 'bg-surface-container-lowest' : 'bg-surface-container-low'}
                >
                  <td className="px-5 py-3.5 font-label text-xs font-semibold text-primary whitespace-nowrap">
                    {req.requestType}
                  </td>
                  <td className="px-5 py-3.5 text-sm text-on-surface font-medium whitespace-nowrap">
                    {req.clubName}
                  </td>
                  <td className="px-5 py-3.5 text-xs text-on-surface-variant">{req.details}</td>
                  <td className="px-5 py-3.5 text-xs text-on-surface-variant tabular-nums whitespace-nowrap">
                    {req.dateLabel}
                  </td>
                  <td className="px-5 py-3.5 whitespace-nowrap">
                    <span
                      className={`px-2.5 py-0.5 rounded-full font-label text-xs font-semibold ${
                        req.status === 'Approved'
                          ? 'bg-success-container text-on-success-container'
                          : req.status === 'Rejected'
                          ? 'bg-error-container text-on-error-container'
                          : 'bg-warning-container text-on-warning-container'
                      }`}
                    >
                      {req.status}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-right whitespace-nowrap">
                    {req.status === 'Pending' ? (
                      <div className="inline-flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => decideUniversityRequest(req.id, true)}
                          className="px-3.5 py-1.5 rounded bg-primary text-on-primary hover:bg-primary-hover font-label text-xs font-semibold cursor-pointer whitespace-nowrap"
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          onClick={() => decideUniversityRequest(req.id, false)}
                          className="px-3.5 py-1.5 rounded bg-error-container text-on-error-container hover:bg-error hover:text-on-error font-label text-xs font-semibold cursor-pointer whitespace-nowrap transition-colors"
                        >
                          Reject
                        </button>
                      </div>
                    ) : (
                      <span className="text-xs text-on-surface-variant">Completed</span>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </section>
    </div>
  );
};
