import {
  Compass,
  Home,
  MessageSquare,
  Plus,
  User,
  Users,
} from 'lucide-react';
import type { ScreenId } from '../types';

interface DesktopTopBarProps {
  currentScreen: ScreenId;
  onNavigate: (screen: ScreenId) => void;
  hasUnreadMessages: boolean;
}

const NAV_ITEMS: { id: ScreenId; label: string; icon: typeof Home }[] = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'explore', label: 'Explore', icon: Compass },
  { id: 'roommates', label: 'Roommates', icon: Users },
  { id: 'messages', label: 'Messages', icon: MessageSquare },
  { id: 'profile', label: 'Profile', icon: User },
];

export function DesktopTopBar({
  currentScreen,
  onNavigate,
  hasUnreadMessages,
}: DesktopTopBarProps) {
  const activeTab: ScreenId =
    currentScreen === 'details'
      ? 'explore'
      : currentScreen === 'admin'
      ? 'profile'
      : currentScreen;

  return (
    <header className="gpu-layer hidden lg:block sticky top-0 z-30 bg-surface/82 backdrop-blur-2xl border-b border-outline-variant/75">
      <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="inline-flex items-center gap-2.5 text-on-surface font-headline text-[19px] font-bold tracking-[-0.02em] whitespace-nowrap shrink-0 group"
        >
          <span className="w-8 h-8 rounded-full bg-primary text-on-primary flex items-center justify-center shrink-0 shadow-[var(--shadow-primary)] ring-1 ring-inset ring-white/25 transition-transform duration-150 group-hover:scale-105">
            <Home className="w-4 h-4" aria-hidden="true" />
          </span>
          <span>CampusStay</span>
        </button>

        <nav aria-label="Primary navigation" className="flex items-center gap-7">
          {NAV_ITEMS.map(({ id, label }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onNavigate(id)}
                className={`relative py-2 text-sm font-label font-semibold whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'text-primary'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                <span>{label}</span>
                {id === 'messages' && hasUnreadMessages && !active && (
                  <span className="ml-1.5 inline-block text-[10px] font-mono text-secondary align-top">
                    1
                  </span>
                )}
                <span
                  aria-hidden="true"
                  className={`absolute inset-x-0 -bottom-[17px] h-[2px] rounded-full bg-primary transition-transform duration-200 origin-center ${
                    active ? 'scale-x-100 opacity-100' : 'scale-x-0 opacity-0'
                  }`}
                />
              </button>
            );
          })}
        </nav>

        <button
          type="button"
          onClick={() => onNavigate('share-flat')}
          className="btn-primary-elevated inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-primary text-on-primary text-sm font-label font-semibold whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>Share Flat</span>
        </button>
      </div>
    </header>
  );
}

interface MobileBottomNavProps {
  currentScreen: ScreenId;
  onNavigate: (screen: ScreenId) => void;
  hasUnreadMessages: boolean;
}

export function MobileBottomNav({
  currentScreen,
  onNavigate,
  hasUnreadMessages,
}: MobileBottomNavProps) {
  const activeTab: ScreenId =
    currentScreen === 'details'
      ? 'explore'
      : currentScreen === 'admin'
      ? 'profile'
      : currentScreen;

  return (
    <nav
      aria-label="Primary navigation"
      className="gpu-layer lg:hidden fixed bottom-0 inset-x-0 z-30 bg-surface/86 backdrop-blur-2xl border-t border-outline-variant/75 px-1 pt-1 pb-[max(0.375rem,env(safe-area-inset-bottom))]"
    >
      <ul className="grid grid-cols-5 items-center">
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
          const active = activeTab === id;
          return (
            <li key={id}>
              <button
                type="button"
                onClick={() => onNavigate(id)}
                aria-current={active ? 'page' : undefined}
                className={`relative w-full min-h-[48px] flex flex-col items-center justify-center gap-0.5 transition-colors ${
                  active
                    ? 'text-primary'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                {active && (
                  <span
                    aria-hidden="true"
                    className="w-6 h-[2px] rounded-full bg-primary mb-0.5"
                  />
                )}
                <Icon
                  className="w-[21px] h-[21px]"
                  fill={active ? 'currentColor' : 'none'}
                  fillOpacity={active ? 0.16 : 0}
                  strokeWidth={active ? 2.25 : 1.8}
                  aria-hidden="true"
                />
                {id === 'messages' && hasUnreadMessages && !active && (
                  <span className="absolute top-1.5 right-[28%] w-2 h-2 rounded-full bg-secondary" />
                )}
                <span className="font-label text-[11px] font-semibold leading-tight whitespace-nowrap">
                  {label}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

interface MobileUploadFlatButtonProps {
  onClick: () => void;
}

export function MobileUploadFlatButton({ onClick }: MobileUploadFlatButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Upload a flat"
      className="gpu-layer lg:hidden fixed right-4 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-30 min-h-[48px] inline-flex items-center gap-2 pl-4 pr-5 rounded-full bg-primary text-on-primary font-label text-sm font-semibold shadow-[var(--shadow-primary)] ring-1 ring-inset ring-white/20 active:scale-95 transition-transform duration-150 whitespace-nowrap"
    >
      <Plus className="w-5 h-5 shrink-0" strokeWidth={2.4} aria-hidden="true" />
      <span>Upload Flat</span>
    </button>
  );
}

