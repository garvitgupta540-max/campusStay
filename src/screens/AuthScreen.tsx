import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, CheckCircle2, Loader2, ShieldCheck } from 'lucide-react';
import {
  extractEmailDomain,
  isAcademicDomain,
  isPersonalEmailDomain,
  lookupCollegeByEmail,
  type CollegeLookupResult,
} from '../utils/collegeLookup';
import type { UserProfile, UserRole } from '../types';

type AuthTab = 'login' | 'register' | 'otp' | 'forgot';

interface AuthScreenProps {
  initialTab?: AuthTab;
  role: UserRole;
  user: UserProfile;
  onUpdateUser: (patch: Partial<UserProfile>) => void;
  onGoogleSignIn: () => Promise<void>;
  onBack: () => void;
  onAuthenticated: () => void;
  onProceedToOnboarding: () => void;
}

const ROLE_LABELS: Record<UserRole, string> = {
  student: 'Student Account',
  flatmate: 'Flatmate Account',
  owner: 'Owner Account',
};

export function AuthScreen({
  initialTab = 'login',
  role,
  user,
  onUpdateUser,
  onGoogleSignIn,
  onBack,
  onAuthenticated,
  onProceedToOnboarding,
}: AuthScreenProps) {
  const [tab, setTab] = useState<AuthTab>(initialTab);
  const [authError, setAuthError] = useState<string | null>(null);
  const [signingIn, setSigningIn] = useState(false);
  const [loginId, setLoginId] = useState(user.email);
  const [password, setPassword] = useState('••••••••••');
  const [regName, setRegName] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [forgotId, setForgotId] = useState(user.phone);
  const [otpDigits, setOtpDigits] = useState(['4', '8', '2', '9', '1', '6']);
  const [resentNotice, setResentNotice] = useState(false);
  const [detectedCollege, setDetectedCollege] = useState<CollegeLookupResult | null>(null);
  const [lookupStatus, setLookupStatus] = useState<'idle' | 'loading' | 'found' | 'not-found'>('idle');
  const otpRefs = useRef<(HTMLInputElement | null)[]>([]);

  const activeEmailInput = tab === 'register' ? regEmail : tab === 'login' ? loginId : '';

  useEffect(() => {
    const domain = extractEmailDomain(activeEmailInput);
    if (!domain || isPersonalEmailDomain(domain) || !isAcademicDomain(domain)) {
      setDetectedCollege(null);
      setLookupStatus('idle');
      return;
    }

    let cancelled = false;
    setLookupStatus('loading');
    const timer = window.setTimeout(() => {
      void lookupCollegeByEmail(activeEmailInput).then((match) => {
        if (cancelled) return;
        if (match) {
          setDetectedCollege(match);
          setLookupStatus('found');
        } else {
          setDetectedCollege(null);
          setLookupStatus('not-found');
        }
      });
    }, 250);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [activeEmailInput]);

  const applyCollegePatch = (email: string) => {
    const patch: Partial<UserProfile> = { email };
    if (detectedCollege) {
      patch.college = detectedCollege.name;
      if (detectedCollege.city) patch.city = detectedCollege.city;
      if (detectedCollege.hub) patch.hub = detectedCollege.hub;
    }
    onUpdateUser(patch);
  };

  const handleOtpChange = (index: number, value: string) => {
    const clean = value.replace(/\D/g, '').slice(-1);
    const next = [...otpDigits];
    next[index] = clean;
    setOtpDigits(next);
    if (clean && index < 5) {
      otpRefs.current[index + 1]?.focus();
    }
  };

  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (regName.trim()) onUpdateUser({ name: regName.trim() });
    if (regPhone.trim()) onUpdateUser({ phone: regPhone.trim() });
    if (regEmail.trim()) applyCollegePatch(regEmail.trim());
    setTab('otp');
  };

  const handleGoogleClick = async () => {
    setAuthError(null);
    setSigningIn(true);
    try {
      await onGoogleSignIn();
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : 'Google sign-in was cancelled or failed.'
      );
    } finally {
      setSigningIn(false);
    }
  };

  return (
    <div className="min-h-[100dvh] bg-background flex flex-col justify-center px-4 pt-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] lg:py-12">
      <div className="w-full max-w-md mx-auto flex flex-col gap-6">
        {/* Top Back Bar */}
        <header className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to welcome"
            className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-surface border border-outline-variant text-on-surface hover:bg-surface-container-low transition-colors"
          >
            <ArrowLeft className="w-5 h-5" aria-hidden="true" />
          </button>
          <span className="font-title text-base font-semibold text-on-surface">
            {ROLE_LABELS[role]}
          </span>
          <div className="w-10" aria-hidden="true" />
        </header>

        {/* Mode Switcher */}
        <div
          className="bg-surface-container-low p-1 rounded-xl grid grid-cols-3 gap-1"
          role="tablist"
          aria-label="Authentication modes"
        >
          {(
            [
              { id: 'login', label: 'Log In' },
              { id: 'register', label: 'Sign Up' },
              { id: 'otp', label: 'OTP Verify' },
            ] as const
          ).map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(item.id)}
                className={`py-2 rounded-lg font-label text-xs font-semibold transition-all whitespace-nowrap ${
                  active
                    ? 'bg-surface text-on-surface shadow-[0_1px_3px_rgba(23,32,51,0.08)]'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        {/* Login Panel */}
        {tab === 'login' && (
          <section className="bg-surface border border-outline-variant rounded-2xl p-5 lg:p-6 flex flex-col gap-5 shadow-[var(--shadow-card)]">
            <div className="flex flex-col gap-1">
              <h1 className="font-headline text-2xl font-bold text-on-surface">
                Welcome back
              </h1>
              <p className="font-body text-sm text-on-surface-variant">
                Sign in with your college email or phone number.
              </p>
            </div>

            <button
              type="button"
              disabled={signingIn}
              onClick={() => void handleGoogleClick()}
              className="w-full min-h-[46px] inline-flex items-center justify-center gap-2.5 bg-surface border border-outline-variant text-on-surface px-5 py-2.5 rounded-xl font-label text-sm font-semibold hover:bg-surface-container-low transition-colors disabled:opacity-60"
            >
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
              </svg>
              <span>{signingIn ? 'Signing in...' : 'Continue with Google'}</span>
            </button>

            {authError && (
              <p className="text-xs text-error bg-error-container/60 rounded-lg px-3 py-2">
                {authError}
              </p>
            )}

            <div className="flex items-center gap-3 text-[11px] text-muted">
              <span className="flex-1 h-px bg-outline-variant" />
              <span>or sign in with phone / email</span>
              <span className="flex-1 h-px bg-outline-variant" />
            </div>

            <form
              className="flex flex-col gap-4"
              onSubmit={(e) => {
                e.preventDefault();
                if (loginId.trim()) applyCollegePatch(loginId.trim());
                onAuthenticated();
              }}
            >
              <label className="flex flex-col gap-1.5">
                <span className="font-label text-xs font-semibold text-on-surface">
                  Phone or College Email
                </span>
                <input
                  type="text"
                  value={loginId}
                  onChange={(e) => setLoginId(e.target.value)}
                  className="w-full rounded-xl border border-outline-variant bg-surface px-3.5 py-2.5 text-sm text-on-surface focus:border-primary focus:ring-2 focus:ring-primary-container focus:outline-none"
                />
                {lookupStatus === 'loading' && (
                  <span className="inline-flex items-center gap-1.5 text-xs text-on-surface-variant">
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-primary" aria-hidden="true" />
                    <span>Detecting college from email...</span>
                  </span>
                )}
                {lookupStatus === 'found' && detectedCollege && (
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-on-success-container">
                    <CheckCircle2 className="w-3.5 h-3.5 text-success shrink-0" aria-hidden="true" />
                    <span className="truncate">
                      {detectedCollege.name}
                      {detectedCollege.city ? ` · ${detectedCollege.city}` : ''}
                    </span>
                  </span>
                )}
              </label>

              <label className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-label text-xs font-semibold text-on-surface">
                    Password
                  </span>
                  <button
                    type="button"
                    onClick={() => setTab('forgot')}
                    className="font-label text-xs font-semibold text-primary hover:underline"
                  >
                    Forgot password?
                  </button>
                </div>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-xl border border-outline-variant bg-surface px-3.5 py-2.5 text-sm text-on-surface focus:border-primary focus:ring-2 focus:ring-primary-container focus:outline-none"
                />
              </label>

              <button
                type="submit"
                className="w-full min-h-[46px] inline-flex items-center justify-center bg-primary text-on-primary px-5 py-3 rounded-xl font-label text-sm font-semibold hover:opacity-95 active:scale-[0.98] transition-all"
              >
                Sign In to CampusStay
              </button>
            </form>
          </section>
        )}

        {/* Register Panel */}
        {tab === 'register' && (
          <section className="bg-surface border border-outline-variant rounded-2xl p-5 lg:p-6 flex flex-col gap-5 shadow-[var(--shadow-card)]">
            <div className="flex flex-col gap-1">
              <h1 className="font-headline text-2xl font-bold text-on-surface">
                Create student account
              </h1>
              <p className="font-body text-sm text-on-surface-variant">
                Verify your phone and optional .edu.in email for a trust badge.
              </p>
            </div>

            <button
              type="button"
              disabled={signingIn}
              onClick={() => void handleGoogleClick()}
              className="w-full min-h-[46px] inline-flex items-center justify-center gap-2.5 bg-surface border border-outline-variant text-on-surface px-5 py-2.5 rounded-xl font-label text-sm font-semibold hover:bg-surface-container-low transition-colors disabled:opacity-60"
            >
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
              </svg>
              <span>{signingIn ? 'Signing in...' : 'Sign up with Google'}</span>
            </button>

            {authError && (
              <p className="text-xs text-error bg-error-container/60 rounded-lg px-3 py-2">
                {authError}
              </p>
            )}

            <div className="flex items-center gap-3 text-[11px] text-muted">
              <span className="flex-1 h-px bg-outline-variant" />
              <span>or use college details</span>
              <span className="flex-1 h-px bg-outline-variant" />
            </div>

            <form className="flex flex-col gap-4" onSubmit={handleRegisterSubmit}>
              <label className="flex flex-col gap-1.5">
                <span className="font-label text-xs font-semibold text-on-surface">
                  Full Name
                </span>
                <input
                  type="text"
                  value={regName}
                  onChange={(e) => setRegName(e.target.value)}
                  placeholder="e.g., Aarav Deshmukh"
                  className="w-full rounded-xl border border-outline-variant bg-surface px-3.5 py-2.5 text-sm text-on-surface placeholder:text-muted focus:border-primary focus:ring-2 focus:ring-primary-container focus:outline-none"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="font-label text-xs font-semibold text-on-surface">
                  Mobile Number (+91)
                </span>
                <input
                  type="tel"
                  value={regPhone}
                  onChange={(e) => setRegPhone(e.target.value)}
                  placeholder="+91 98204 51290"
                  className="w-full rounded-xl border border-outline-variant bg-surface px-3.5 py-2.5 text-sm text-on-surface font-mono tabular-nums placeholder:text-muted focus:border-primary focus:ring-2 focus:ring-primary-container focus:outline-none"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="font-label text-xs font-semibold text-on-surface">
                  College Email (Auto-detects your campus)
                </span>
                <input
                  type="email"
                  value={regEmail}
                  onChange={(e) => setRegEmail(e.target.value)}
                  placeholder="name@college.edu.in"
                  className="w-full rounded-xl border border-outline-variant bg-surface px-3.5 py-2.5 text-sm text-on-surface placeholder:text-muted focus:border-primary focus:ring-2 focus:ring-primary-container focus:outline-none"
                />
                {lookupStatus === 'loading' && (
                  <span className="inline-flex items-center gap-1.5 text-xs text-on-surface-variant">
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-primary" aria-hidden="true" />
                    <span>Fetching college details...</span>
                  </span>
                )}
                {lookupStatus === 'found' && detectedCollege && (
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-on-success-container">
                    <CheckCircle2 className="w-3.5 h-3.5 text-success shrink-0" aria-hidden="true" />
                    <span className="truncate">
                      Detected: {detectedCollege.name}
                      {detectedCollege.city ? ` · ${detectedCollege.city}` : ''}
                    </span>
                  </span>
                )}
                {lookupStatus === 'not-found' && (
                  <span className="text-xs text-on-surface-variant">
                    College not in directory yet — you can enter it in the next step.
                  </span>
                )}
              </label>

              <button
                type="submit"
                className="w-full min-h-[46px] inline-flex items-center justify-center bg-primary text-on-primary px-5 py-3 rounded-xl font-label text-sm font-semibold hover:opacity-95 active:scale-[0.98] transition-all"
              >
                Send OTP &amp; Continue
              </button>
            </form>
          </section>
        )}

        {/* OTP Panel */}
        {tab === 'otp' && (
          <section className="bg-surface border border-outline-variant rounded-2xl p-5 lg:p-6 flex flex-col gap-5 shadow-[var(--shadow-card)]">
            <div className="flex flex-col gap-1">
              <h1 className="font-headline text-2xl font-bold text-on-surface">
                Enter 6-digit OTP
              </h1>
              <p className="font-body text-sm text-on-surface-variant">
                Sent via SMS to <span className="font-mono tabular-nums">{user.phone}</span>
              </p>
            </div>

            <div className="grid grid-cols-6 gap-2">
              {otpDigits.map((digit, index) => (
                <input
                  key={index}
                  ref={(el) => {
                    otpRefs.current[index] = el;
                  }}
                  type="text"
                  inputMode="numeric"
                  maxLength={1}
                  value={digit}
                  aria-label={`OTP digit ${index + 1}`}
                  onChange={(e) => handleOtpChange(index, e.target.value)}
                  className="w-full h-12 text-center font-mono text-lg font-medium rounded-xl border border-primary bg-surface text-on-surface tabular-nums focus:ring-2 focus:ring-primary-container focus:outline-none"
                />
              ))}
            </div>

            <div className="flex items-center justify-between text-xs text-on-surface-variant">
              <span>{resentNotice ? 'New code sent to your mobile' : "Didn't receive it?"}</span>
              <button
                type="button"
                onClick={() => setResentNotice(true)}
                className="font-label font-semibold text-primary hover:underline"
              >
                {resentNotice ? 'Resend again' : 'Resend in 24s'}
              </button>
            </div>

            <button
              type="button"
              onClick={onProceedToOnboarding}
              className="w-full min-h-[46px] inline-flex items-center justify-center bg-primary text-on-primary px-5 py-3 rounded-xl font-label text-sm font-semibold hover:opacity-95 active:scale-[0.98] transition-all"
            >
              Verify &amp; Set Up Profile
            </button>
          </section>
        )}

        {/* Forgot Password Panel */}
        {tab === 'forgot' && (
          <section className="bg-surface border border-outline-variant rounded-2xl p-5 lg:p-6 flex flex-col gap-5 shadow-[var(--shadow-card)]">
            <div className="flex flex-col gap-1">
              <h1 className="font-headline text-2xl font-bold text-on-surface">
                Reset password
              </h1>
              <p className="font-body text-sm text-on-surface-variant">
                We&apos;ll send a verification code to your registered phone or email.
              </p>
            </div>
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-xs font-semibold text-on-surface">
                Registered Phone or Email
              </span>
              <input
                type="text"
                value={forgotId}
                onChange={(e) => setForgotId(e.target.value)}
                placeholder="+91 98204 51290"
                className="w-full rounded-xl border border-outline-variant bg-surface px-3.5 py-2.5 text-sm text-on-surface focus:border-primary focus:ring-2 focus:ring-primary-container focus:outline-none"
              />
            </label>
            <button
              type="button"
              onClick={() => setTab('otp')}
              className="w-full min-h-[46px] inline-flex items-center justify-center bg-primary text-on-primary px-5 py-3 rounded-xl font-label text-sm font-semibold hover:opacity-95"
            >
              Send Reset Code
            </button>
          </section>
        )}

        {/* Trust Note */}
        <div className="flex items-center justify-center gap-2 text-on-surface-variant">
          <ShieldCheck className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
          <span className="font-body text-xs">
            Your ID documents are encrypted and never shown publicly.
          </span>
        </div>
      </div>
    </div>
  );
}
