import { useState } from 'react';
import {
  ArrowLeft,
  BadgeCheck,
  Check,
  Heart,
  MessageSquare,
} from 'lucide-react';
import { formatINR } from '../data/seed';
import type { PropertyListing } from '../types';
import { Avatar, CampusMapCard, SafeImage } from '../components/Media';

interface PropertyDetailsScreenProps {
  listing: PropertyListing;
  isSaved: boolean;
  hasRequested: boolean;
  onBack: () => void;
  onToggleSave: () => void;
  onSendRequest: () => void;
  onStartChat: () => void;
}

export function PropertyDetailsScreen({
  listing,
  isSaved,
  hasRequested,
  onBack,
  onToggleSave,
  onSendRequest,
  onStartChat,
}: PropertyDetailsScreenProps) {
  const [activeImage, setActiveImage] = useState(0);
  const currentImg = listing.images[activeImage] ?? listing.images[0];

  return (
    <div className="min-h-screen bg-background pb-24 lg:pb-12">
      {/* Contextual Top Bar */}
      <header className="gpu-layer sticky top-0 z-20 lg:static bg-surface/95 lg:bg-transparent backdrop-blur-md border-b border-outline-variant lg:border-b-0 px-4 lg:px-6 py-2.5 lg:pt-6 lg:pb-2">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to explore"
            className="inline-flex items-center gap-2 h-10 px-3 lg:px-4 rounded-full bg-surface border border-outline-variant text-on-surface hover:bg-surface-container-low transition-colors text-sm font-label font-semibold"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span className="hidden lg:inline">Back to Explore</span>
          </button>

          <span className="lg:hidden font-title text-base font-semibold text-on-surface">
            Property Details
          </span>

          <button
            type="button"
            onClick={onToggleSave}
            aria-label={isSaved ? 'Remove listing from saved' : 'Save listing'}
            aria-pressed={isSaved}
            className={`inline-flex items-center justify-center gap-2 h-10 min-w-[40px] lg:px-4 rounded-full bg-surface border border-outline-variant transition-colors text-sm font-label font-semibold ${
              isSaved ? 'text-error' : 'text-on-surface hover:bg-surface-container-low'
            }`}
          >
            <Heart
              className="w-[18px] h-[18px]"
              fill={isSaved ? 'currentColor' : 'none'}
              aria-hidden="true"
            />
            <span className="hidden lg:inline">{isSaved ? 'Saved' : 'Save'}</span>
          </button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 lg:px-6 pt-4 grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-8 items-start">
        {/* Left Column: Gallery, About, Map */}
        <div className="lg:col-span-7 flex flex-col gap-5">
          {/* Photo Gallery */}
          <section className="flex flex-col gap-2.5">
            <div className="photo-frame rounded-3xl aspect-[16/10] shadow-[var(--shadow-card)]">
              <SafeImage
                src={currentImg}
                alt={`${listing.title} photo ${activeImage + 1}`}
                className="w-full h-full object-cover"
              />
              <span className="absolute bottom-3 right-3 px-2.5 py-1 rounded-full bg-surface/95 text-on-surface font-mono text-xs tabular-nums shadow-sm">
                {activeImage + 1} / {listing.images.length}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              {listing.images.map((img, idx) => (
                <button
                  key={`${listing.id}-img-${idx}`}
                  type="button"
                  onClick={() => setActiveImage(idx)}
                  aria-label={`View photo ${idx + 1}`}
                  className={`overflow-hidden rounded-xl aspect-[16/10] border-2 transition-colors ${
                    activeImage === idx
                      ? 'border-primary'
                      : 'border-outline-variant hover:border-primary/50'
                  }`}
                >
                  <SafeImage
                    src={img}
                    alt={`${listing.shortTitle} thumbnail ${idx + 1}`}
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          </section>

          {/* About this space */}
          <section className="bg-surface border border-outline-variant rounded-2xl p-5 flex flex-col gap-3.5">
            <h2 className="font-title text-base font-semibold text-on-surface">
              About this space
            </h2>
            <p className="font-body text-sm leading-relaxed text-on-surface-variant text-pretty">
              {listing.description}
            </p>
            <div className="flex flex-wrap gap-x-3 gap-y-1.5 pt-2 border-t border-outline-variant/60 text-xs font-label font-semibold text-on-surface">
              {listing.amenities.map((amenity, idx) => (
                <span key={amenity} className="inline-flex items-center gap-2">
                  <span>{amenity}</span>
                  {idx < listing.amenities.length - 1 && (
                    <span className="text-outline" aria-hidden="true">·</span>
                  )}
                </span>
              ))}
            </div>
          </section>

          {/* Location & Map */}
          <section className="bg-surface border border-outline-variant rounded-2xl p-5 flex flex-col gap-3.5">
            <h2 className="font-title text-base font-semibold text-on-surface">
              Location &amp; campus distance
            </h2>
            <CampusMapCard
              locality={listing.locality}
              campusName={listing.campusName}
              distanceKm={listing.distanceKm}
            />
            <p className="font-body text-xs text-on-surface-variant">
              {listing.walkTimeLabel}
            </p>
          </section>
        </div>

        {/* Right Column: Pricing, Action Buttons, Flatmates, Owner */}
        <div className="lg:col-span-5 flex flex-col gap-5 lg:sticky lg:top-24">
          {/* Title, Rent, Deposit & Verification */}
          <section className="bg-surface border border-outline-variant/85 rounded-3xl p-6 flex flex-col gap-4 shadow-[var(--shadow-card)]">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 font-label font-semibold text-on-success-container">
                <BadgeCheck className="w-4 h-4 text-success" aria-hidden="true" />
                <span>Property &amp; Owner Verified</span>
              </span>
              <span className="font-label font-semibold text-primary whitespace-nowrap">
                {listing.availabilityText}
              </span>
            </div>

            <div className="flex flex-col gap-1">
              <h1 className="font-headline text-xl lg:text-2xl font-bold text-on-surface text-balance">
                {listing.title}
              </h1>
              <p className="font-body text-sm text-on-surface-variant">
                {listing.address}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4 pt-3 border-t border-outline-variant">
              <div className="flex flex-col gap-0.5">
                <span className="font-label text-xs font-semibold text-on-surface-variant">
                  Monthly Rent
                </span>
                <span className="font-mono text-lg font-medium text-primary tabular-nums">
                  {formatINR(listing.rent)}/mo
                </span>
              </div>
              <div className="flex flex-col gap-0.5">
                <span className="font-label text-xs font-semibold text-on-surface-variant">
                  Security Deposit
                </span>
                <span className="font-mono text-lg font-medium text-on-surface tabular-nums">
                  {formatINR(listing.deposit)}
                </span>
              </div>
            </div>

            {/* Desktop Inline Actions */}
            <div className="hidden lg:flex items-center gap-2.5 pt-2">
              <button
                type="button"
                onClick={onStartChat}
                className="flex-1 min-h-[46px] inline-flex items-center justify-center gap-2 bg-primary-container text-on-primary-container px-4 py-2.5 rounded-xl font-label text-sm font-semibold hover:bg-primary-container/80 transition-colors"
              >
                <MessageSquare className="w-4 h-4" aria-hidden="true" />
                <span>Message</span>
              </button>
              <button
                type="button"
                disabled={hasRequested}
                onClick={onSendRequest}
                className={`flex-[1.6] min-h-[46px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl font-label text-sm font-semibold transition-all ${
                  hasRequested
                    ? 'bg-success-container text-on-success-container cursor-default'
                    : 'bg-primary text-on-primary hover:opacity-95 active:scale-[0.98]'
                }`}
              >
                {hasRequested && <Check className="w-4 h-4" aria-hidden="true" />}
                <span>{hasRequested ? 'Request Sent' : 'Send Request'}</span>
              </button>
            </div>
          </section>

          {/* Existing Flatmates */}
          <section className="bg-surface border border-outline-variant rounded-2xl p-5 flex flex-col gap-3.5">
            <h2 className="font-title text-base font-semibold text-on-surface">
              Existing flatmates ({listing.flatmates.length})
            </h2>
            <div className="flex flex-col gap-3">
              {listing.flatmates.map((mate) => (
                <div key={mate.name} className="flex items-center gap-3">
                  <Avatar
                    name={mate.name}
                    initials={mate.initials}
                    src={mate.avatarUrl}
                    tone={mate.tone}
                    size="md"
                  />
                  <div className="flex flex-col min-w-0">
                    <span className="font-label text-sm font-semibold text-on-surface">
                      {mate.name}
                    </span>
                    <span className="font-body text-xs text-on-surface-variant">
                      {mate.subtitle}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Owner & House Rules */}
          <section className="bg-surface border border-outline-variant rounded-2xl p-5 flex flex-col gap-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <Avatar
                  name={listing.ownerName}
                  initials={listing.ownerInitials}
                  tone="success"
                  size="md"
                />
                <div className="flex flex-col min-w-0">
                  <span className="font-label text-sm font-semibold text-on-surface truncate">
                    {listing.ownerName}
                  </span>
                  <span className="font-body text-xs text-on-surface-variant">
                    {listing.ownerRole}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={onStartChat}
                className="px-3.5 py-1.5 rounded-lg bg-primary-container text-on-primary-container font-label text-xs font-semibold hover:bg-primary-container/80 shrink-0"
              >
                Chat
              </button>
            </div>
            <div className="pt-3 border-t border-outline-variant flex flex-col gap-1">
              <h3 className="font-label text-xs font-semibold text-on-surface">
                House rules
              </h3>
              <p className="font-body text-xs text-on-surface-variant">
                {listing.houseRules}
              </p>
            </div>
          </section>
        </div>
      </main>

      {/* Mobile Sticky Bottom Action Bar */}
      <footer className="gpu-layer lg:hidden fixed bottom-0 inset-x-0 z-30 bg-surface/95 backdrop-blur-md border-t border-outline-variant px-4 py-3 flex items-center gap-2.5">
        <button
          type="button"
          onClick={onStartChat}
          className="flex-1 min-h-[46px] inline-flex items-center justify-center gap-1.5 bg-primary-container text-on-primary-container px-3 py-2.5 rounded-xl font-label text-sm font-semibold"
        >
          <MessageSquare className="w-4 h-4" aria-hidden="true" />
          <span>Message</span>
        </button>
        <button
          type="button"
          disabled={hasRequested}
          onClick={onSendRequest}
          className={`flex-[2] min-h-[46px] inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl font-label text-sm font-semibold transition-colors ${
            hasRequested
              ? 'bg-success-container text-on-success-container'
              : 'bg-primary text-on-primary hover:opacity-95'
          }`}
        >
          {hasRequested && <Check className="w-4 h-4" aria-hidden="true" />}
          <span>{hasRequested ? 'Request Sent' : 'Send Request'}</span>
        </button>
      </footer>
    </div>
  );
}
