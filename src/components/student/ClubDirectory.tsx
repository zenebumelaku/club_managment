import React, { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { useUniSphere } from '../../context/UniSphereContext';
import { ClubCategory } from '../../types/unisphere';
import { ClubIcon } from '../ClubIcon';

const CATEGORIES: Array<'All' | ClubCategory> = [
  'All',
  'Technology',
  'Academic',
  'Volunteer',
  'Arts & Culture',
  'Sports',
];

const PAGE_SIZE = 6;

export const ClubDirectory: React.FC = () => {
  const { clubs, requestJoinClub } = useUniSphere();
  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'All' | ClubCategory>('All');
  const [page, setPage] = useState(1);

  const filteredClubs = useMemo(() => {
    const q = query.trim().toLowerCase();
    return clubs.filter((club) => {
      const catMatch = selectedCategory === 'All' || club.category === selectedCategory;
      const textMatch =
        !q ||
        club.name.toLowerCase().includes(q) ||
        club.campus.toLowerCase().includes(q) ||
        club.description.toLowerCase().includes(q) ||
        club.category.toLowerCase().includes(q);
      return catMatch && textMatch;
    });
  }, [clubs, query, selectedCategory]);

  const totalPages = Math.max(1, Math.ceil(filteredClubs.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paginatedClubs = filteredClubs.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const handleCategoryChange = (cat: 'All' | ClubCategory) => {
    setSelectedCategory(cat);
    setPage(1);
  };

  const handleSearchChange = (value: string) => {
    setQuery(value);
    setPage(1);
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Page Header & Search/Filter Bar */}
      <section className="bg-surface-container-lowest border border-outline-variant rounded-md p-6 shadow-sm flex flex-col gap-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex flex-col gap-1">
            <h1 className="font-headline text-[28px] leading-[36px] tracking-[-0.25px] font-bold text-on-surface">
              Explore AAU Clubs
            </h1>
            <p className="font-body text-sm text-on-surface-variant">
              Discover 48 chartered student organizations across all Addis Ababa University campuses.
            </p>
          </div>
        </div>

        <div className="flex flex-col lg:flex-row gap-4 items-stretch lg:items-center justify-between">
          {/* Search Bar */}
          <label className="relative flex-1 max-w-md flex items-center">
            <Search
              className="w-[18px] h-[18px] text-on-surface-variant absolute left-3 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => handleSearchChange(e.target.value)}
              placeholder="Search clubs by name, campus, or focus..."
              className="w-full rounded border border-outline-variant bg-surface-container-lowest pl-10 pr-3.5 py-2.5 text-sm text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:ring-2 focus:ring-primary-container focus:outline-none transition-colors"
            />
          </label>

          {/* Category Filter Chips */}
          <div role="group" aria-label="Filter by category" className="flex flex-wrap items-center gap-2">
            {CATEGORIES.map((cat) => {
              const isSelected = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => handleCategoryChange(cat)}
                  className={`px-3.5 py-1.5 rounded-full font-label text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    isSelected
                      ? 'bg-primary text-on-primary'
                      : 'bg-surface-container-low text-on-surface-variant hover:bg-primary-container hover:text-on-primary-container'
                  }`}
                >
                  {cat === 'All' ? `All (${clubs.length})` : cat}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Club Cards Grid */}
      {paginatedClubs.length === 0 ? (
        <section className="bg-surface-container-lowest border border-outline-variant rounded-md p-10 text-center flex flex-col items-center gap-3">
          <p className="font-title text-base font-semibold text-on-surface">No clubs match your filter</p>
          <p className="text-sm text-on-surface-variant">Try clearing your search or selecting another category.</p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setSelectedCategory('All');
            }}
            className="px-4 py-2 rounded bg-primary text-on-primary text-sm font-semibold cursor-pointer"
          >
            Reset Filters
          </button>
        </section>
      ) : (
        <section aria-label="Club Directory Results" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 items-stretch">
          {paginatedClubs.map((club) => {
            const joinedOrRequested = Boolean(club.membershipStatus);
            const badgeStyle =
              club.category === 'Technology'
                ? 'bg-primary-container text-on-primary-container'
                : club.category === 'Academic'
                ? 'bg-secondary-container text-on-secondary-container border border-gold'
                : club.category === 'Volunteer'
                ? 'bg-success-container text-on-success-container'
                : club.category === 'Arts & Culture'
                ? 'bg-warning-container text-on-warning-container'
                : 'bg-surface-container-low text-on-surface-variant';

            const iconBoxStyle =
              club.category === 'Technology'
                ? 'bg-primary-container text-on-primary-container'
                : club.category === 'Academic'
                ? 'bg-secondary-container text-on-secondary-container'
                : club.category === 'Volunteer'
                ? 'bg-success-container text-on-success-container'
                : club.category === 'Arts & Culture'
                ? 'bg-warning-container text-on-warning-container'
                : 'bg-surface-container text-on-primary-container';

            return (
              <article
                key={club.id}
                className="h-full bg-surface-container-lowest border border-outline-variant rounded-md p-6 shadow-sm flex flex-col justify-between gap-4"
              >
                <div className="flex flex-col gap-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className={`w-11 h-11 rounded-md flex items-center justify-center shrink-0 ${iconBoxStyle}`}>
                        <ClubIcon iconName={club.iconName} className="w-6 h-6" />
                      </div>
                      <div className="flex flex-col gap-0.5">
                        <h2 className="font-label text-sm font-semibold text-on-surface">{club.name}</h2>
                        <span className="font-body text-xs text-on-surface-variant tabular-nums">
                          {club.campus} · {club.memberCount} Members
                        </span>
                      </div>
                    </div>
                  </div>
                  <span className={`self-start px-2.5 py-0.5 rounded-full font-label text-xs font-semibold ${badgeStyle}`}>
                    {club.category}
                  </span>
                  <p className="font-body text-sm text-on-surface-variant text-pretty">{club.description}</p>
                </div>

                <footer className="pt-3 border-t border-outline-variant flex items-center justify-end">
                  <button
                    type="button"
                    disabled={joinedOrRequested}
                    onClick={() => requestJoinClub(club.id)}
                    className={`w-full px-4 py-2 rounded font-label text-sm font-semibold transition-colors ${
                      joinedOrRequested
                        ? 'bg-surface-container text-on-surface-variant opacity-80 cursor-not-allowed'
                        : 'bg-primary text-on-primary hover:bg-primary-hover cursor-pointer'
                    }`}
                  >
                    {club.membershipStatus === 'Requested'
                      ? 'Request Sent'
                      : club.membershipStatus
                      ? club.membershipStatus
                      : 'Request to Join'}
                  </button>
                </footer>
              </article>
            );
          })}
        </section>
      )}

      {/* Pagination */}
      <nav
        aria-label="Pagination"
        className="bg-surface-container-lowest border border-outline-variant rounded-md px-5 py-3.5 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-3"
      >
        <span className="font-body text-xs text-on-surface-variant tabular-nums">
          Showing {filteredClubs.length === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1}–
          {Math.min(currentPage * PAGE_SIZE, filteredClubs.length)} of {filteredClubs.length} matching clubs
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={currentPage <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className={`px-3 py-1.5 rounded border border-outline-variant font-label text-xs font-semibold ${
              currentPage <= 1
                ? 'bg-surface-container-low text-on-surface-variant cursor-not-allowed opacity-60'
                : 'text-primary hover:bg-primary-container cursor-pointer'
            }`}
          >
            Previous
          </button>
          {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((p) => (
            <button
              key={p}
              type="button"
              aria-current={p === currentPage ? 'page' : undefined}
              onClick={() => setPage(p)}
              className={`px-3 py-1.5 rounded font-label text-xs font-semibold tabular-nums cursor-pointer ${
                p === currentPage
                  ? 'bg-primary text-on-primary'
                  : 'border border-outline-variant text-on-surface hover:bg-surface-container-low'
              }`}
            >
              {p}
            </button>
          ))}
          <button
            type="button"
            disabled={currentPage >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className={`px-3 py-1.5 rounded border border-outline-variant font-label text-xs font-semibold ${
              currentPage >= totalPages
                ? 'bg-surface-container-low text-on-surface-variant cursor-not-allowed opacity-60'
                : 'text-primary hover:bg-primary-container cursor-pointer'
            }`}
          >
            Next
          </button>
        </div>
      </nav>
    </div>
  );
};
