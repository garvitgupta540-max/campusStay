import { useState } from 'react';
import { Building2, MapPin, Navigation } from 'lucide-react';

interface SafeImageProps {
  src: string;
  alt: string;
  className?: string;
}

export function SafeImage({ src, alt, className = '' }: SafeImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-primary-container via-surface-container-low to-secondary-container text-on-primary-container/70 ${className}`}
      >
        <Building2 className="w-8 h-8 mb-1.5 opacity-60" aria-hidden="true" />
        <span className="text-xs font-medium px-3 text-center line-clamp-1">{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

interface AvatarProps {
  name: string;
  initials: string;
  src?: string;
  tone?: 'primary' | 'secondary' | 'success';
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<AvatarProps['size']>, string> = {
  sm: 'w-9 h-9 text-xs',
  md: 'w-11 h-11 text-sm',
  lg: 'w-14 h-14 text-base',
  xl: 'w-16 h-16 text-lg',
};

const TONE_CLASSES: Record<NonNullable<AvatarProps['tone']>, string> = {
  primary: 'bg-primary-container text-on-primary-container',
  secondary: 'bg-secondary-container text-on-secondary-container',
  success: 'bg-success-container text-on-success-container',
};

export function Avatar({
  name,
  initials,
  src,
  tone = 'primary',
  size = 'md',
  className = '',
}: AvatarProps) {
  const [failed, setFailed] = useState(false);

  if (src && !failed) {
    return (
      <img
        src={src}
        alt={name}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`${SIZE_CLASSES[size]} rounded-full object-cover border border-outline-variant shrink-0 ${className}`}
      />
    );
  }

  return (
    <div
      role="img"
      aria-label={name}
      className={`${SIZE_CLASSES[size]} ${TONE_CLASSES[tone]} rounded-full border border-outline-variant shrink-0 flex items-center justify-center font-title font-semibold tracking-tight ${className}`}
    >
      {initials}
    </div>
  );
}

export function KothrudIllustration() {
  return (
    <div className="relative w-full h-full bg-gradient-to-br from-[#E4ECFF] via-[#F1F3FA] to-[#E6F7EF] overflow-hidden flex items-end justify-center">
      <svg
        viewBox="0 0 320 240"
        className="w-full h-full"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <circle cx="248" cy="56" r="28" fill="#FEF3C7" />
        <path d="M0 198C60 178 128 176 205 186C255 193 292 182 320 174V240H0V198Z" fill="#DCE5F7" />
        <rect x="28" y="114" width="66" height="92" rx="6" fill="#FFFFFF" stroke="#CBD2E6" strokeWidth="1.5" />
        <rect x="42" y="128" width="14" height="16" rx="2" fill="#EFF0FF" />
        <rect x="64" y="128" width="14" height="16" rx="2" fill="#EFF0FF" />
        <rect x="42" y="152" width="14" height="16" rx="2" fill="#EFF0FF" />
        <rect x="64" y="152" width="14" height="16" rx="2" fill="#EFF0FF" />
        <rect x="108" y="86" width="84" height="120" rx="8" fill="#FFFFFF" stroke="#CBD2E6" strokeWidth="1.5" />
        <rect x="108" y="86" width="84" height="16" rx="4" fill="#315CDB" />
        <rect x="124" y="116" width="18" height="20" rx="3" fill="#EFF0FF" />
        <rect x="156" y="116" width="18" height="20" rx="3" fill="#EFF0FF" />
        <rect x="124" y="148" width="18" height="20" rx="3" fill="#EFF0FF" />
        <rect x="156" y="148" width="18" height="20" rx="3" fill="#EFF0FF" />
        <rect x="142" y="180" width="16" height="26" rx="2" fill="#172033" fillOpacity="0.14" />
        <rect x="212" y="126" width="76" height="80" rx="6" fill="#FFFFFF" stroke="#CBD2E6" strokeWidth="1.5" />
        <rect x="226" y="142" width="14" height="14" rx="2" fill="#E6F7EF" />
        <rect x="256" y="142" width="14" height="14" rx="2" fill="#E6F7EF" />
        <circle cx="96" cy="182" r="24" fill="#16A36A" fillOpacity="0.22" />
        <circle cx="106" cy="172" r="18" fill="#16A36A" fillOpacity="0.32" />
        <rect x="100" y="186" width="4" height="22" rx="2" fill="#555E74" fillOpacity="0.4" />
        <circle cx="212" cy="188" r="20" fill="#16A36A" fillOpacity="0.25" />
        <rect x="210" y="192" width="4" height="16" rx="2" fill="#555E74" fillOpacity="0.4" />
        <rect x="0" y="206" width="320" height="34" fill="#172033" fillOpacity="0.06" />
        <line x1="16" y1="223" x2="64" y2="223" stroke="#FFFFFF" strokeWidth="3" strokeDasharray="16 14" strokeLinecap="round" />
        <line x1="108" y1="223" x2="292" y2="223" stroke="#FFFFFF" strokeWidth="3" strokeDasharray="16 14" strokeLinecap="round" />
      </svg>
      <div className="absolute top-3 left-3 bg-surface/90 backdrop-blur-sm border border-outline-variant rounded-md px-2.5 py-1 text-[11px] font-label font-semibold text-on-surface flex items-center gap-1">
        <MapPin className="w-3 h-3 text-primary" aria-hidden="true" />
        <span>Paud Rd · MIT-WPU</span>
      </div>
    </div>
  );
}

interface CampusMapProps {
  locality: string;
  campusName: string;
  distanceKm: number;
}

export function CampusMapCard({ locality, campusName, distanceKm }: CampusMapProps) {
  const [activePin, setActivePin] = useState<'property' | 'campus' | 'hub'>('property');

  const details = {
    property: `Selected Stay · ${locality} (${distanceKm.toFixed(1)} km from ${campusName})`,
    campus: `${campusName} Main Gate · ${Math.max(4, Math.round(distanceKm * 11))} min walk`,
    hub: `Metro / Transit Stop · 4 min cycle`,
  };

  return (
    <div className="flex flex-col gap-2.5">
      <div className="relative overflow-hidden rounded-lg border border-outline-variant aspect-[16/9] bg-[#EDF2FC]">
        <svg
          viewBox="0 0 640 360"
          className="w-full h-full"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-label={`Interactive neighborhood map of ${locality} near ${campusName}`}
        >
          <rect width="640" height="360" fill="#EDF2FC" />
          <path d="M0 95H640M0 205H640M0 295H640" stroke="#FFFFFF" strokeWidth="18" />
          <path d="M125 0V360M285 0V360M475 0V360" stroke="#FFFFFF" strokeWidth="16" />
          <path d="M0 95H640M0 205H640M0 295H640" stroke="#DCE3F5" strokeWidth="1.5" />
          <path d="M125 0V360M285 0V360M475 0V360" stroke="#DCE3F5" strokeWidth="1.5" />

          <rect x="24" y="114" width="84" height="72" rx="10" fill="#E6F7EF" stroke="#C6EBD9" />
          <rect x="308" y="20" width="144" height="58" rx="10" fill="#E1E8FA" />
          <rect x="308" y="222" width="144" height="56" rx="10" fill="#E6F7EF" stroke="#C6EBD9" />
          <rect x="496" y="114" width="120" height="72" rx="10" fill="#F1F3FA" stroke="#E2E6F2" />
          <rect x="148" y="222" width="116" height="56" rx="10" fill="#F1F3FA" stroke="#E2E6F2" />

          {/* Walking Route */}
          <path
            d="M210 154 L285 154 L285 95 L430 95"
            stroke="#315CDB"
            strokeWidth="4"
            strokeDasharray="8 6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          <text x="164" y="182" fill="#555E74" fontSize="13" fontFamily="Instrument Sans, sans-serif" fontWeight="600">
            {locality}
          </text>
          <text x="322" y="54" fill="#00277F" fontSize="13" fontFamily="Instrument Sans, sans-serif" fontWeight="600">
            {campusName} Campus
          </text>
          <text x="514" y="155" fill="#555E74" fontSize="12" fontFamily="Instrument Sans, sans-serif">
            Market &amp; Transit
          </text>
        </svg>

        <button
          type="button"
          onClick={() => setActivePin('property')}
          className={`absolute left-[31%] top-[36%] -translate-x-1/2 -translate-y-1/2 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-label font-semibold shadow-md transition-transform ${
            activePin === 'property'
              ? 'bg-primary text-on-primary scale-105'
              : 'bg-surface text-on-surface border border-outline-variant hover:border-primary'
          }`}
        >
          <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Flat</span>
        </button>

        <button
          type="button"
          onClick={() => setActivePin('campus')}
          className={`absolute left-[67%] top-[26%] -translate-x-1/2 -translate-y-1/2 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-label font-semibold shadow-md transition-transform ${
            activePin === 'campus'
              ? 'bg-success text-white scale-105'
              : 'bg-surface text-on-surface border border-outline-variant hover:border-success'
          }`}
        >
          <Navigation className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{campusName}</span>
        </button>

        <button
          type="button"
          onClick={() => setActivePin('hub')}
          className={`absolute left-[84%] top-[62%] -translate-x-1/2 -translate-y-1/2 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-xs font-label font-semibold shadow-md transition-transform ${
            activePin === 'hub'
              ? 'bg-secondary text-white scale-105'
              : 'bg-surface text-on-surface border border-outline-variant hover:border-secondary'
          }`}
        >
          <span>Metro</span>
        </button>
      </div>
      <div className="flex items-center justify-between gap-3 text-xs text-on-surface-variant">
        <span>{details[activePin]}</span>
        <span className="font-mono tabular-nums text-primary shrink-0">{distanceKm.toFixed(1)} km</span>
      </div>
    </div>
  );
}
