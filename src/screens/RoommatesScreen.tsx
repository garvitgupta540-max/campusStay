import { useState } from 'react';
import { MessageSquare, Users } from 'lucide-react';
import type { RoommateProfile } from '../types';
import { Avatar } from '../components/Media';

interface RoommatesScreenProps {
  roommates: RoommateProfile[];
  savedRoommateIds: string[];
  onToggleSaveRoommate: (id: string) => void;
  onConnectRoommate: (roommate: RoommateProfile) => void;
  onEditPreferences: () => void;
}

const FILTER_CHIPS = [
  { id: 'all', label: 'All Matches' },
  { id: 'veg', label: 'Vegetarian' },
  { id: 'early', label: 'Early Riser' },
  { id: 'nonsmoker', label: 'Non-smoker' },
  { id: 'saved', label: 'Saved' },
];

export function RoommatesScreen({
  roommates,
  savedRoommateIds,
  onToggleSaveRoommate,
  onConnectRoommate,
  onEditPreferences,
}: RoommatesScreenProps) {
  const [filter, setFilter] = useState('all');

  const visibleRoommates = roommates.filter((rm) => {
    if (filter === 'all') return true;
    if (filter === 'saved') return savedRoommateIds.includes(rm.id);
    return rm.filterKeys.includes(filter);
  });

  return (
    <div className="min-h-screen bg-background pb-24 lg:pb-12">
      {/* Mobile Header */}
      <header className="gpu-layer lg:hidden sticky top-0 z-20 bg-surface/95 backdrop-blur-md border-b border-outline-variant px-4 py-2.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-full bg-secondary text-white flex items-center justify-center shrink-0">
            <Users className="w-[18px] h-[18px]" aria-hidden="true" />
          </div>
          <div className="flex flex-col">
            <span className="font-label text-[11px] font-semibold text-on-surface-variant leading-none">
              Roommate match
            </span>
            <span className="font-title text-sm font-semibold text-on-surface">
              Pune Students
            </span>
          </div>
        </div>
        <button
          type="button"
          onClick={onEditPreferences}
          className="px-3 py-1.5 rounded-full bg-secondary-container text-on-secondary-container font-label text-xs font-semibold whitespace-nowrap shrink-0"
        >
          Edit Preferences
        </button>
      </header>

      <main className="max-w-7xl mx-auto px-4 lg:px-6 pt-5 lg:pt-8 flex flex-col gap-5 lg:gap-6">
        <div className="hidden lg:flex items-end justify-between gap-6">
          <div className="flex flex-col gap-1">
            <h1 className="font-display text-3xl font-bold tracking-[-0.02em] text-on-surface">
              Find a compatible roommate
            </h1>
            <p className="font-body text-sm text-on-surface-variant">
              Matched by college proximity, monthly budget, food habits, and daily schedule.
            </p>
          </div>
          <button
            type="button"
            onClick={onEditPreferences}
            className="px-4 py-2 rounded-xl bg-secondary-container text-on-secondary-container font-label text-xs font-semibold hover:opacity-90 whitespace-nowrap shrink-0"
          >
            Edit Preferences
          </button>
        </div>

        {/* Preference Filter Strip */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar -mx-4 px-4 lg:mx-0 lg:px-0">
          {FILTER_CHIPS.map((chip) => {
            const active = filter === chip.id;
            return (
              <button
                key={chip.id}
                type="button"
                onClick={() => setFilter(chip.id)}
                className={`shrink-0 px-4 py-2 rounded-full font-label text-xs font-semibold transition-[background-color,color,border-color,box-shadow] duration-150 whitespace-nowrap ${
                  active
                    ? 'bg-primary text-on-primary shadow-[var(--shadow-primary)]'
                    : 'bg-surface border border-outline-variant/80 text-on-surface hover:bg-surface-container-low'
                }`}
              >
                {chip.label}
              </button>
            );
          })}
        </div>

        {visibleRoommates.length === 0 ? (
          <div className="bg-surface border border-outline-variant rounded-2xl p-10 text-center flex flex-col items-center gap-3">
            <p className="font-title text-base font-semibold text-on-surface">
              No profiles match this filter
            </p>
            <button
              type="button"
              onClick={() => setFilter('all')}
              className="px-4 py-2 rounded-xl bg-primary-container text-on-primary-container font-label text-xs font-semibold"
            >
              Show all matches
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 lg:gap-5">
            {visibleRoommates.map((rm) => {
              const saved = savedRoommateIds.includes(rm.id);
              return (
                <article
                  key={rm.id}
                  className="interactive-card bg-surface border border-outline-variant/85 rounded-3xl p-6 flex flex-col justify-between gap-5 shadow-[var(--shadow-card)] hover:border-primary/45"
                >
                  <div className="flex flex-col gap-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <Avatar
                          name={rm.name}
                          initials={rm.initials}
                          src={rm.avatarUrl}
                          tone={rm.tone}
                          size="lg"
                        />
                        <div className="flex flex-col gap-0.5 min-w-0">
                          <h2 className="font-title text-base font-semibold text-on-surface truncate">
                            {rm.name}
                          </h2>
                          <p className="font-body text-xs text-on-surface-variant">
                            {rm.college} · {rm.course}
                          </p>
                        </div>
                      </div>
                      <span className="shrink-0 text-xs font-label font-semibold text-on-secondary-container tabular-nums">
                        {rm.sharedCount}
                      </span>
                    </div>

                    <p className="font-body text-sm leading-relaxed text-on-surface-variant text-pretty">
                      {rm.bio}
                    </p>

                    <div className="grid grid-cols-3 divide-x divide-outline-variant/70 border-y border-outline-variant/70 py-3">
                      <div className="pr-3 flex flex-col gap-0.5">
                        <span className="font-label text-[11px] font-semibold text-on-surface-variant">
                          Budget
                        </span>
                        <span className="font-mono text-xs font-medium text-on-surface tabular-nums">
                          {rm.budgetRange}
                        </span>
                      </div>
                      <div className="px-3 flex flex-col gap-0.5">
                        <span className="font-label text-[11px] font-semibold text-on-surface-variant">
                          Area
                        </span>
                        <span className="font-label text-xs font-semibold text-on-surface truncate">
                          {rm.area}
                        </span>
                      </div>
                      <div className="pl-3 flex flex-col gap-0.5">
                        <span className="font-label text-[11px] font-semibold text-on-surface-variant">
                          Move-in
                        </span>
                        <span className="font-label text-xs font-semibold text-on-surface">
                          {rm.moveIn}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-label font-semibold text-on-surface-variant">
                      {rm.tags.map((tag, idx) => (
                        <span key={tag} className="inline-flex items-center gap-2">
                          <span
                            className={
                              idx === 0 ? 'text-on-success-container' : 'text-on-surface'
                            }
                          >
                            {tag}
                          </span>
                          {idx < rm.tags.length - 1 && (
                            <span className="text-outline" aria-hidden="true">·</span>
                          )}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={() => onConnectRoommate(rm)}
                      className="btn-primary-elevated flex-1 min-h-[42px] inline-flex items-center justify-center gap-1.5 bg-primary text-on-primary px-4 py-2 rounded-xl font-label text-xs font-semibold"
                    >
                      <MessageSquare className="w-4 h-4" aria-hidden="true" />
                      <span>Connect</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleSaveRoommate(rm.id)}
                      className={`min-h-[42px] px-4 py-2 rounded-xl font-label text-xs font-semibold transition-colors ${
                        saved
                          ? 'bg-primary-container text-on-primary-container'
                          : 'bg-surface-container-low text-on-surface hover:bg-surface-container'
                      }`}
                    >
                      {saved ? 'Saved' : 'Save'}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        <p className="text-center font-body text-xs text-on-surface-variant pt-2">
          Shared preference counts are based on your self-selected habits to help start a conversation.
        </p>
      </main>
    </div>
  );
}
