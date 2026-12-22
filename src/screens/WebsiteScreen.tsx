import { useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  CheckCircle2,
  Copy,
  Heart,
  Home,
  Lock,
  MailCheck,
  Users,
} from 'lucide-react';
import { ASSETS, STUDENT_HUBS, formatINR } from '../data/seed';
import type { CampusKey, PropertyListing, PropertyType } from '../types';
import { lookupCollegeByEmail } from '../utils/collegeLookup';
import { KothrudIllustration, SafeImage } from '../components/Media';
import { PWAInstallButton } from '../components/PWAInstallButton';

interface WebsiteScreenProps {
  listings: PropertyListing[];
  onLaunchApp: () => void;
  onOpenAuth: () => void;
  onOpenExplore: (preset?: { campus?: CampusKey; type?: 'all' | PropertyType; query?: string }) => void;
  onOpenRoommates: () => void;
  onOpenShareFlat: () => void;
  onOpenListing: (id: string) => void;
  onOpenAdmin: () => void;
}

export function WebsiteScreen({
  listings,
  onLaunchApp,
  onOpenAuth,
  onOpenExplore,
  onOpenRoommates,
  onOpenShareFlat,
  onOpenListing,
  onOpenAdmin,
}: WebsiteScreenProps) {
  const [notifyEmail, setNotifyEmail] = useState('');
  const [detectedCampus, setDetectedCampus] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [copiedUrl, setCopiedUrl] = useState(false);

  const featuredListings = listings
    .filter((l) => l.moderationStatus !== 'Rejected')
    .slice(0, 3);

  const siteUrl =
    typeof window !== 'undefined' ? window.location.origin : 'https://campusstay.app';

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(siteUrl);
      setCopiedUrl(true);
      window.setTimeout(() => setCopiedUrl(false), 2400);
    } catch {
      setCopiedUrl(false);
    }
  };

  const handleCampusNotifySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const cleaned = notifyEmail.trim();
    if (!cleaned || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleaned)) {
      setFormError('Enter a valid email address.');
      return;
    }
    const found = await lookupCollegeByEmail(cleaned);
    setDetectedCampus(found ? found.name : null);
    setSubmitted(true);
  };

  return (
    <div className="min-h-screen bg-background text-on-background flex flex-col">
      {/* 3-Zone Top Bar Contract */}
      <header className="gpu-layer sticky top-0 z-30 bg-surface/82 backdrop-blur-2xl border-b border-outline-variant/75">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="inline-flex items-center gap-2.5 font-headline text-[19px] font-bold tracking-[-0.02em] text-on-surface whitespace-nowrap shrink-0 group"
          >
            <span className="w-8 h-8 rounded-full bg-primary text-on-primary flex items-center justify-center shrink-0 shadow-[var(--shadow-primary)] ring-1 ring-inset ring-white/25 transition-transform duration-150 group-hover:scale-105">
              <Home className="w-4 h-4" aria-hidden="true" />
            </span>
            <span>CampusStay</span>
          </a>

          <nav
            aria-label="Website sections"
            className="hidden md:flex items-center gap-8 text-sm font-label font-semibold text-on-surface-variant"
          >
            <a href="#stays" className="hover:text-on-surface transition-colors whitespace-nowrap shrink-0">
              Stays
            </a>
            <a href="#features" className="hover:text-on-surface transition-colors whitespace-nowrap shrink-0">
              Features
            </a>
            <a href="#hubs" className="hover:text-on-surface transition-colors whitespace-nowrap shrink-0">
              Cities
            </a>
            <a href="#updates" className="hover:text-on-surface transition-colors whitespace-nowrap shrink-0">
              Campus Request
            </a>
          </nav>

          <button
            type="button"
            onClick={onLaunchApp}
            className="btn-primary-elevated px-4 py-2 rounded-xl bg-primary text-on-primary text-sm font-label font-semibold whitespace-nowrap shrink-0"
          >
            Launch App
          </button>
        </div>
      </header>

      <main id="top" className="flex-1">
        {/* Hero Split */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-10 pb-14 lg:pt-20 lg:pb-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center gap-7">
              <div className="flex flex-col gap-5">
                <p className="font-label text-xs font-semibold tracking-wide text-primary">
                  Pune · Bengaluru · Delhi NCR
                </p>
                <h1 className="font-display text-[clamp(2.4rem,4.4vw,3.75rem)] leading-[1.06] font-bold tracking-[-0.03em] text-on-surface text-balance">
                  Verified student homes and flatmates near campus
                </h1>
                <p className="font-body text-base lg:text-[17px] leading-[1.65] text-on-surface-variant max-w-lg text-pretty">
                  Browse zero-brokerage flats and PGs, match with classmates by daily routine, and message owners instantly in private chat rooms.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-5 pt-1">
                <button
                  type="button"
                  onClick={onLaunchApp}
                  className="btn-primary-elevated group min-h-[50px] inline-flex items-center justify-center gap-2.5 px-6 py-3 rounded-xl bg-primary text-on-primary font-label text-sm font-semibold whitespace-nowrap"
                >
                  <span>Open CampusStay App</span>
                  <ArrowRight className="w-4 h-4 arrow-nudge" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={onOpenAuth}
                  className="min-h-[50px] px-1 font-label text-sm font-semibold text-on-surface hover:text-primary transition-colors whitespace-nowrap underline underline-offset-4 decoration-outline hover:decoration-primary"
                >
                  Sign in or create account
                </button>
              </div>
            </div>

            <div className="lg:col-span-6 relative">
              <div
                aria-hidden="true"
                className="pointer-events-none hidden lg:block absolute -inset-6 rounded-[40px] bg-gradient-to-tr from-primary/8 via-transparent to-secondary/10 blur-2xl"
              />
              <div className="photo-frame relative rounded-3xl aspect-[16/10] lg:aspect-auto lg:h-full lg:min-h-[420px] shadow-[var(--shadow-card-hover)]">
                <SafeImage
                  src={ASSETS.flatLiving}
                  alt="Bright furnished student apartment living room in Pune"
                  className="w-full h-full object-cover"
                />
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-black/80 via-black/35 to-transparent flex items-end justify-between gap-4 p-6">
                  <div className="flex flex-col gap-0.5 text-white">
                    <span className="font-title text-[15px] font-semibold tracking-tight">
                      Sunlit 2BHK Furnished Flat
                    </span>
                    <span className="font-body text-xs text-white/80">
                      Viman Nagar · 0.6 km from Symbiosis
                    </span>
                  </div>
                  <span className="font-mono text-sm font-medium text-white tabular-nums shrink-0">
                    ₹11,500/mo
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Quantified Editorial Spec Row */}
          <div className="mt-14 lg:mt-20 border-y border-outline-variant/80 grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-outline-variant/75">
            <div className="py-6 lg:py-7 lg:pr-8 flex flex-col gap-1">
              <span className="font-mono text-2xl lg:text-3xl font-medium text-on-surface tabular-nums tracking-tight">
                ₹0
              </span>
              <span className="font-body text-xs sm:text-sm text-on-surface-variant">
                Brokerage fee for students
              </span>
            </div>
            <div className="py-6 lg:py-7 pl-6 lg:px-8 flex flex-col gap-1">
              <span className="font-mono text-2xl lg:text-3xl font-medium text-on-surface tabular-nums tracking-tight">
                4 Hubs
              </span>
              <span className="font-body text-xs sm:text-sm text-on-surface-variant">
                Active student neighborhoods
              </span>
            </div>
            <div className="py-6 lg:py-7 lg:px-8 flex flex-col gap-1">
              <span className="font-mono text-2xl lg:text-3xl font-medium text-on-surface tabular-nums tracking-tight">
                100%
              </span>
              <span className="font-body text-xs sm:text-sm text-on-surface-variant">
                Private isolated chat rooms
              </span>
            </div>
            <div className="py-6 lg:py-7 pl-6 lg:pl-8 flex flex-col gap-1">
              <span className="font-mono text-2xl lg:text-3xl font-medium text-on-surface tabular-nums tracking-tight">
                Live
              </span>
              <span className="font-body text-xs sm:text-sm text-on-surface-variant">
                College email auto-detection
              </span>
            </div>
          </div>
        </section>

        {/* Core Capabilities Asymmetric Bento */}
        <section id="features" className="max-w-7xl mx-auto px-4 sm:px-6 pb-16 lg:pb-24">
          <div className="flex flex-col gap-2.5 max-w-2xl mb-10 lg:mb-12">
            <h2 className="font-headline text-2xl lg:text-[34px] lg:leading-[1.15] font-bold tracking-[-0.025em] text-on-surface text-balance">
              Built for how students actually find housing
            </h2>
            <p className="font-body text-sm lg:text-base text-on-surface-variant leading-relaxed">
              One web app connecting verified owners, current flatmates, and incoming students without broker spam.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 lg:gap-6">
            <article className="lg:col-span-2 bg-gradient-to-br from-surface via-surface to-primary-container/45 border border-outline-variant/85 rounded-3xl p-7 lg:p-9 flex flex-col justify-between gap-8 shadow-[var(--shadow-card-subtle)]">
              <div className="flex flex-col gap-3">
                <span className="font-mono text-xs font-medium text-primary tabular-nums">01.</span>
                <h3 className="font-title text-xl lg:text-2xl font-semibold tracking-tight text-on-surface">
                  Verified flats, private rooms, and student PGs
                </h3>
                <p className="font-body text-sm lg:text-[15px] text-on-surface-variant max-w-xl leading-relaxed">
                  Filter by campus walking distance, monthly rent ceiling, deposit terms, and room type. Save favorites to your account and track visit requests from one place.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-5 border-t border-outline-variant/65 text-xs sm:text-sm font-label font-semibold">
                <button
                  type="button"
                  onClick={() => onOpenExplore({ type: 'flat' })}
                  className="group inline-flex items-center gap-1 text-primary hover:underline"
                >
                  <span>Browse Shared Flats</span>
                  <ArrowUpRight className="w-3.5 h-3.5 arrow-nudge" aria-hidden="true" />
                </button>
                <span className="text-outline" aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() => onOpenExplore({ type: 'pg' })}
                  className="group inline-flex items-center gap-1 text-primary hover:underline"
                >
                  <span>Browse Student PGs</span>
                  <ArrowUpRight className="w-3.5 h-3.5 arrow-nudge" aria-hidden="true" />
                </button>
                <span className="text-outline" aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={onOpenShareFlat}
                  className="group inline-flex items-center gap-1 text-primary hover:underline"
                >
                  <span>List a Spare Bed</span>
                  <ArrowUpRight className="w-3.5 h-3.5 arrow-nudge" aria-hidden="true" />
                </button>
              </div>
            </article>

            <article className="bg-surface border border-outline-variant/85 rounded-3xl p-7 flex flex-col justify-between gap-6 shadow-[var(--shadow-card-subtle)]">
              <div className="flex flex-col gap-4">
                <div className="w-11 h-11 rounded-2xl bg-primary-container text-on-primary-container flex items-center justify-center">
                  <MailCheck className="w-5 h-5" aria-hidden="true" />
                </div>
                <div className="flex flex-col gap-2">
                  <span className="font-mono text-xs font-medium text-primary tabular-nums">02.</span>
                  <h3 className="font-title text-lg font-semibold text-on-surface">
                    College email auto-fetch
                  </h3>
                  <p className="font-body text-sm text-on-surface-variant leading-relaxed">
                    Enter your university email ID and CampusStay automatically fills in your college name and nearest housing hub.
                  </p>
                </div>
              </div>
              <div className="pt-4 border-t border-outline-variant/65 font-mono text-xs text-on-surface-variant truncate">
                name@mitwpu.edu.in → <span className="text-primary font-medium">MIT-WPU</span>
              </div>
            </article>

            <article className="bg-surface border border-outline-variant/85 rounded-3xl p-7 flex flex-col justify-between gap-6 shadow-[var(--shadow-card-subtle)]">
              <div className="flex flex-col gap-4">
                <div className="w-11 h-11 rounded-2xl bg-success-container text-on-success-container flex items-center justify-center">
                  <Lock className="w-5 h-5" aria-hidden="true" />
                </div>
                <div className="flex flex-col gap-2">
                  <span className="font-mono text-xs font-medium text-primary tabular-nums">03.</span>
                  <h3 className="font-title text-lg font-semibold text-on-surface">
                    Private instant messaging
                  </h3>
                  <p className="font-body text-sm text-on-surface-variant leading-relaxed">
                    Real-time WebSocket rooms isolated strictly per conversation with typing indicators, live presence, and block controls.
                  </p>
                </div>
              </div>
              <div className="pt-4 border-t border-outline-variant/65 font-body text-xs text-on-surface-variant">
                Direct owner-to-student threads with zero phone spam
              </div>
            </article>

            <article className="lg:col-span-2 bg-gradient-to-br from-surface via-surface to-secondary-container/45 border border-outline-variant/85 rounded-3xl p-7 lg:p-9 flex flex-col justify-between gap-7 shadow-[var(--shadow-card-subtle)]">
              <div className="flex items-start justify-between gap-4">
                <div className="flex flex-col gap-3">
                  <span className="font-mono text-xs font-medium text-primary tabular-nums">04.</span>
                  <h3 className="font-title text-xl lg:text-2xl font-semibold tracking-tight text-on-surface">
                    Roommate matching by daily routine
                  </h3>
                  <p className="font-body text-sm lg:text-[15px] text-on-surface-variant max-w-xl leading-relaxed">
                    Match on food preference, early-riser or night-owl schedules, budget range, and move-in dates before you sign a lease together.
                  </p>
                </div>
                <div className="hidden sm:flex w-12 h-12 rounded-2xl bg-secondary-container text-on-secondary-container items-center justify-center shrink-0">
                  <Users className="w-5 h-5" aria-hidden="true" />
                </div>
              </div>
              <div className="pt-5 border-t border-outline-variant/65 flex items-center justify-between gap-4">
                <button
                  type="button"
                  onClick={onOpenRoommates}
                  className="group inline-flex items-center gap-1.5 font-label text-sm font-semibold text-primary hover:underline"
                >
                  <span>Explore roommate profiles</span>
                  <ArrowRight className="w-4 h-4 arrow-nudge" aria-hidden="true" />
                </button>
                <span className="hidden sm:inline font-body text-xs text-on-surface-variant">
                  Vegetarian · Early riser · Budget aligned
                </span>
              </div>
            </article>
          </div>
        </section>

        {/* Live Featured Stays Preview */}
        <section id="stays" className="max-w-7xl mx-auto px-4 sm:px-6 py-14 lg:py-20 border-t border-outline-variant/70">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div className="flex flex-col gap-1.5">
              <h2 className="font-headline text-2xl lg:text-[34px] lg:leading-[1.15] font-bold tracking-[-0.025em] text-on-surface">
                Featured stays live on CampusStay
              </h2>
              <p className="font-body text-sm lg:text-base text-on-surface-variant">
                Select any listing to preview details, flatmates, and send a visit request.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onOpenExplore()}
              className="group inline-flex items-center gap-1.5 font-label text-sm font-semibold text-primary hover:underline whitespace-nowrap shrink-0"
            >
              <span>View all stays</span>
              <ArrowRight className="w-4 h-4 arrow-nudge" aria-hidden="true" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {featuredListings.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onOpenListing(item.id)}
                className="group interactive-card text-left bg-surface border border-outline-variant/80 rounded-3xl p-3 flex flex-col gap-3.5 shadow-[var(--shadow-card)] hover:border-primary/45"
              >
                <div className="photo-frame rounded-[14px] aspect-[16/10] w-full">
                  <SafeImage
                    src={item.images[0]}
                    alt={item.title}
                    className="w-full h-full object-cover transition-transform duration-500 ease-[var(--ease-out-expo)] group-hover:scale-[1.05]"
                  />
                </div>
                <div className="flex flex-col gap-1.5 px-1 pb-1">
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
                  <div className="flex items-center justify-between gap-2 pt-2.5 mt-1 border-t border-outline-variant/60 text-xs">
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
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* Active Campus Hubs — Immersive Editorial Scrim Cards */}
        <section id="hubs" className="max-w-7xl mx-auto px-4 sm:px-6 py-14 lg:py-20 border-t border-outline-variant/70">
          <div className="flex flex-col gap-1.5 mb-10">
            <h2 className="font-headline text-2xl lg:text-[34px] lg:leading-[1.15] font-bold tracking-[-0.025em] text-on-surface">
              Popular student neighborhoods
            </h2>
            <p className="font-body text-sm lg:text-base text-on-surface-variant">
              Jump directly to verified flats and PGs around each major campus hub.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {STUDENT_HUBS.map((hub) => (
              <button
                key={hub.id}
                type="button"
                onClick={() => onOpenExplore({ campus: hub.campusFilter })}
                className="group interactive-card relative text-left rounded-3xl overflow-hidden aspect-[4/5] sm:aspect-[3/4] photo-frame shadow-[var(--shadow-card)]"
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
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-36 bg-gradient-to-t from-black/82 via-black/42 to-transparent flex flex-col justify-end gap-0.5 p-5 text-white">
                  <span className="font-title text-lg font-semibold tracking-tight flex items-center justify-between gap-2">
                    <span>{hub.area}</span>
                    <ArrowUpRight className="w-4 h-4 opacity-80 arrow-nudge shrink-0" aria-hidden="true" />
                  </span>
                  <span className="font-body text-xs text-white/80 tabular-nums">
                    {hub.city} · {hub.priceRange}
                  </span>
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* High-Contrast Campus Launch Request & Share Link */}
        <section id="updates" className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 pb-20 lg:pb-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            <div className="lg:col-span-7 ink-panel rounded-3xl p-7 lg:p-10 flex flex-col justify-between gap-8 text-white">
              <div className="flex flex-col gap-3">
                <p className="font-label text-xs font-semibold text-white/70 tracking-wide">
                  Expand to your university
                </p>
                <h2 className="font-headline text-2xl lg:text-[30px] lg:leading-[1.15] font-bold tracking-[-0.02em] text-balance">
                  Request CampusStay for your college
                </h2>
                <p className="font-body text-sm lg:text-[15px] text-white/78 max-w-lg leading-relaxed">
                  Enter your college email to notify us when your campus opens verified listings and roommate groups.
                </p>
              </div>

              {submitted ? (
                <div className="flex items-start gap-3 text-sm text-white font-medium bg-white/10 border border-white/15 rounded-2xl p-4">
                  <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>
                    Request recorded
                    {detectedCampus ? ` for ${detectedCampus}` : ''}. You can launch CampusStay right now to browse existing cities.
                  </span>
                </div>
              ) : (
                <form
                  onSubmit={(e) => void handleCampusNotifySubmit(e)}
                  className="flex flex-col sm:flex-row gap-3"
                >
                  <input
                    type="email"
                    value={notifyEmail}
                    onChange={(e) => setNotifyEmail(e.target.value)}
                    placeholder="you@college.edu.in"
                    aria-label="College email address"
                    className="flex-1 min-h-[48px] rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-sm text-white placeholder:text-white/55 focus:border-white/50 focus:bg-white/15 focus:outline-none backdrop-blur-sm"
                  />
                  <button
                    type="submit"
                    className="btn-primary-elevated min-h-[48px] px-6 py-2.5 rounded-xl bg-primary text-on-primary font-label text-sm font-semibold whitespace-nowrap shrink-0"
                  >
                    Notify Me
                  </button>
                </form>
              )}
              {formError && <p className="text-xs text-rose-300 font-medium">{formError}</p>}
            </div>

            <div className="lg:col-span-5 bg-surface border border-outline-variant/85 rounded-3xl p-7 lg:p-10 flex flex-col justify-between gap-7 shadow-[var(--shadow-card)]">
              <div className="flex flex-col gap-2.5">
                <h2 className="font-title text-xl font-semibold tracking-tight text-on-surface">
                  Share this web app
                </h2>
                <p className="font-body text-sm text-on-surface-variant leading-relaxed">
                  Send your CampusStay website link to classmates, hostel groups, or property owners.
                </p>
              </div>
              <div className="flex flex-col gap-3">
                <span className="truncate font-mono text-xs bg-surface-container-low border border-outline-variant/65 rounded-xl px-4 py-3.5 text-on-surface-variant">
                  {siteUrl}
                </span>
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <button
                    type="button"
                    onClick={() => void handleCopyUrl()}
                    className="flex-1 min-h-[46px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-on-surface text-surface hover:opacity-92 font-label text-sm font-semibold transition-opacity whitespace-nowrap"
                  >
                    {copiedUrl ? (
                      <>
                        <Check className="w-4 h-4 text-emerald-400" aria-hidden="true" />
                        <span>Link copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4" aria-hidden="true" />
                        <span>Copy link</span>
                      </>
                    )}
                  </button>
                  <PWAInstallButton variant="button" className="min-h-[46px] px-5 text-sm" />
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="border-t border-outline-variant/80 bg-surface">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-5">
          <div className="flex items-center gap-2.5">
            <span className="w-7 h-7 rounded-full bg-primary text-on-primary flex items-center justify-center shrink-0">
              <Home className="w-3.5 h-3.5" aria-hidden="true" />
            </span>
            <span className="font-headline text-base font-bold text-on-surface">
              CampusStay
            </span>
            <span className="text-muted text-xs" aria-hidden="true">·</span>
            <span className="font-body text-xs text-on-surface-variant">
              © 2026 CampusStay
            </span>
            <span className="text-muted text-xs" aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1 font-body text-xs text-on-surface-variant">
              <span>Made with</span>
              <Heart className="w-3 h-3 text-rose-500 fill-rose-500" aria-label="love" />
              <span>in Jaipur</span>
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-label font-semibold text-on-surface-variant">
            <button type="button" onClick={onLaunchApp} className="hover:text-on-surface transition-colors">
              Open App
            </button>
            <button type="button" onClick={() => onOpenExplore()} className="hover:text-on-surface transition-colors">
              Explore Stays
            </button>
            <button type="button" onClick={onOpenRoommates} className="hover:text-on-surface transition-colors">
              Find Roommate
            </button>
            <button type="button" onClick={onOpenShareFlat} className="hover:text-on-surface transition-colors">
              Share Flat
            </button>
            <PWAInstallButton variant="link" />
            <button type="button" onClick={onOpenAdmin} className="hover:text-on-surface transition-colors">
              Admin Console
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
