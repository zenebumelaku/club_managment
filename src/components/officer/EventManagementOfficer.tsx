import React, { useState } from 'react';
import { PlusCircle } from 'lucide-react';
import { useUniSphere } from '../../context/UniSphereContext';
import { OFFICER_PROFILE } from '../../data/seedData';

export const EventManagementOfficer: React.FC = () => {
  const { events, facilityRequests, submitEventProposal, cancelOfficerEvent, navigate } = useUniSphere();

  const [showCreateForm, setShowCreateForm] = useState(true);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Workshop / Seminar');
  const [description, setDescription] = useState('');
  const [dateTime, setDateTime] = useState('');
  const [expectedAttendance, setExpectedAttendance] = useState('80');
  const [maxCapacity, setMaxCapacity] = useState('100');
  const [venue, setVenue] = useState('Nelson Mandela Hall (Sidist Kilo)');
  const [equipment, setEquipment] = useState('');

  const clubEvents = events.filter((e) => e.clubId === OFFICER_PROFILE.assignedClubId);
  const clubFacilities = facilityRequests.filter((f) => f.clubId === OFFICER_PROFILE.assignedClubId);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    submitEventProposal({
      title: title.trim(),
      category,
      description,
      dateTime,
      expectedAttendance: Number(expectedAttendance) || 80,
      maxCapacity: Number(maxCapacity) || 100,
      venue,
      equipment,
    });
    setTitle('');
    setDescription('');
    setEquipment('');
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Header & Create Toggle */}
      <section className="bg-surface-container-lowest border border-outline-variant rounded-md p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="font-headline text-[28px] leading-[36px] tracking-[-0.25px] font-bold text-on-surface">
            Club Events &amp; Facility Requests
          </h1>
          <p className="font-body text-sm text-on-surface-variant">
            Submit new event proposals with room or equipment requests to the University Admin for approval.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowCreateForm((v) => !v)}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded bg-primary text-on-primary hover:bg-primary-hover font-label text-sm font-semibold shadow-sm cursor-pointer shrink-0"
        >
          <PlusCircle className="w-[18px] h-[18px]" aria-hidden="true" />
          {showCreateForm ? 'Hide Proposal Form' : 'Create New Event'}
        </button>
      </section>

      {/* Create New Event + Facility/Equipment Request Form */}
      {showCreateForm && (
        <section className="bg-surface-container-lowest border border-outline-variant rounded-md p-6 shadow-sm flex flex-col gap-5">
          <div className="flex items-center justify-between pb-3 border-b border-outline-variant">
            <h2 className="font-title text-lg font-semibold text-on-surface">
              Submit Event &amp; Facility Request to Admin
            </h2>
            <span className="px-2.5 py-0.5 rounded-full bg-primary-container text-on-primary-container font-label text-xs font-semibold">
              Requires Admin Approval
            </span>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <label className="flex flex-col gap-1.5">
                <span className="font-label text-xs font-semibold text-on-surface">Event Title</span>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Spring Robotics Hackathon"
                  className="w-full rounded border border-outline-variant bg-surface-container-lowest px-3.5 py-2.5 text-sm text-on-surface focus:border-primary focus:ring-2 focus:ring-primary-container focus:outline-none"
                />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="font-label text-xs font-semibold text-on-surface">Event Category</span>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full rounded border border-outline-variant bg-surface-container-lowest px-3.5 py-2.5 text-sm text-on-surface focus:border-primary focus:ring-2 focus:ring-primary-container focus:outline-none"
                >
                  <option>Workshop / Seminar</option>
                  <option>Symposium / Conference</option>
                  <option>Hackathon / Competition</option>
                  <option>General Assembly</option>
                </select>
              </label>
            </div>

            <label className="flex flex-col gap-1.5">
              <span className="font-label text-xs font-semibold text-on-surface">Event Description</span>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe the event agenda, speakers, and student learning outcomes..."
                className="w-full rounded border border-outline-variant bg-surface-container-lowest px-3.5 py-2.5 text-sm text-on-surface focus:border-primary focus:ring-2 focus:ring-primary-container focus:outline-none"
              />
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <label className="flex flex-col gap-1.5">
                <span className="font-label text-xs font-semibold text-on-surface">Date &amp; Time</span>
                <input
                  type="datetime-local"
                  value={dateTime}
                  onChange={(e) => setDateTime(e.target.value)}
                  className="w-full rounded border border-outline-variant bg-surface-container-lowest px-3.5 py-2.5 text-sm text-on-surface focus:border-primary focus:ring-2 focus:ring-primary-container focus:outline-none"
                />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="font-label text-xs font-semibold text-on-surface">Expected Attendance</span>
                <input
                  type="number"
                  value={expectedAttendance}
                  onChange={(e) => setExpectedAttendance(e.target.value)}
                  placeholder="e.g. 80"
                  className="w-full rounded border border-outline-variant bg-surface-container-lowest px-3.5 py-2.5 text-sm text-on-surface tabular-nums focus:border-primary focus:ring-2 focus:ring-primary-container focus:outline-none"
                />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="font-label text-xs font-semibold text-on-surface">Max Capacity</span>
                <input
                  type="number"
                  value={maxCapacity}
                  onChange={(e) => setMaxCapacity(e.target.value)}
                  placeholder="e.g. 100"
                  className="w-full rounded border border-outline-variant bg-surface-container-lowest px-3.5 py-2.5 text-sm text-on-surface tabular-nums focus:border-primary focus:ring-2 focus:ring-primary-container focus:outline-none"
                />
              </label>
            </div>

            {/* Facility, Room & Equipment Request Section */}
            <div className="p-4 rounded bg-surface-container-low border border-outline-variant flex flex-col gap-4">
              <span className="font-label text-sm font-semibold text-on-surface">
                Facility, Room &amp; Equipment Request
              </span>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-xs font-semibold text-on-surface">Requested Venue / Room</span>
                  <select
                    value={venue}
                    onChange={(e) => setVenue(e.target.value)}
                    className="w-full rounded border border-outline-variant bg-surface-container-lowest px-3.5 py-2.5 text-sm text-on-surface focus:border-primary focus:ring-2 focus:ring-primary-container focus:outline-none"
                  >
                    <option>Nelson Mandela Hall (Sidist Kilo)</option>
                    <option>Eshetu Chole Hall (FBE Campus)</option>
                    <option>5 Kilo Lab 302 (Technology)</option>
                    <option>Ras Mekonnen Hall (Sidist Kilo)</option>
                  </select>
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-xs font-semibold text-on-surface">Equipment Needed</span>
                  <input
                    type="text"
                    value={equipment}
                    onChange={(e) => setEquipment(e.target.value)}
                    placeholder="e.g. Projector, 2 Wireless Mics, 40 Chairs"
                    className="w-full rounded border border-outline-variant bg-surface-container-lowest px-3.5 py-2.5 text-sm text-on-surface focus:border-primary focus:ring-2 focus:ring-primary-container focus:outline-none"
                  />
                </label>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowCreateForm(false)}
                className="px-4 py-2.5 rounded bg-surface-container-lowest text-on-surface-variant border border-outline-variant hover:bg-surface-container-low font-label text-sm font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 rounded bg-primary text-on-primary hover:bg-primary-hover font-label text-sm font-semibold shadow-sm cursor-pointer"
              >
                Submit to Admin for Approval
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Club Events List */}
      <section className="bg-surface-container-lowest border border-outline-variant rounded-md p-6 shadow-sm flex flex-col gap-4">
        <h2 className="font-title text-lg font-semibold text-on-surface pb-3 border-b border-outline-variant">
          Submitted &amp; Published Events
        </h2>
        <div className="divide-y divide-outline-variant">
          {clubEvents.map((evt) => (
            <div
              key={evt.id}
              className="py-4 flex flex-col md:flex-row md:items-center justify-between gap-3"
            >
              <div className="flex flex-col gap-1">
                <div className="flex items-center gap-2.5 flex-wrap">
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
                  {evt.dateTimeLabel} · {evt.venue} · {evt.registeredCount} / {evt.maxCapacity} Capacity
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => navigate('attendance-qr')}
                  className="px-3.5 py-1.5 rounded bg-surface-container-lowest text-primary border border-outline-variant hover:bg-primary-container font-label text-xs font-semibold cursor-pointer"
                >
                  Attendance QR
                </button>
                {evt.status !== 'Cancelled' && (
                  <button
                    type="button"
                    onClick={() => cancelOfficerEvent(evt.id)}
                    className="px-3.5 py-1.5 rounded bg-error-container text-on-error-container hover:bg-error hover:text-on-error font-label text-xs font-semibold cursor-pointer"
                  >
                    Cancel Event
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Past Facility, Room & Equipment Requests Table */}
      <section className="bg-surface-container-lowest border border-outline-variant rounded-md p-6 shadow-sm flex flex-col gap-4">
        <h2 className="font-title text-lg font-semibold text-on-surface pb-2 border-b border-outline-variant">
          Past Facility, Room &amp; Equipment Requests
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-surface-container-low border-b border-outline-variant">
              <tr>
                <th scope="col" className="px-4 py-2.5 font-label text-xs font-semibold text-on-surface-variant">
                  Venue / Room
                </th>
                <th scope="col" className="px-4 py-2.5 font-label text-xs font-semibold text-on-surface-variant">
                  Equipment Requested
                </th>
                <th scope="col" className="px-4 py-2.5 font-label text-xs font-semibold text-on-surface-variant">
                  Event Date
                </th>
                <th scope="col" className="px-4 py-2.5 font-label text-xs font-semibold text-on-surface-variant">
                  Status
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant">
              {clubFacilities.map((fac, idx) => (
                <tr key={fac.id} className={idx % 2 === 0 ? 'bg-surface-container-lowest' : 'bg-surface-container-low'}>
                  <td className="px-4 py-3 font-body text-sm text-on-surface">{fac.venue}</td>
                  <td className="px-4 py-3 font-body text-sm text-on-surface-variant">{fac.equipment}</td>
                  <td className="px-4 py-3 font-body text-xs text-on-surface-variant tabular-nums">{fac.eventDate}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`px-2.5 py-0.5 rounded-full font-label text-xs font-semibold ${
                        fac.status === 'Approved'
                          ? 'bg-success-container text-on-success-container'
                          : fac.status === 'Pending Admin'
                          ? 'bg-warning-container text-on-warning-container'
                          : fac.status === 'Rejected'
                          ? 'bg-error-container text-on-error-container'
                          : 'bg-surface-container text-on-surface-variant'
                      }`}
                    >
                      {fac.status}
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
