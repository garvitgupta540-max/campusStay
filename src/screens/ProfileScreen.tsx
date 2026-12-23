import { useState } from 'react';
import {
  ChevronRight,
  ClipboardList,
  ExternalLink,
  Globe,
  Heart,
  Home,
  LogIn,
  LogOut,
  PlusCircle,
  ShieldCheck,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { formatINR } from '../data/seed';
import type { AccommodationRequest, PropertyListing, UserProfile } from '../types';
import { Avatar, SafeImage } from '../components/Media';
import { PWAInstallButton } from '../components/PWAInstallButton';

interface ProfileScreenProps {
  user: UserProfile;
  isSignedIn: boolean;
  isAdmin: boolean;
  savedListings: PropertyListing[];
  requests: AccommodationRequest[];
  postedListings: PropertyListing[];
  onEditProfile: () => void;
  onOpenListing: (id: string) => void;
  onOpenShareFlat: () => void;
  onOpenAdmin: () => void;
  onOpenWebsite?: () => void;
  onOpenLogin?: () => void;
  onGoogleSignIn: () => Promise<void>;
  onLogout: () => void;
}

type DrawerType = 'saved' | 'requests' | 'posted' | null;

export function ProfileScreen({
  user,
  isSignedIn,
  isAdmin,
  savedListings,
  requests,
  postedListings,
  onEditProfile,
  onOpenListing,
  onOpenShareFlat,
  onOpenAdmin,
  onOpenWebsite,
  onOpenLogin,
  onGoogleSignIn,
  onLogout,
}: ProfileScreenProps) {
  const [drawer, setDrawer] = useState<DrawerType>(null);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const handleSignInClick = async () => {
    setAuthError(null);
    setSigningIn(true);
    try {
      await onGoogleSignIn();
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : 'Unable to sign in with Google right now.'
      );
    } finally {
      setSigningIn(false);
    }
  };

  const shortCollege = user.college.includes('MIT-WPU')
    ? 'MIT-WPU'
    : user.college.split(' ')[0];
  const shortCourse = user.course.split(' ')[0];
  const compactBudget = `₹${Math.round(user.budget / 1000)}k`;

  return (
    <div className="min-h-screen bg-background pb-24 lg:pb-12">
      {/* Mobile Header */}
      <header className="gpu-layer lg:hidden sticky top-0 z-20 bg-surface border-b border-outline-variant px-3 py-3 flex items-center justify-between">
        <h1 className="font-headline text-xl font-bold text-on-surface">Profile</h1>
        <button
          type="button"
          onClick={onEditProfile}
          className="font-label text-xs font-semibold text-primary hover:underline"
        >
          Edit
        </button>
      </header>

      <main className="max-w-3xl mx-auto px-3 lg:px-6 pt-4 lg:pt-8 flex flex-col gap-4 lg:gap-5">
        <div className="hidden lg:flex items-center justify-between">
          <h1 className="font-display text-3xl font-bold tracking-[-0.02em] text-on-surface">
            Your Profile
          </h1>
          <button
            type="button"
            onClick={onEditProfile}
            className="px-4 py-2 rounded-xl bg-primary-container text-on-primary-container font-label text-xs font-semibold hover:opacity-90"
          >
            Edit Profile
          </button>
        </div>

        {/* Identity Card */}
        <section className="bg-surface border border-outline-variant/80 rounded-2xl p-5 flex items-center gap-4 shadow-[var(--shadow-card)]">
          <Avatar
            name={user.name}
            initials={user.name.slice(0, 2).toUpperCase()}
            src={user.avatarUrl}
            size="xl"
          />
          <div className="flex flex-col gap-1 min-w-0 flex-1">
            <h2 className="font-title text-lg font-semibold text-on-surface truncate">
              {user.name}
            </h2>
            <p className="font-body text-xs lg:text-sm text-on-surface-variant">
              {shortCollege} · {shortCourse} {user.graduationYear} · {user.city}
            </p>
            <div className="inline-flex items-center gap-1.5 text-xs font-label font-semibold text-on-success-container pt-0.5">
              <ShieldCheck
                className={`w-4 h-4 shrink-0 ${isSignedIn ? 'text-success' : 'text-on-surface-variant'}`}
                aria-hidden="true"
              />
              <span className={isSignedIn ? 'text-on-success-container' : 'text-on-surface-variant'}>
                {isSignedIn
                  ? isAdmin
                    ? 'Verified Admin Account'
                    : 'Google Account Verified'
                  : 'Preview Mode · Sign in to sync'}
              </span>
            </div>
          </div>
        </section>

        {authError && (
          <p className="text-xs font-medium text-error bg-error-container/50 rounded-xl px-4 py-2.5">
            {authError}
          </p>
        )}

        {/* Quick Stats */}
        <section className="grid grid-cols-3 gap-3">
          <button
            type="button"
            onClick={() => setDrawer('saved')}
            className="interactive-card bg-surface border border-outline-variant/80 rounded-2xl p-4 flex flex-col items-center gap-0.5 shadow-[var(--shadow-card-subtle)] hover:border-primary/50"
          >
            <span className="font-mono text-lg font-medium text-primary tabular-nums">
              {savedListings.length}
            </span>
            <span className="font-label text-xs font-semibold text-on-surface-variant">
              Saved
            </span>
          </button>
          <button
            type="button"
            onClick={() => setDrawer('requests')}
            className="interactive-card bg-surface border border-outline-variant/80 rounded-2xl p-4 flex flex-col items-center gap-0.5 shadow-[var(--shadow-card-subtle)] hover:border-primary/50"
          >
            <span className="font-mono text-lg font-medium text-on-surface tabular-nums">
              {requests.length}
            </span>
            <span className="font-label text-xs font-semibold text-on-surface-variant">
              Requests
            </span>
          </button>
          <button
            type="button"
            onClick={onEditProfile}
            className="interactive-card bg-surface border border-outline-variant/80 rounded-2xl p-4 flex flex-col items-center gap-0.5 shadow-[var(--shadow-card-subtle)] hover:border-primary/50"
          >
            <span className="font-mono text-lg font-medium text-on-surface tabular-nums">
              {compactBudget}
            </span>
            <span className="font-label text-xs font-semibold text-on-surface-variant">
              Budget
            </span>
          </button>
        </section>

        {/* Account Menu */}
        <section className="bg-surface border border-outline-variant/80 rounded-2xl divide-y divide-outline-variant/70 overflow-hidden shadow-[var(--shadow-card-subtle)]">
          <button
            type="button"
            onClick={() => setDrawer('saved')}
            className="w-full px-5 py-4 flex items-center justify-between hover:bg-surface-container-low transition-colors"
          >
            <div className="flex items-center gap-3.5">
              <Heart className="w-5 h-5 text-primary" aria-hidden="true" />
              <span className="font-label text-sm font-semibold text-on-surface">
                Saved Listings
              </span>
            </div>
            <ChevronRight className="w-4 h-4 text-on-surface-variant" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => setDrawer('requests')}
            className="w-full px-5 py-4 flex items-center justify-between hover:bg-surface-container-low transition-colors"
          >
            <div className="flex items-center gap-3.5">
              <ClipboardList className="w-5 h-5 text-primary" aria-hidden="true" />
              <span className="font-label text-sm font-semibold text-on-surface">
                My Accommodation Requests
              </span>
            </div>
            <ChevronRight className="w-4 h-4 text-on-surface-variant" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onOpenShareFlat}
            className="w-full px-5 py-4 flex items-center justify-between hover:bg-primary-container/25 transition-colors"
          >
            <div className="flex items-center gap-3.5">
              <PlusCircle className="w-5 h-5 text-primary" aria-hidden="true" />
              <span className="font-label text-sm font-semibold text-primary">
                Upload a Flat
              </span>
            </div>
            <ChevronRight className="w-4 h-4 text-primary" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => setDrawer('posted')}
            className="w-full px-5 py-4 flex items-center justify-between hover:bg-surface-container-low transition-colors"
          >
            <div className="flex items-center gap-3.5">
              <Home className="w-5 h-5 text-primary" aria-hidden="true" />
              <span className="font-label text-sm font-semibold text-on-surface">
                My Property Listings
              </span>
            </div>
            <ChevronRight className="w-4 h-4 text-on-surface-variant" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onEditProfile}
            className="w-full px-5 py-4 flex items-center justify-between hover:bg-surface-container-low transition-colors"
          >
            <div className="flex items-center gap-3.5">
              <SlidersHorizontal className="w-5 h-5 text-secondary" aria-hidden="true" />
              <span className="font-label text-sm font-semibold text-on-surface">
                Roommate Preferences
              </span>
            </div>
            <ChevronRight className="w-4 h-4 text-on-surface-variant" aria-hidden="true" />
          </button>
        </section>

        {/* Settings & Logout */}
        <section className="bg-surface border border-outline-variant/80 rounded-2xl divide-y divide-outline-variant/70 overflow-hidden shadow-[var(--shadow-card-subtle)]">
          <PWAInstallButton variant="row" />

          {onOpenWebsite && (
            <button
              type="button"
              onClick={onOpenWebsite}
              className="w-full px-5 py-4 flex items-center justify-between hover:bg-surface-container-low transition-colors"
            >
              <div className="flex items-center gap-3.5">
                <Globe className="w-5 h-5 text-primary" aria-hidden="true" />
                <span className="font-label text-sm font-semibold text-on-surface">
                  Public Website
                </span>
              </div>
              <ExternalLink className="w-4 h-4 text-on-surface-variant" aria-hidden="true" />
            </button>
          )}

          <button
            type="button"
            onClick={onOpenAdmin}
            className="w-full px-5 py-4 flex items-center justify-between hover:bg-surface-container-low transition-colors"
          >
            <div className="flex items-center gap-3.5">
              <ShieldCheck className="w-5 h-5 text-on-surface-variant" aria-hidden="true" />
              <span className="font-label text-sm font-semibold text-on-surface">
                Admin Panel (Web)
              </span>
            </div>
            <ExternalLink className="w-4 h-4 text-on-surface-variant" aria-hidden="true" />
          </button>

          {isSignedIn ? (
            <button
              type="button"
              onClick={onLogout}
              className="w-full px-5 py-4 flex items-center gap-3.5 text-error hover:bg-error-container/50 transition-colors"
            >
              <LogOut className="w-5 h-5" aria-hidden="true" />
              <span className="font-label text-sm font-semibold">Log Out</span>
            </button>
          ) : (
            <>
              {onOpenLogin && (
                <button
                  type="button"
                  onClick={onOpenLogin}
                  className="w-full px-5 py-4 flex items-center justify-between text-primary hover:bg-primary-container/30 transition-colors"
                >
                  <div className="flex items-center gap-3.5">
                    <LogIn className="w-5 h-5" aria-hidden="true" />
                    <span className="font-label text-sm font-semibold">
                      Log In / Create Account
                    </span>
                  </div>
                  <ChevronRight className="w-4 h-4 text-primary" aria-hidden="true" />
                </button>
              )}
              <button
                type="button"
                disabled={signingIn}
                onClick={() => void handleSignInClick()}
                className="w-full px-5 py-4 flex items-center gap-3.5 text-primary hover:bg-primary-container/30 transition-colors disabled:opacity-60"
              >
                <LogIn className="w-5 h-5" aria-hidden="true" />
                <span className="font-label text-sm font-semibold">
                  {signingIn ? 'Signing in...' : 'Sign In with Google'}
                </span>
              </button>
            </>
          )}
        </section>

        <p className="inline-flex items-center justify-center gap-1 font-body text-xs text-on-surface-variant pt-1">
          <span>Made with</span>
          <Heart className="w-3 h-3 text-rose-500 fill-rose-500" aria-label="love" />
          <span>in Jaipur</span>
        </p>
      </main>

      {/* Inline Slide-Over / Modal Drawer */}
      {drawer && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-on-background/40 backdrop-blur-xs flex items-end lg:items-center justify-center p-0 lg:p-6"
          onClick={() => setDrawer(null)}
        >
          <div
            className="w-full max-w-lg max-h-[80vh] bg-surface rounded-t-3xl lg:rounded-2xl border border-outline-variant flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-outline-variant flex items-center justify-between">
              <h2 className="font-title text-base font-semibold text-on-surface">
                {drawer === 'saved'
                  ? 'Saved Listings'
                  : drawer === 'requests'
                  ? 'My Accommodation Requests'
                  : 'My Property Listings'}
              </h2>
              <button
                type="button"
                onClick={() => setDrawer(null)}
                aria-label="Close panel"
                className="w-8 h-8 rounded-full hover:bg-surface-container-low flex items-center justify-center text-on-surface-variant"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto flex flex-col gap-3">
              {drawer === 'saved' &&
                (savedListings.length === 0 ? (
                  <p className="text-sm text-on-surface-variant py-6 text-center">
                    No saved listings yet. Tap the heart icon on any home to save it here.
                  </p>
                ) : (
                  savedListings.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setDrawer(null);
                        onOpenListing(item.id);
                      }}
                      className="text-left p-2.5 rounded-xl border border-outline-variant flex items-center gap-3 hover:border-primary transition-colors"
                    >
                      <div className="w-16 h-16 rounded-lg overflow-hidden shrink-0 bg-surface-container-low">
                        <SafeImage
                          src={item.images[0]}
                          alt={item.title}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="flex flex-col min-w-0 flex-1">
                        <span className="font-title text-sm font-semibold text-on-surface truncate">
                          {item.shortTitle}
                        </span>
                        <span className="text-xs text-on-surface-variant">
                          {item.locality}
                        </span>
                        <span className="font-mono text-xs text-primary tabular-nums mt-0.5">
                          {formatINR(item.rent)}/mo
                        </span>
                      </div>
                    </button>
                  ))
                ))}

              {drawer === 'requests' &&
                (requests.length === 0 ? (
                  <p className="text-sm text-on-surface-variant py-6 text-center">
                    You haven&apos;t sent any accommodation requests yet.
                  </p>
                ) : (
                  requests.map((req) => (
                    <button
                      key={req.id}
                      type="button"
                      onClick={() => {
                        setDrawer(null);
                        onOpenListing(req.listingId);
                      }}
                      className="text-left p-4 rounded-xl border border-outline-variant flex items-center justify-between gap-3 hover:border-primary transition-colors"
                    >
                      <div className="flex flex-col gap-0.5 min-w-0">
                        <span className="font-title text-sm font-semibold text-on-surface truncate">
                          {req.listingTitle}
                        </span>
                        <span className="text-xs text-on-surface-variant">
                          {req.locality} · {req.requestedAt}
                        </span>
                        <span className="font-mono text-xs text-primary tabular-nums">
                          {formatINR(req.rent)}/mo
                        </span>
                      </div>
                      <span
                        className={`text-xs font-label font-semibold shrink-0 ${
                          req.status === 'Visit Scheduled'
                            ? 'text-on-success-container'
                            : 'text-on-primary-container'
                        }`}
                      >
                        {req.status}
                      </span>
                    </button>
                  ))
                ))}

              {drawer === 'posted' &&
                (postedListings.length === 0 ? (
                  <div className="py-6 text-center flex flex-col items-center gap-3">
                    <p className="text-sm text-on-surface-variant">
                      You haven&apos;t listed a spare bed or room yet.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setDrawer(null);
                        onOpenShareFlat();
                      }}
                      className="min-h-[44px] px-5 py-2.5 rounded-xl bg-primary text-on-primary font-label text-sm font-semibold"
                    >
                      Upload a Flat
                    </button>
                  </div>
                ) : (
                  <>
                    {postedListings.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setDrawer(null);
                          onOpenListing(item.id);
                        }}
                        className="text-left p-3 rounded-xl border border-outline-variant flex items-center justify-between gap-3 hover:border-primary transition-colors"
                      >
                        <div className="flex flex-col gap-0.5 min-w-0">
                          <span className="font-title text-sm font-semibold text-on-surface truncate">
                            {item.shortTitle}
                          </span>
                          <span className="text-xs text-on-surface-variant tabular-nums">
                            {item.locality} · {formatINR(item.rent)}/mo
                          </span>
                        </div>
                        <span className="text-xs font-label font-semibold text-on-warning-container shrink-0">
                          {item.moderationStatus ?? 'Approved'}
                        </span>
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => {
                        setDrawer(null);
                        onOpenShareFlat();
                      }}
                      className="mt-1 w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-primary text-on-primary font-label text-sm font-semibold inline-flex items-center justify-center gap-2"
                    >
                      <PlusCircle className="w-4 h-4" aria-hidden="true" />
                      <span>Upload Another Flat</span>
                    </button>
                  </>
                ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
