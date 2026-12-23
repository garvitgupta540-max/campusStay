import { useState } from 'react';
import {
  BedDouble,
  Bell,
  Building2,
  ChevronDown,
  GraduationCap,
  Heart,
  Home,
  Search,
  SlidersHorizontal,
  Users,
} from 'lucide-react';
import { STUDENT_HUBS, formatINR } from '../data/seed';
import type { CampusKey, PropertyListing, PropertyType, UserProfile } from '../types';
import { Avatar, KothrudIllustration, SafeImage } from '../components/Media';

interface HomeScreenProps {
  user: UserProfile;
  listings: PropertyListing[];
  savedIds: string[];
  onToggleSave: (id: string) => void;
  onSelectHub: (hub: string) => void;
  onOpenListing: (id: string) => void;
  onOpenExplore: (preset?: { campus?: CampusKey; type?: 'all' | PropertyType; query?: string }) => void;
  onOpenRoommates: () => void;
  onOpenShareFlat: () => void;
  onOpenProfile: () => void;
}

const CAMPUS_CHIPS: { id: CampusKey; label: string; showIcon?: boolean }[] = [
  { id: 'all', label: 'All Campuses' },
  { id: 'symbiosis', label: 'Symbiosis', showIcon: true },
  { id: 'mitwpu', label: 'MIT-WPU', showIcon: true },
  { id: 'coep', label: 'COEP Tech', showIcon: true },
];

