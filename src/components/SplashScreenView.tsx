import { Home } from 'lucide-react';

interface SplashScreenViewProps {
  fading?: boolean;
}

export function SplashScreenView({ fading = false }: SplashScreenViewProps) {
  return (
    <div
      role="status"
      aria-label="Loading CampusStay"
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-between px-6 pt-[max(2.5rem,env(safe-area-inset-top))] pb-[max(2.5rem,env(safe-area-inset-bottom))] text-white transition-opacity duration-300 ${
        fading ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
      style={{
        background:
          'radial-gradient(ellipse 90% 60% at 50% 0%, #4A74F0 0%, #315CDB 52%, #1E3FA8 100%)',
      }}
    >
      <div className="h-6" aria-hidden="true" />

      <div className="flex flex-col items-center gap-5 splash-pop">
        <div className="relative flex items-center justify-center">
          <div
            aria-hidden="true"
            className="absolute -inset-4 rounded-[36px] bg-white/15 blur-xl"
          />
          <div className="relative w-24 h-24 rounded-[28px] bg-white text-primary flex items-center justify-center shadow-[0_20px_50px_-12px_rgba(12,24,64,0.45)] ring-1 ring-white/60">
            <Home className="w-12 h-12" strokeWidth={2.2} aria-hidden="true" />
          </div>
        </div>

        <div className="flex flex-col items-center gap-1.5 text-center">
          <h1 className="font-headline text-3xl font-bold tracking-[-0.025em] text-white">
            CampusStay
          </h1>
          <p className="font-body text-sm text-white/80 tracking-wide">
            Verified student homes &amp; flatmates
          </p>
        </div>
      </div>

      <div className="flex flex-col items-center gap-3 w-full max-w-[200px]">
        <div className="w-full h-1.5 rounded-full bg-white/20 overflow-hidden">
          <div className="h-full rounded-full bg-white splash-progress" />
        </div>
        <span className="font-label text-[11px] font-medium text-white/70 tracking-wider uppercase">
          Zero Brokerage
        </span>
      </div>
    </div>
  );
}
