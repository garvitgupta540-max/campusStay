import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Camera, CheckCircle2, Loader2 } from 'lucide-react';
import { formatINR } from '../data/seed';
import {
  extractEmailDomain,
  isAcademicDomain,
  isPersonalEmailDomain,
  lookupCollegeByEmail,
} from '../utils/collegeLookup';
import type { UserProfile } from '../types';
import { Avatar } from '../components/Media';

interface OnboardingScreenProps {
  user: UserProfile;
  onSaveUser: (patch: Partial<UserProfile>) => void;
  onFinish: () => void;
  onCancel: () => void;
}

const ACCOMMODATIONS: UserProfile['preferredAccommodation'][] = [
  'Shared Flat',
  'Private Room',
  'Student PG',
];

const FOOD_OPTIONS: UserProfile['foodPreference'][] = [
  'Vegetarian',
  'Non-Veg',
  'Eggetarian',
];

const HABIT_OPTIONS = [
  'Non-smoker',
  'Early riser',
  'Night owl',
  'Quiet study',
  'Pet friendly',
];

export function OnboardingScreen({
  user,
  onSaveUser,
  onFinish,
  onCancel,
}: OnboardingScreenProps) {
  const [step, setStep] = useState(1);
  const [collegeEmail, setCollegeEmail] = useState(user.email);
  const [college, setCollege] = useState(user.college);
  const [detectedHub, setDetectedHub] = useState<string | undefined>(undefined);
  const [lookupState, setLookupState] = useState<'idle' | 'loading' | 'found' | 'not-found' | 'personal'>('idle');
  const [course, setCourse] = useState(user.course);
  const [graduationYear, setGraduationYear] = useState(user.graduationYear);
  const [gender, setGender] = useState<UserProfile['gender']>(user.gender);
  const [city, setCity] = useState(user.city);
  const [budget, setBudget] = useState(user.budget);
  const [preferredAccommodation, setPreferredAccommodation] = useState(
    user.preferredAccommodation
  );
  const [moveInDate, setMoveInDate] = useState(user.moveInDate);
  const [foodPreference, setFoodPreference] = useState(user.foodPreference);
  const [habits, setHabits] = useState<string[]>(user.habits);
  const [photoNote, setPhotoNote] = useState(false);

  const runCollegeLookup = async (rawEmail: string) => {
    const domain = extractEmailDomain(rawEmail);
    if (!domain) {
      setLookupState('idle');
      return;
    }
    if (isPersonalEmailDomain(domain)) {
      setLookupState('personal');
      return;
    }
    setLookupState('loading');
    const result = await lookupCollegeByEmail(rawEmail);
    if (result) {
      setCollege(result.name);
      if (result.city) setCity(result.city);
      if (result.hub) setDetectedHub(result.hub);
      setLookupState('found');
    } else {
      setLookupState('not-found');
    }
  };

  useEffect(() => {
    const domain = extractEmailDomain(collegeEmail);
    if (!domain || isPersonalEmailDomain(domain) || !isAcademicDomain(domain)) {
      setLookupState(domain && isPersonalEmailDomain(domain) ? 'personal' : 'idle');
      return;
    }

    let cancelled = false;
    setLookupState('loading');
    const timer = window.setTimeout(() => {
      void lookupCollegeByEmail(collegeEmail).then((result) => {
        if (cancelled) return;
        if (result) {
          setCollege(result.name);
          if (result.city) setCity(result.city);
          if (result.hub) setDetectedHub(result.hub);
          setLookupState('found');
        } else {
          setLookupState('not-found');
        }
      });
    }, 300);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [collegeEmail]);

  const toggleHabit = (habit: string) => {
    setHabits((prev) =>
      prev.includes(habit) ? prev.filter((item) => item !== habit) : [...prev, habit]
    );
  };

  const handleComplete = () => {
    onSaveUser({
      email: collegeEmail.trim() || user.email,
      college,
      course,
      graduationYear,
      gender,
      city,
      hub:
        detectedHub ||
        (city === 'Bengaluru'
          ? 'Bengaluru · Koramangala'
          : city === 'Delhi NCR'
          ? 'Delhi · North Campus'
          : user.hub.startsWith('Pune')
          ? user.hub
          : 'Pune · Viman Nagar'),
      budget,
      preferredAccommodation,
      moveInDate,
      foodPreference,
      habits,
    });
    onFinish();
  };

  return (
    <div className="min-h-screen bg-background flex flex-col justify-between px-4 py-6 lg:py-12">
      <div className="w-full max-w-md lg:max-w-xl mx-auto flex-1 flex flex-col justify-between gap-6">
        {/* Progress Header */}
        <header className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => (step > 1 ? setStep(step - 1) : onCancel())}
              aria-label={step > 1 ? 'Previous step' : 'Back'}
              className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-surface border border-outline-variant text-on-surface hover:bg-surface-container-low transition-colors"
            >
              <ArrowLeft className="w-5 h-5" aria-hidden="true" />
            </button>
            <span className="font-mono text-xs text-on-surface-variant tabular-nums">
              Step {step} of 3
            </span>
            <button
              type="button"
              onClick={onCancel}
              className="font-label text-xs font-semibold text-on-surface-variant hover:text-primary px-2 py-1"
            >
              Skip
            </button>
          </div>
          <div className="w-full h-2 rounded-full bg-surface-container overflow-hidden">
            <div
              className="h-full bg-primary rounded-full transition-all duration-300"
              style={{ width: `${(step / 3) * 100}%` }}
            />
          </div>
        </header>

        {/* Steps */}
        <main className="flex-1 flex flex-col gap-5">
          {step === 1 && (
            <section className="flex flex-col gap-5">
              <div className="flex flex-col gap-1">
                <h1 className="font-headline text-2xl font-bold text-on-surface">
                  Tell us about your college
                </h1>
                <p className="font-body text-sm text-on-surface-variant">
                  We&apos;ll surface verified flats and roommates near your campus.
                </p>
              </div>

              <div className="bg-surface border border-outline-variant rounded-2xl p-5 flex flex-col gap-4 shadow-[var(--shadow-card-subtle)]">
                <div className="flex items-center gap-4">
                  <Avatar
                    name={user.name}
                    initials={user.name.slice(0, 2).toUpperCase()}
                    src={user.avatarUrl}
                    size="xl"
                  />
                  <div className="flex flex-col gap-1">
                    <span className="font-title text-base font-semibold text-on-surface">
                      {user.name}
                    </span>
                    <button
                      type="button"
                      onClick={() => setPhotoNote(true)}
                      className="inline-flex items-center gap-1.5 font-label text-xs font-semibold text-primary hover:underline"
                    >
                      <Camera className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{photoNote ? 'Photo looks great!' : 'Change photo'}</span>
                    </button>
                  </div>
                </div>

                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-xs font-semibold text-on-surface">
                    College Email ID
                  </span>
                  <div className="flex items-center gap-2">
                    <input
                      type="email"
                      value={collegeEmail}
                      onChange={(e) => setCollegeEmail(e.target.value)}
                      placeholder="you@college.edu.in"
                      className="flex-1 min-w-0 rounded-xl border border-outline-variant bg-surface px-3.5 py-2.5 text-sm text-on-surface placeholder:text-muted focus:border-primary focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => void runCollegeLookup(collegeEmail)}
                      disabled={lookupState === 'loading'}
                      className="px-3.5 py-2.5 rounded-xl bg-primary-container text-on-primary-container font-label text-xs font-semibold hover:opacity-90 disabled:opacity-60 whitespace-nowrap shrink-0"
                    >
                      {lookupState === 'loading' ? 'Checking...' : 'Fetch'}
                    </button>
                  </div>
                  {lookupState === 'loading' && (
                    <span className="inline-flex items-center gap-1.5 text-xs text-on-surface-variant">
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-primary" aria-hidden="true" />
                      <span>Looking up your college from email domain...</span>
                    </span>
                  )}
                  {lookupState === 'found' && (
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-on-success-container">
                      <CheckCircle2 className="w-3.5 h-3.5 text-success shrink-0" aria-hidden="true" />
                      <span>Auto-filled from your college email ID</span>
                    </span>
                  )}
                  {lookupState === 'personal' && (
                    <span className="text-xs text-on-surface-variant">
                      Personal email detected — enter your college manually below.
                    </span>
                  )}
                  {lookupState === 'not-found' && (
                    <span className="text-xs text-on-surface-variant">
                      Could not find this domain automatically — please type your college below.
                    </span>
                  )}
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-xs font-semibold text-on-surface">
                    College / University
                  </span>
                  <input
                    type="text"
                    value={college}
                    onChange={(e) => setCollege(e.target.value)}
                    placeholder="Auto-fills from college email or type manually"
                    className="w-full rounded-xl border border-outline-variant bg-surface px-3.5 py-2.5 text-sm text-on-surface focus:border-primary focus:outline-none"
                  />
                </label>

                <div className="grid grid-cols-2 gap-3">
                  <label className="flex flex-col gap-1.5">
                    <span className="font-label text-xs font-semibold text-on-surface">
                      Course
                    </span>
                    <input
                      type="text"
                      value={course}
                      onChange={(e) => setCourse(e.target.value)}
                      className="w-full rounded-xl border border-outline-variant bg-surface px-3.5 py-2.5 text-sm text-on-surface focus:border-primary focus:outline-none"
                    />
                  </label>
                  <label className="flex flex-col gap-1.5">
                    <span className="font-label text-xs font-semibold text-on-surface">
                      Graduation Year
                    </span>
                    <select
                      value={graduationYear}
                      onChange={(e) => setGraduationYear(e.target.value)}
                      className="w-full rounded-xl border border-outline-variant bg-surface px-3.5 py-2.5 text-sm text-on-surface focus:border-primary focus:outline-none"
                    >
                      <option value="2027">2027</option>
                      <option value="2028">2028</option>
                      <option value="2029">2029</option>
                    </select>
                  </label>
                </div>

                <div className="flex flex-col gap-1.5">
                  <span className="font-label text-xs font-semibold text-on-surface">
                    Gender
                  </span>
                  <div className="grid grid-cols-3 gap-2">
                    {(['Male', 'Female', 'Other'] as const).map((option) => {
                      const active = gender === option;
                      return (
                        <button
                          key={option}
                          type="button"
                          onClick={() => setGender(option)}
                          className={`py-2.5 rounded-xl font-label text-xs font-semibold border transition-colors ${
                            active
                              ? 'bg-primary-container text-on-primary-container border-primary'
                              : 'bg-surface text-on-surface border-outline-variant hover:bg-surface-container-low'
                          }`}
                        >
                          {option}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </section>
          )}

          {step === 2 && (
            <section className="flex flex-col gap-5">
              <div className="flex flex-col gap-1">
                <h1 className="font-headline text-2xl font-bold text-on-surface">
                  Budget &amp; stay preferences
                </h1>
                <p className="font-body text-sm text-on-surface-variant">
                  Set your monthly limit and preferred accommodation type.
                </p>
              </div>

              <div className="bg-surface border border-outline-variant rounded-2xl p-5 flex flex-col gap-5 shadow-[var(--shadow-card-subtle)]">
                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-xs font-semibold text-on-surface">
                    Preferred City
                  </span>
                  <select
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full rounded-xl border border-outline-variant bg-surface px-3.5 py-2.5 text-sm text-on-surface focus:border-primary focus:outline-none"
                  >
                    <option value="Pune">Pune</option>
                    <option value="Bengaluru">Bengaluru</option>
                    <option value="Delhi NCR">Delhi NCR</option>
                    <option value="Mumbai">Mumbai</option>
                  </select>
                </label>

                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <span className="font-label text-xs font-semibold text-on-surface">
                      Monthly Budget
                    </span>
                    <span className="font-mono text-sm font-medium text-primary tabular-nums">
                      {formatINR(budget)}/mo
                    </span>
                  </div>
                  <input
                    type="range"
                    min={5000}
                    max={25000}
                    step={500}
                    value={budget}
                    onChange={(e) => setBudget(Number(e.target.value))}
                    className="w-full accent-primary cursor-pointer"
                  />
                  <div className="flex justify-between text-[11px] font-mono text-muted tabular-nums">
                    <span>₹5,000</span>
                    <span>₹25,000</span>
                  </div>
                </div>

                <div className="flex flex-col gap-2">
                  <span className="font-label text-xs font-semibold text-on-surface">
                    Preferred Accommodation
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {ACCOMMODATIONS.map((item) => {
                      const active = preferredAccommodation === item;
                      return (
                        <button
                          key={item}
                          type="button"
                          onClick={() => setPreferredAccommodation(item)}
                          className={`px-4 py-2 rounded-full font-label text-xs font-semibold transition-colors ${
                            active
                              ? 'bg-primary text-on-primary'
                              : 'bg-surface border border-outline-variant text-on-surface hover:bg-surface-container-low'
                          }`}
                        >
                          {item}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-xs font-semibold text-on-surface">
                    Expected Move-in Date
                  </span>
                  <input
                    type="date"
                    value={moveInDate}
                    onChange={(e) => setMoveInDate(e.target.value)}
                    className="w-full rounded-xl border border-outline-variant bg-surface px-3.5 py-2.5 text-sm text-on-surface focus:border-primary focus:outline-none"
                  />
                </label>
              </div>
            </section>
          )}

          {step === 3 && (
            <section className="flex flex-col gap-5">
              <div className="flex flex-col gap-1">
                <h1 className="font-headline text-2xl font-bold text-on-surface">
                  Lifestyle &amp; habits
                </h1>
                <p className="font-body text-sm text-on-surface-variant">
                  Helps surface roommates with matching daily routines.
                </p>
              </div>

              <div className="bg-surface border border-outline-variant rounded-2xl p-5 flex flex-col gap-5 shadow-[var(--shadow-card-subtle)]">
                <div className="flex flex-col gap-2">
                  <span className="font-label text-xs font-semibold text-on-surface">
                    Food Preference
                  </span>
                  <div className="grid grid-cols-3 gap-2">
                    {FOOD_OPTIONS.map((item) => {
                      const active = foodPreference === item;
                      return (
                        <button
                          key={item}
                          type="button"
                          onClick={() => setFoodPreference(item)}
                          className={`py-2.5 rounded-xl font-label text-xs font-semibold border transition-colors ${
                            active
                              ? 'bg-primary-container text-on-primary-container border-primary'
                              : 'bg-surface text-on-surface border-outline-variant hover:bg-surface-container-low'
                          }`}
                        >
                          {item}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex flex-col gap-2">
                  <span className="font-label text-xs font-semibold text-on-surface">
                    Daily Rhythm &amp; Habits
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {HABIT_OPTIONS.map((habit) => {
                      const active = habits.includes(habit);
                      return (
                        <button
                          key={habit}
                          type="button"
                          onClick={() => toggleHabit(habit)}
                          className={`px-4 py-2 rounded-full font-label text-xs font-semibold transition-colors ${
                            active
                              ? 'bg-secondary-container text-on-secondary-container border border-secondary/30'
                              : 'bg-surface border border-outline-variant text-on-surface hover:bg-surface-container-low'
                          }`}
                        >
                          {habit}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </section>
          )}
        </main>

        {/* Bottom CTA */}
        <footer className="flex flex-col gap-2">
          <button
            type="button"
            onClick={() => (step < 3 ? setStep(step + 1) : handleComplete())}
            className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 bg-primary text-on-primary px-5 py-3 rounded-xl font-label text-sm font-semibold hover:opacity-95 active:scale-[0.98] transition-all"
          >
            <span>{step < 3 ? 'Continue' : 'Finish & Explore Stays'}</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </footer>
      </div>
    </div>
  );
}
