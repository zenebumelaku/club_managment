import React, { useState } from 'react';
import { CalendarDays, List, X } from 'lucide-react';
import { useUniSphere } from '../../context/UniSphereContext';
import { CampusEvent } from '../../types/unisphere';

export const EventsCalendar: React.FC = () => {
  const { events, rsvpEvent } = useUniSphere();
  const [viewMode, setViewMode] = useState<'list' | 'calendar'>('list');
  const [selectedEvent, setSelectedEvent] = useState<CampusEvent | null>(null);

  const calendarDays = [14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27];
  const visibleEvents = events.filter((e) => e.status === 'Published' || e.id === 'evt-bootcamp');

  return (
    <div className="flex flex-col gap-6">
      {/* Header & View Toggle */}
      <section className="bg-surface-container-lowest border border-outline-variant rounded-md p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="font-headline text-[28px] leading-[36px] tracking-[-0.25px] font-bold text-on-surface">
            Upcoming Campus Events
          </h1>
          <p className="font-body text-sm text-on-surface-variant">
            December 2026 · Registered events are highlighted in green.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setViewMode('list')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded font-label text-xs font-semibold cursor-pointer transition-colors ${
              viewMode === 'list'
                ? 'bg-primary text-on-primary'
                : 'bg-surface-container-low text-on-surface-variant hover:text-on-surface'
            }`}
          >
            <List className="w-[18px] h-[18px]" aria-hidden="true" />
            List View
          </button>
          <button
            type="button"
            onClick={() => setViewMode('calendar')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded font-label text-xs font-semibold cursor-pointer transition-colors ${
              viewMode === 'calendar'
                ? 'bg-primary text-on-primary'
                : 'bg-surface-container-low text-on-surface-variant hover:text-on-surface'
            }`}
          >
            <CalendarDays className="w-[18px] h-[18px]" aria-hidden="true" />
            Calendar View
          </button>
        </div>
      </section>

      {viewMode === 'list' ? (
        <section className="flex flex-col gap-4">
          {visibleEvents.map((evt) => {
            const isRegistered = evt.rsvpStatus === 'Registered';
            const isWaitlisted = evt.rsvpStatus === 'Waitlisted';
            const isFull = evt.registeredCount >= evt.maxCapacity;
            const seatsLeft = Math.max(0, evt.maxCapacity - evt.registeredCount);

            return (
              <article
                key={evt.id}
                className={`rounded-md p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4 ${
                  isRegistered
                    ? 'bg-success-container/25 border-2 border-success'
                    : 'bg-surface-container-lowest border border-outline-variant'
                }`}
              >
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    {isRegistered ? (
                      <span className="px-2.5 py-0.5 rounded-full bg-success-container text-on-success-container font-label text-xs font-semibold">
                        Registered
                      </span>
                    ) : isWaitlisted ? (
                      <span className="px-2.5 py-0.5 rounded-full bg-warning-container text-on-warning-container font-label text-xs font-semibold">
                        On Waiting List
                      </span>
                    ) : isFull ? (
                      <span className="px-2.5 py-0.5 rounded-full bg-warning-container text-on-warning-container font-label text-xs font-semibold tabular-nums">
                        Capacity Reached ({evt.registeredCount}/{evt.maxCapacity})
                      </span>
                    ) : (
                      <span className="px-2.5 py-0.5 rounded-full bg-primary-container text-on-primary-container font-label text-xs font-semibold tabular-nums">
                        Open · {seatsLeft} Seats Left
                      </span>
                    )}
                    <span className="font-label text-xs font-semibold text-primary">{evt.clubName}</span>
                  </div>
                  <h2 className="font-title text-lg font-semibold text-on-surface">{evt.title}</h2>
                  <p className="font-body text-sm text-on-surface-variant tabular-nums">
                    {evt.dateTimeLabel} · {evt.venue}
                  </p>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <button
                    type="button"
                    onClick={() => setSelectedEvent(evt)}
                    className="px-4 py-2 rounded bg-surface-container-lowest text-primary border border-outline-variant hover:bg-primary-container font-label text-sm font-semibold cursor-pointer"
                  >
                    View Details
                  </button>
                  {evt.rsvpStatus === 'None' && (
                    <button
                      type="button"
                      onClick={() => rsvpEvent(evt.id)}
                      className={`px-4 py-2 rounded font-label text-sm font-semibold cursor-pointer transition-colors ${
                        isFull
                          ? 'bg-secondary-container text-on-secondary-container border border-gold hover:bg-gold'
                          : 'bg-primary text-on-primary hover:bg-primary-hover'
                      }`}
                    >
                      {isFull ? 'Join Waiting List' : 'RSVP'}
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </section>
      ) : (
        <section className="bg-surface-container-lowest border border-outline-variant rounded-md p-6 shadow-sm flex flex-col gap-4">
          <div className="flex items-center justify-between pb-3 border-b border-outline-variant">
            <h2 className="font-title text-lg font-semibold text-on-surface">December 2026</h2>
            <span className="font-body text-xs text-on-surface-variant">Click an event pill to inspect details</span>
          </div>
          <div className="grid grid-cols-7 gap-2 text-center">
            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
              <span key={d} className="font-label text-xs font-semibold text-on-surface-variant py-2">
                {d}
              </span>
            ))}

            {calendarDays.map((day) => {
              const dayEvents = visibleEvents.filter((e) => e.calendarDay === day);
              return (
                <div
                  key={day}
                  className={`min-h-[88px] p-2 rounded border border-outline-variant flex flex-col items-start gap-1 text-left ${
                    dayEvents.length > 0 ? 'bg-surface' : ''
                  }`}
                >
                  <span className="font-label text-xs font-semibold tabular-nums">{day}</span>
                  {dayEvents.map((ev) => (
                    <button
                      key={ev.id}
                      type="button"
                      onClick={() => setSelectedEvent(ev)}
                      className={`w-full text-left px-2 py-1 rounded font-label text-[11px] font-semibold cursor-pointer truncate ${
                        ev.rsvpStatus === 'Registered'
                          ? 'bg-success-container text-on-success-container'
                          : 'bg-primary-container text-on-primary-container'
                      }`}
                    >
                      {ev.title}
                    </button>
                  ))}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Event Detail Modal */}
      {selectedEvent && (
        <div
          className="fixed inset-0 z-50 bg-scrim/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-event-title"
        >
          <div className="bg-surface-container-lowest border border-outline-variant rounded-md shadow-xl max-w-lg w-full p-6 flex flex-col gap-4">
            <div className="flex items-start justify-between gap-4 pb-3 border-b border-outline-variant">
              <div className="flex flex-col gap-1">
                <span className="font-label text-xs font-semibold text-primary">{selectedEvent.clubName}</span>
                <h3 id="modal-event-title" className="font-headline text-[22px] leading-[28px] font-semibold text-on-surface">
                  {selectedEvent.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedEvent(null)}
                aria-label="Close event details"
                className="p-1.5 rounded text-on-surface-variant hover:bg-surface-container-low cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex flex-col gap-2.5">
              <p className="font-body text-sm text-on-surface tabular-nums">
                Date &amp; Time: {selectedEvent.dateTimeLabel}
              </p>
              <p className="font-body text-sm text-on-surface-variant">Venue: {selectedEvent.venue}</p>
              <p className="font-body text-sm text-on-surface-variant text-pretty pt-2">{selectedEvent.description}</p>
            </div>
            <footer className="pt-3 border-t border-outline-variant flex items-center justify-end gap-3">
              {selectedEvent.rsvpStatus === 'None' && (
                <button
                  type="button"
                  onClick={() => {
                    rsvpEvent(selectedEvent.id);
                    setSelectedEvent(null);
                  }}
                  className="px-4 py-2 rounded bg-primary text-on-primary hover:bg-primary-hover font-label text-sm font-semibold cursor-pointer"
                >
                  {selectedEvent.registeredCount >= selectedEvent.maxCapacity ? 'Join Waiting List' : 'RSVP Now'}
                </button>
              )}
              <button
                type="button"
                onClick={() => setSelectedEvent(null)}
                className="px-4 py-2 rounded bg-surface-container-lowest text-primary border border-outline-variant font-label text-sm font-semibold cursor-pointer"
              >
                Close
              </button>
            </footer>
          </div>
        </div>
      )}
    </div>
  );
};
