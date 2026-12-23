import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Circle,
  GraduationCap,
  Home,
} from 'lucide-react';
import { ASSETS } from '../data/seed';
import type { UserRole } from '../types';
import { SafeImage } from '../components/Media';

interface WelcomeScreenProps {
  selectedRole: UserRole;
  onSelectRole: (role: UserRole) => void;
  onContinue: () => void;
  onLogin: () => void;
}

const ROLE_OPTIONS: {
  id: UserRole;
  title: string;
  description: string;
  icon: typeof GraduationCap;
  iconBg: string;
  ctaLabel: string;
}[] = [
  {
    id: 'student',
    title: "I'm a Student",
    description: 'Find flats, PGs, or compatible roommates',
    icon: GraduationCap,
    iconBg: 'bg-primary-container text-on-primary-container',
    ctaLabel: 'Continue as Student',
  },
  {
    id: 'flatmate',
    title: 'Existing Flatmate',
    description: 'List a spare bed or room in your flat',
    icon: Home,
    iconBg: 'bg-secondary-container text-on-secondary-container',
    ctaLabel: 'Continue as Flatmate',
  },
  {
    id: 'owner',
    title: 'Property Owner',
    description: 'List PGs, hostels, or student apartments',
    icon: Building2,
    iconBg: 'bg-success-container text-on-success-container',
    ctaLabel: 'Continue as Property Owner',
  },
];

export function WelcomeScreen({
  selectedRole,
  onSelectRole,
  onContinue,
  onLogin,
}: WelcomeScreenProps) {
  const currentRole =
    ROLE_OPTIONS.find((item) => item.id === selectedRole) ?? ROLE_OPTIONS[0];

  return (
    <div className="min-h-[100dvh] bg-background flex items-center justify-center px-4 pt-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] lg:py-12">
      <div className="w-full max-w-md lg:max-w-5xl grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-12 items-stretch">
        {/* Brand & Hero */}
        <header className="flex flex-col justify-between gap-5 lg:gap-6">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-full bg-primary text-on-primary flex items-center justify-center shrink-0 shadow-[var(--shadow-primary)]">
                <Home className="w-5 h-5" aria-hidden="true" />
              </div>
              <span className="font-headline text-xl font-bold tracking-tight text-on-surface">
                CampusStay
              </span>
            </div>
            <span className="text-xs font-label font-semibold text-on-success-container whitespace-nowrap">
              Zero Brokerage
            </span>
          </div>

          <div className="relative lg:flex-1 lg:min-h-[340px]">
            <div
              aria-hidden="true"
              className="pointer-events-none hidden lg:block absolute -inset-5 rounded-[36px] bg-gradient-to-tr from-primary/8 via-transparent to-secondary/10 blur-2xl"
            />
            <div className="photo-frame relative rounded-3xl aspect-[16/10] lg:aspect-auto lg:h-full shadow-[var(--shadow-card-hover)]">
              <SafeImage
                src={ASSETS.flatLiving}
                alt="Bright furnished student apartment in India"
                className="w-full h-full object-cover"
              />
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/75 via-black/30 to-transparent flex items-end p-5">
                <p className="text-xs font-label font-semibold text-white tracking-tight">
                  Viman Nagar, Pune · Verified 2BHK Flatshare
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <h1 className="font-display text-[28px] leading-[34px] lg:text-[36px] lg:leading-[42px] tracking-[-0.02em] font-bold text-on-surface text-balance">
              Verified student homes &amp; flatmates
            </h1>
            <p className="font-body text-sm lg:text-[15px] leading-relaxed text-on-surface-variant text-pretty max-w-lg">
              Find flats, PGs, and compatible roommates near your campus across Pune, Bengaluru, and Delhi NCR.
            </p>
          </div>
        </header>

        {/* Role Selection Card */}
        <div className="flex flex-col justify-between gap-6 lg:bg-surface lg:border lg:border-outline-variant/85 lg:rounded-3xl lg:p-8 lg:shadow-[var(--shadow-card)]">
          <section aria-label="Choose your role" className="flex flex-col gap-4">
            <div className="flex flex-col gap-1">
              <h2 className="font-title text-base lg:text-lg font-semibold text-on-surface">
                How will you use CampusStay?
              </h2>
              <p className="hidden lg:block text-sm text-on-surface-variant">
                Choose the experience tailored to your campus housing journey.
              </p>
            </div>

            <div className="flex flex-col gap-2.5" role="radiogroup" aria-label="Account role">
              {ROLE_OPTIONS.map((option) => {
                const Icon = option.icon;
                const active = selectedRole === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => onSelectRole(option.id)}
                    className={`interactive-card w-full text-left bg-surface rounded-2xl p-3.5 lg:p-4 flex items-center gap-3.5 cursor-pointer ${
                      active
                        ? 'border-2 border-primary bg-primary-container/25 shadow-[var(--shadow-card-subtle)]'
                        : 'border border-outline-variant/90 hover:border-primary/60'
                    }`}
                  >
                    <div
                      className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${option.iconBg}`}
                    >
                      <Icon className="w-5 h-5" aria-hidden="true" />
                    </div>
                    <div className="flex flex-col gap-0.5 min-w-0 flex-1">
                      <span className="font-title text-base font-semibold text-on-surface">
                        {option.title}
                      </span>
                      <span className="font-body text-xs lg:text-sm text-on-surface-variant">
                        {option.description}
                      </span>
                    </div>
                    {active ? (
                      <CheckCircle2
                        className="w-5 h-5 text-primary shrink-0"
                        fill="currentColor"
                        stroke="white"
                        strokeWidth={2}
                        aria-hidden="true"
                      />
                    ) : (
                      <Circle className="w-5 h-5 text-outline shrink-0" aria-hidden="true" />
                    )}
                  </button>
                );
              })}
            </div>
          </section>

          <footer className="flex flex-col gap-3">
            <button
              type="button"
              onClick={onContinue}
              className="btn-primary-elevated w-full min-h-[48px] inline-flex items-center justify-center gap-2 bg-primary text-on-primary px-5 py-3 rounded-xl font-label text-sm font-semibold"
            >
              <span>{currentRole.ctaLabel}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onLogin}
              className="w-full min-h-[46px] inline-flex items-center justify-center bg-surface border border-outline-variant text-on-surface px-5 py-2.5 rounded-xl font-label text-sm font-semibold hover:bg-surface-container-low transition-colors"
            >
              Already registered? Log in
            </button>
          </footer>
        </div>
      </div>
    </div>
  );
}
