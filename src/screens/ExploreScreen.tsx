import { useState } from 'react';
import { Heart, Home, SlidersHorizontal } from 'lucide-react';
import { formatINR } from '../data/seed';
import type { CampusKey, PropertyListing, PropertyType } from '../types';
import { SafeImage } from '../components/Media';

interface ExploreScreenProps {
  listings: PropertyListing[];
  savedIds: string[];
  onToggleSave: (id: string) => void;
  onOpenListing: (id: string) => void;
  initialCampus?: CampusKey;
  initialType?: 'all' | PropertyType;
  initialQuery?: string;
}

const AMENITY_FILTERS = [
  'Furnished',
  'Wi-Fi',
  'AC',
  'Washing Machine',
  'Meals Included',
];

export function ExploreScreen({
  listings,
  savedIds,
  onToggleSave,
  onOpenListing,
  initialCampus = 'all',
  initialType = 'all',
  initialQuery = '',
}: ExploreScreenProps) {
  const [filtersOpen, setFiltersOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
  );
  const [city, setCity] = useState('Pune');
  const [campus, setCampus] = useState<CampusKey>(initialCampus);
  const [minRent, setMinRent] = useState(6000);
  const [maxRent, setMaxRent] = useState(15000);
  const [maxDistance, setMaxDistance] = useState(3);
  const [propType, setPropType] = useState<'all' | PropertyType>(initialType);
  const [selectedAmenities, setSelectedAmenities] = useState<string[]>([]);
  const [sortBy, setSortBy] = useState<'nearest' | 'low' | 'high'>('nearest');
  const [query, setQuery] = useState(initialQuery);

  const toggleAmenity = (amenity: string) => {
    setSelectedAmenities((prev) =>
      prev.includes(amenity) ? prev.filter((item) => item !== amenity) : [...prev, amenity]
    );
  };

  const resetFilters = () => {
    setCity('Pune');
    setCampus('all');
    setMinRent(5000);
    setMaxRent(20000);
    setMaxDistance(5);
    setPropType('all');
    setSelectedAmenities([]);
    setQuery('');
  };

  const filteredListings = listings
    .filter((item) => {
      if (city !== 'All' && item.city !== city) return false;
      if (campus !== 'all' && item.campusTag !== campus) return false;
      if (propType !== 'all' && item.type !== propType) return false;
      if (item.rent < minRent || item.rent > maxRent) return false;
      if (item.distanceKm > maxDistance) return false;
      if (
        selectedAmenities.length > 0 &&
        !selectedAmenities.every((am) => item.amenities.includes(am))
      ) {
        return false;
      }
      if (query.trim()) {
        const hay = `${item.title} ${item.locality} ${item.campusName} ${item.address}`.toLowerCase();
        if (!hay.includes(query.trim().toLowerCase())) return false;
      }
      return true;
    })
    .sort((a, b) => {
      if (sortBy === 'low') return a.rent - b.rent;
      if (sortBy === 'high') return b.rent - a.rent;
      return a.distanceKm - b.distanceKm;
    });

  return (
    <div className="min-h-screen bg-background pb-36 lg:pb-12">
      {/* Mobile Header */}
      <header className="gpu-layer lg:hidden sticky top-0 z-20 bg-surface/95 backdrop-blur-md border-b border-outline-variant px-4 py-2.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-full bg-primary text-on-primary flex items-center justify-center shrink-0">
            <Home className="w-[18px] h-[18px]" aria-hidden="true" />
          </div>
          <div className="flex flex-col min-w-0">
            <span className="font-label text-[11px] font-semibold text-on-surface-variant leading-none">
              Explore stays
            </span>
            <span className="font-title text-sm font-semibold text-on-surface truncate">
              {city} · {campus === 'all' ? 'All Colleges' : campus.toUpperCase()}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setFiltersOpen((prev) => !prev)}
          aria-expanded={filtersOpen}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-primary-container text-on-primary-container font-label text-xs font-semibold whitespace-nowrap shrink-0"
        >
          <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Filters</span>
        </button>
      </header>

      <div className="max-w-7xl mx-auto lg:px-6 lg:py-8 lg:grid lg:grid-cols-12 lg:gap-8 items-start">
        {/* Filter Drawer / Desktop Sidebar */}
        <aside
          className={`${
            filtersOpen ? 'flex' : 'hidden lg:flex'
          } lg:col-span-4 xl:col-span-3 bg-surface border-b lg:border border-outline-variant/85 lg:rounded-3xl p-4 lg:p-5 flex-col gap-4 lg:sticky lg:top-24 lg:shadow-[var(--shadow-card-subtle)]`}
        >
          <div className="hidden lg:flex items-center justify-between">
            <h1 className="font-title text-base font-semibold text-on-surface">
              Filter stays
            </h1>
            <button
              type="button"
              onClick={resetFilters}
              className="text-xs font-label font-semibold text-primary hover:underline"
            >
              Reset
            </button>
          </div>

          <label className="flex flex-col gap-1">
            <span className="font-label text-xs font-semibold text-on-surface-variant">
              Search locality or PG
            </span>
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Viman Nagar, Kothrud..."
              className="w-full rounded-xl border border-outline-variant bg-surface px-3 py-2 text-xs text-on-surface placeholder:text-muted focus:border-primary focus:outline-none"
            />
          </label>

          <div className="grid grid-cols-2 gap-2.5">
            <label className="flex flex-col gap-1">
              <span className="font-label text-xs font-semibold text-on-surface-variant">
                City
              </span>
              <select
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full rounded-xl border border-outline-variant bg-surface px-2.5 py-2 text-xs text-on-surface focus:border-primary focus:outline-none"
              >
                <option value="Pune">Pune</option>
                <option value="Bengaluru">Bengaluru</option>
                <option value="Delhi NCR">Delhi NCR</option>
                <option value="All">All Cities</option>
              </select>
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-xs font-semibold text-on-surface-variant">
                College
              </span>
              <select
                value={campus}
                onChange={(e) => setCampus(e.target.value as CampusKey)}
                className="w-full rounded-xl border border-outline-variant bg-surface px-2.5 py-2 text-xs text-on-surface focus:border-primary focus:outline-none"
              >
                <option value="all">All Colleges</option>
                <option value="symbiosis">Symbiosis</option>
                <option value="mitwpu">MIT-WPU</option>
                <option value="coep">COEP Tech</option>
              </select>
            </label>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <label className="flex flex-col gap-1">
              <span className="font-label text-[11px] font-semibold text-on-surface-variant">
                Min Rent
              </span>
              <input
                type="number"
                step={500}
                value={minRent}
                onChange={(e) => setMinRent(Number(e.target.value) || 0)}
                className="w-full rounded-xl border border-outline-variant bg-surface px-2 py-1.5 font-mono text-xs text-on-surface tabular-nums focus:border-primary focus:outline-none"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-[11px] font-semibold text-on-surface-variant">
                Max Rent
              </span>
              <input
                type="number"
                step={500}
                value={maxRent}
                onChange={(e) => setMaxRent(Number(e.target.value) || 30000)}
                className="w-full rounded-xl border border-outline-variant bg-surface px-2 py-1.5 font-mono text-xs text-on-surface tabular-nums focus:border-primary focus:outline-none"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-[11px] font-semibold text-on-surface-variant">
                Max Dist.
              </span>
              <select
                value={maxDistance}
                onChange={(e) => setMaxDistance(Number(e.target.value))}
                className="w-full rounded-xl border border-outline-variant bg-surface px-2 py-1.5 text-xs text-on-surface tabular-nums focus:border-primary focus:outline-none"
              >
                <option value={1}>1 km</option>
                <option value={3}>3 km</option>
                <option value={5}>5 km</option>
              </select>
            </label>
          </div>

          <div className="flex flex-col gap-1.5">
            <span className="font-label text-xs font-semibold text-on-surface-variant">
              Stay Type
            </span>
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'all', label: 'All Types' },
                  { id: 'flat', label: 'Shared Flat' },
                  { id: 'pg', label: 'PG / Hostel' },
                  { id: 'single', label: 'Single Room' },
                ] as const
              ).map((item) => {
                const active = propType === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setPropType(item.id)}
                    className={`px-3 py-1.5 rounded-full font-label text-xs font-semibold whitespace-nowrap transition-colors ${
                      active
                        ? 'bg-primary text-on-primary'
                        : 'bg-surface border border-outline-variant text-on-surface hover:bg-surface-container-low'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <span className="font-label text-xs font-semibold text-on-surface-variant">
              Amenities
            </span>
            <div className="flex flex-wrap gap-1.5">
              {AMENITY_FILTERS.map((amenity) => {
                const active = selectedAmenities.includes(amenity);
                return (
                  <button
                    key={amenity}
                    type="button"
                    onClick={() => toggleAmenity(amenity)}
                    className={`px-2.5 py-1 rounded-full font-label text-xs font-semibold transition-colors ${
                      active
                        ? 'bg-primary-container text-on-primary-container border border-primary/30'
                        : 'bg-surface-container-low text-on-surface hover:bg-surface-container'
                    }`}
                  >
                    {amenity}
                  </button>
                );
              })}
            </div>
          </div>
        </aside>

        {/* Results Grid */}
        <main className="lg:col-span-8 xl:col-span-9 px-4 lg:px-0 pt-5 lg:pt-0 flex flex-col gap-4 lg:gap-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="font-body text-sm text-on-surface-variant">
              Showing{' '}
              <span className="font-semibold text-on-surface tabular-nums">
                {filteredListings.length}{' '}
                {filteredListings.length === 1 ? 'verified stay' : 'verified stays'}
              </span>
            </p>
            <label className="inline-flex items-center gap-2 text-xs font-label font-semibold text-primary">
              <span className="sr-only">Sort listings</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                className="bg-transparent border-0 text-xs font-label font-semibold text-primary focus:outline-none cursor-pointer"
              >
                <option value="nearest">Sort: Nearest first</option>
                <option value="low">Sort: Rent low to high</option>
                <option value="high">Sort: Rent high to low</option>
              </select>
            </label>
          </div>

          {filteredListings.length === 0 ? (
            <div className="bg-surface border border-outline-variant rounded-2xl p-10 flex flex-col items-center justify-center text-center gap-3">
              <p className="font-title text-base font-semibold text-on-surface">
                No stays match these filters
              </p>
              <p className="font-body text-sm text-on-surface-variant max-w-sm">
                Try increasing your max rent or distance radius to explore more verified homes.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="px-4 py-2 rounded-xl bg-primary text-on-primary font-label text-xs font-semibold hover:opacity-95"
              >
                Reset filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 lg:gap-5">
              {filteredListings.map((item) => {
                const isSaved = savedIds.includes(item.id);
                return (
                  <article
                    key={item.id}
                    className="group interactive-card bg-surface border border-outline-variant/80 rounded-3xl p-3 flex flex-col gap-3 shadow-[var(--shadow-card)] hover:border-primary/45"
                  >
                    <div className="photo-frame rounded-[14px] aspect-[16/10]">
                      <button
                        type="button"
                        onClick={() => onOpenListing(item.id)}
                        className="w-full h-full block"
                        aria-label={`View ${item.title}`}
                      >
                        <SafeImage
                          src={item.images[0]}
                          alt={item.title}
                          className="w-full h-full object-cover transition-transform duration-500 ease-[var(--ease-out-expo)] group-hover:scale-[1.05]"
                        />
                      </button>
                      <button
                        type="button"
                        onClick={() => onToggleSave(item.id)}
                        aria-label={isSaved ? 'Remove from saved' : 'Save listing'}
                        aria-pressed={isSaved}
                        className={`absolute top-2.5 right-2.5 w-9 h-9 rounded-full bg-surface/90 backdrop-blur-md flex items-center justify-center shadow-[var(--shadow-floating)] transition-transform duration-150 active:scale-90 ${
                          isSaved ? 'text-error' : 'text-on-surface hover:text-error'
                        }`}
                      >
                        <Heart
                          className="w-[18px] h-[18px]"
                          fill={isSaved ? 'currentColor' : 'none'}
                          aria-hidden="true"
                        />
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => onOpenListing(item.id)}
                      className="text-left flex flex-col gap-1 px-0.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <h2 className="font-title text-base font-semibold text-on-surface truncate">
                          {item.shortTitle}
                        </h2>
                        <span className="font-mono text-xs font-medium text-primary tabular-nums shrink-0">
                          {formatINR(item.rent)}/mo
                        </span>
                      </div>
                      <p className="font-body text-xs text-on-surface-variant tabular-nums">
                        {item.locality} · {item.distanceKm.toFixed(1)} km from {item.campusName}
                      </p>
                    </button>

                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-outline-variant/60 px-0.5 text-xs">
                      <span
                        className={`font-label font-semibold ${
                          item.badgeTone === 'success'
                            ? 'text-on-success-container'
                            : 'text-on-secondary-container'
                        }`}
                      >
                        {item.badgeText}
                      </span>
                      <span className="text-on-surface-variant truncate">{item.roomSummary}</span>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