export function HomeScreen({
  user,
  listings,
  savedIds,
  onToggleSave,
  onSelectHub,
  onOpenListing,
  onOpenExplore,
  onOpenRoommates,
  onOpenShareFlat,
  onOpenProfile,
}: HomeScreenProps) {
  const [hubDrawerOpen, setHubDrawerOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [activeCampus, setActiveCampus] = useState<CampusKey>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const firstName = user.name.split(' ')[0] || 'Student';
  const shortCollege = user.college.includes('MIT-WPU')
    ? 'MIT-WPU'
    : user.college.split(' ')[0];

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredRecommended = listings.filter((item) => {
    const matchesCampus = activeCampus === 'all' || item.campusTag === activeCampus;
    const matchesQuery =
      !normalizedQuery ||
      `${item.title} ${item.locality} ${item.campusName} ${item.roomSummary} ${item.rent}`
        .toLowerCase()
        .includes(normalizedQuery);
    return matchesCampus && matchesQuery;
  });

  const primaryCards = filteredRecommended.filter((item) => item.id !== 'prop-kothrud-pg');
  const nearbyMitListings = listings.filter((item) => item.campusTag === 'mitwpu' && item.addedToday);
  const popularHubs = STUDENT_HUBS.slice(0, 2);

  return (
    <div className="min-h-screen bg-background pb-36 lg:pb-12">
      {/* Mobile Compact App Bar */}
      <header className="gpu-layer lg:hidden sticky top-0 z-20 bg-surface/95 backdrop-blur-md border-b border-outline-variant px-4 py-2.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-full bg-primary text-on-primary flex items-center justify-center shrink-0">
            <Home className="w-[18px] h-[18px]" aria-hidden="true" />
          </div>
          <button
            type="button"
            onClick={() => setHubDrawerOpen((prev) => !prev)}
            className="flex flex-col items-start text-left min-w-0"
            aria-expanded={hubDrawerOpen}
            aria-label="Change city and locality"
          >
            <span className="font-label text-[11px] font-semibold text-on-surface-variant leading-none">
              Your hub
            </span>
            <span className="flex items-center gap-1 font-title text-sm font-semibold text-on-surface truncate max-w-[185px]">
              <span className="truncate">{user.hub}</span>
              <ChevronDown className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
            </span>
          </button>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setNotificationsOpen((prev) => !prev)}
            aria-label="Notifications"
            className="relative inline-flex items-center justify-center w-10 h-10 rounded-full bg-surface border border-outline-variant text-on-surface hover:bg-surface-container-low transition-colors"
          >
            <Bell className="w-[18px] h-[18px]" aria-hidden="true" />
            {!notificationsOpen && (
              <span className="absolute top-2.5 right-2.5 w-1.5 h-1.5 rounded-full bg-error" />
            )}
          </button>
          <button
            type="button"
            onClick={onOpenProfile}
            aria-label={`Open ${firstName}'s profile`}
            className="rounded-full"
          >
            <Avatar
              name={user.name}
              initials={firstName.slice(0, 2).toUpperCase()}
              src={user.avatarUrl}
              size="sm"
            />
          </button>
        </div>
      </header>

      {/* Hub Drawer */}
      {hubDrawerOpen && (
        <div className="bg-surface border-b border-outline-variant px-4 lg:px-6 py-3">
          <div className="max-w-7xl mx-auto">
            <p className="font-label text-xs font-semibold text-on-surface-variant mb-2">
              Switch student hub
            </p>
            <div className="flex flex-wrap gap-2">
              {STUDENT_HUBS.map((hub) => {
                const active = user.hub === hub.label;
                return (
                  <button
                    key={hub.id}
                    type="button"
                    onClick={() => {
                      onSelectHub(hub.label);
                      setHubDrawerOpen(false);
                    }}
                    className={`px-3.5 py-1.5 rounded-full font-label text-xs font-semibold transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-primary text-on-primary'
                        : 'bg-surface-container-low text-on-surface hover:bg-surface-container'
                    }`}
                  >
                    {hub.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Notifications Popover Bar */}
      {notificationsOpen && (
        <div className="bg-primary-container border-b border-outline-variant px-4 lg:px-6 py-3">
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-4 text-xs">
            <span className="text-on-primary-container font-medium">
              Rohan Kulkarni invited you to visit 2BHK Furnished Flat tomorrow at 5 PM.
            </span>
            <button
              type="button"
              onClick={() => setNotificationsOpen(false)}
              className="font-label font-semibold text-primary hover:underline shrink-0"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      <main className="max-w-7xl mx-auto px-4 lg:px-6 pt-5 lg:pt-8 flex flex-col gap-6 lg:gap-9">
        {/* Hero Greeting + Search Strip */}
        <section className="flex flex-col gap-5 lg:gap-6 overflow-x-clip">
          <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
            <div className="flex flex-col gap-1.5">
              <div className="hidden lg:flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setHubDrawerOpen((prev) => !prev)}
                  className="inline-flex items-center gap-1 text-xs font-label font-semibold text-primary hover:underline"
                >
                  <span>{user.hub}</span>
                  <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
                <span className="text-muted text-xs" aria-hidden="true">·</span>
                <span className="text-xs text-on-surface-variant">
                  Zero brokerage verified stays
                </span>
              </div>
              <h1 className="font-display text-[28px] leading-[34px] lg:text-[36px] lg:leading-[42px] font-bold tracking-[-0.02em] text-on-surface text-balance">
                Find your campus home, {firstName}
              </h1>
              <p className="font-body text-sm lg:text-[15px] text-on-surface-variant tabular-nums">
                {user.course} · {shortCollege} · Budget up to {formatINR(user.budget)}/mo
              </p>
            </div>

            {/* Search Bar */}
            <form
              role="search"
              onSubmit={(e) => {
                e.preventDefault();
                onOpenExplore({ campus: activeCampus, query: searchQuery });
              }}
              className="w-full lg:max-w-md flex items-center gap-2.5 bg-surface/95 backdrop-blur-sm border border-outline-variant/85 rounded-2xl px-4 py-3 shadow-[var(--shadow-card)] focus-within:border-primary focus-within:ring-4 focus-within:ring-primary/10 transition-[border-color,box-shadow]"
            >
              <Search className="w-5 h-5 text-on-surface-variant shrink-0" aria-hidden="true" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                aria-label="Search college, area, or PG"
                placeholder="Search college, locality, or PG..."
                className="w-full bg-transparent border-0 p-0 text-sm text-on-surface placeholder:text-muted focus:outline-none"
              />
              <button
                type="submit"
                aria-label="Filter listings"
                className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-surface-container-low text-on-surface hover:bg-surface-container transition-colors shrink-0"
              >
                <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
              </button>
            </form>
          </div>

          {/* College Discovery Tabs */}
          <div
            className="flex items-center gap-2 overflow-x-auto no-scrollbar -mx-4 px-4 lg:mx-0 lg:px-0"
            role="tablist"
            aria-label="Filter by college"
          >
            {CAMPUS_CHIPS.map((chip) => {
              const active = activeCampus === chip.id;
              return (
                <button
                  key={chip.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveCampus(chip.id)}
                  className={`shrink-0 inline-flex items-center gap-1.5 px-4 py-2 rounded-full font-label text-xs font-semibold transition-[background-color,color,border-color,box-shadow] duration-150 whitespace-nowrap ${
                    active
                      ? 'bg-primary text-on-primary shadow-[var(--shadow-primary)]'
                      : 'bg-surface border border-outline-variant/80 text-on-surface hover:bg-surface-container-low'
                  }`}
                >
                  {chip.showIcon && (
                    <GraduationCap
                      className={`w-3.5 h-3.5 ${active ? 'text-on-primary' : 'text-primary'}`}
                      aria-hidden="true"
                    />
                  )}
                  <span>{chip.label}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* 4-Way Quick Actions */}
        <section aria-label="Quick actions" className="grid grid-cols-2 lg:grid-cols-4 gap-3 lg:gap-4">
          <button
            type="button"
            onClick={() => onOpenExplore({ type: 'flat' })}
            className="interactive-card text-left bg-surface border border-outline-variant/80 rounded-2xl p-4 flex flex-col gap-3 shadow-[var(--shadow-card-subtle)] hover:border-primary/60"
          >
            <div className="w-10 h-10 rounded-xl bg-primary-container text-on-primary-container flex items-center justify-center">
              <Building2 className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="flex flex-col gap-0.5">
              <h2 className="font-title text-base font-semibold text-on-surface">
                Find a Flat
              </h2>
              <p className="font-body text-xs text-on-surface-variant tabular-nums">
                140+ verified
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={onOpenRoommates}
            className="interactive-card text-left bg-surface border border-outline-variant/80 rounded-2xl p-4 flex flex-col gap-3 shadow-[var(--shadow-card-subtle)] hover:border-secondary/60"
          >
            <div className="w-10 h-10 rounded-xl bg-secondary-container text-on-secondary-container flex items-center justify-center">
              <Users className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="flex flex-col gap-0.5">
              <h2 className="font-title text-base font-semibold text-on-surface">
                Find Roommate
              </h2>
              <p className="font-body text-xs text-on-surface-variant tabular-nums">
                85+ profiles
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={onOpenShareFlat}
            className="interactive-card text-left bg-surface border border-outline-variant/80 rounded-2xl p-4 flex flex-col gap-3 shadow-[var(--shadow-card-subtle)] hover:border-success/60"
          >
            <div className="w-10 h-10 rounded-xl bg-success-container text-on-success-container flex items-center justify-center">
              <Home className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="flex flex-col gap-0.5">
              <h2 className="font-title text-base font-semibold text-on-surface">
                Upload a Flat
              </h2>
              <p className="font-body text-xs text-on-surface-variant">
                Post room or bed
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onOpenExplore({ type: 'pg' })}
            className="interactive-card text-left bg-surface border border-outline-variant/80 rounded-2xl p-4 flex flex-col gap-3 shadow-[var(--shadow-card-subtle)] hover:border-warning/60"
          >
            <div className="w-10 h-10 rounded-xl bg-warning-container text-on-warning-container flex items-center justify-center">
              <BedDouble className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="flex flex-col gap-0.5">
              <h2 className="font-title text-base font-semibold text-on-surface">
                PG &amp; Hostels
              </h2>
              <p className="font-body text-xs text-on-surface-variant">
                Meals &amp; Wi-Fi
              </p>
            </div>
          </button>
        </section>

        {/* Recommended Properties */}
        <section className="flex flex-col gap-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-headline text-xl font-bold text-on-surface">
              Recommended for you
            </h2>
            <button
              type="button"
              onClick={() => onOpenExplore({ campus: activeCampus })}
              className="font-label text-xs font-semibold text-primary hover:underline whitespace-nowrap"
            >
              See all
            </button>
          </div>

          {primaryCards.length === 0 ? (
            <div className="bg-surface border border-outline-variant rounded-2xl p-8 text-center flex flex-col items-center gap-3">
              <p className="text-sm text-on-surface-variant">
                No listings match this campus or search filter yet.
              </p>
              <button
                type="button"
                onClick={() => {
                  setActiveCampus('all');
                  setSearchQuery('');
                }}
                className="px-4 py-2 rounded-lg bg-primary-container text-on-primary-container text-xs font-label font-semibold"
              >
                Show all stays
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 lg:gap-5">
              {primaryCards.map((item) => {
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
                        className="w-full h-full block text-left"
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
                        aria-label={isSaved ? `Remove ${item.shortTitle} from saved` : `Save ${item.shortTitle}`}
                        aria-pressed={isSaved}
                        className={`absolute top-2.5 right-2.5 w-9 h-9 rounded-full bg-surface/92 backdrop-blur-md flex items-center justify-center shadow-[var(--shadow-floating)] transition-transform duration-150 active:scale-90 ${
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
                        <h3 className="font-title text-base font-semibold text-on-surface truncate">
                          {item.shortTitle}
                        </h3>
                        <span className="font-mono text-xs font-medium text-primary tabular-nums shrink-0">
                          {formatINR(item.rent)}/mo
                        </span>
                      </div>
                      <p className="font-body text-xs text-on-surface-variant">
                        {item.locality} · {item.distanceLabel}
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
                      <span className="text-on-surface-variant truncate">{item.secondaryTag}</span>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* Bottom Dual Section: Hubs & Nearby */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8">
          {/* Popular Student Hubs */}
          <section className="lg:col-span-7 flex flex-col gap-4">
            <h2 className="font-headline text-xl font-bold text-on-surface">
              Popular student hubs
            </h2>
            <div className="grid grid-cols-2 gap-3 lg:gap-4">
              {popularHubs.map((hub) => (
                <button
                  key={hub.id}
                  type="button"
                  onClick={() => {
                    onSelectHub(hub.label);
                    onOpenExplore({ campus: hub.campusFilter });
                  }}
                  className="group interactive-card photo-frame relative text-left rounded-3xl aspect-[4/3] sm:aspect-[5/4] shadow-[var(--shadow-card)]"
                >
                  {hub.imageUrl ? (
                    <SafeImage
                      src={hub.imageUrl}
                      alt={`${hub.area} student neighborhood`}
                      className="w-full h-full object-cover transition-transform duration-700 ease-[var(--ease-out-expo)] group-hover:scale-[1.06]"
                    />
                  ) : (
                    <div className="w-full h-full">
                      <KothrudIllustration />
                    </div>
                  )}
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/82 via-black/40 to-transparent flex flex-col justify-end gap-0.5 p-4 lg:p-5 text-white">
                    <h3 className="font-title text-base lg:text-lg font-semibold tracking-tight">
                      {hub.area}
                    </h3>
                    <p className="font-body text-xs text-white/80 tabular-nums">
                      {hub.stayCount} · {hub.priceRange}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </section>

          {/* Nearby MIT-WPU + Share Flat Callout */}
          <div className="lg:col-span-5 flex flex-col gap-5 justify-between">
            <section className="flex flex-col gap-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-headline text-xl font-bold text-on-surface">
                  Nearby MIT-WPU
                </h2>
                <span className="font-label text-xs font-semibold text-on-surface-variant">
                  Added today
                </span>
              </div>

              {nearbyMitListings.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onOpenListing(item.id)}
                  className="interactive-card w-full text-left bg-surface border border-outline-variant/80 rounded-2xl p-3 flex items-center gap-3.5 shadow-[var(--shadow-card-subtle)] hover:border-primary/50"
                >
                  <div className="w-24 h-24 rounded-xl overflow-hidden bg-surface-container-low shrink-0">
                    <SafeImage
                      src={item.images[0]}
                      alt={item.title}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="flex flex-col gap-1 min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-label font-semibold text-on-success-container">
                        Verified PG
                      </span>
                      <span className="font-mono text-xs font-medium text-primary tabular-nums">
                        {formatINR(item.rent)}/mo
                      </span>
                    </div>
                    <h3 className="font-title text-base font-semibold text-on-surface truncate">
                      {item.shortTitle}
                    </h3>
                    <p className="font-body text-xs text-on-surface-variant">
                      {item.locality} · {item.distanceLabel}
                    </p>
                  </div>
                </button>
              ))}
            </section>

            {/* Share Your Flat Callout */}
            <article className="ink-panel rounded-3xl p-6 flex flex-col gap-5 text-white">
              <div className="flex flex-col gap-1.5">
                <h3 className="font-title text-lg font-semibold tracking-tight">
                  Got a spare room in your flat?
                </h3>
                <p className="font-body text-xs lg:text-sm text-white/78 leading-relaxed">
                  Split rent with verified students from your college.
                </p>
              </div>
              <div>
                <button
                  type="button"
                  onClick={onOpenShareFlat}
                  className="btn-primary-elevated inline-flex items-center justify-center gap-2 bg-primary text-on-primary px-5 py-2.5 rounded-xl font-label text-sm font-semibold"
                >
                  <Home className="w-4 h-4" aria-hidden="true" />
                  <span>Post a Bed</span>
                </button>
              </div>
            </article>
          </div>
        </div>
      </main>
    </div>
  );
}
