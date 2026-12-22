import { useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  CheckCircle2,
  Loader2,
  Star,
  Upload,
  X,
} from 'lucide-react';
import { ASSETS } from '../data/seed';
import type { PropertyListing, UserProfile } from '../types';
import { SafeImage } from '../components/Media';
import {
  MAX_LISTING_PHOTOS,
  MAX_TOTAL_IMAGE_CHARS,
  compressListingPhoto,
} from '../utils/imageUpload';

interface ShareFlatScreenProps {
  user: UserProfile;
  onPublish: (listing: PropertyListing) => void;
  onClose: () => void;
  onOpenListing: (id: string) => void;
}

const AMENITIES = ['Wi-Fi', 'Washing Machine', 'Kitchen', 'AC', 'Parking', 'Study Desk'];

const PHOTO_POOL = [
  { label: 'Living Room', src: ASSETS.flatLiving },
  { label: 'Bedroom', src: ASSETS.sharedBedroom },
  { label: 'Study Corner', src: ASSETS.kothrudPg },
];

export function ShareFlatScreen({
  user,
  onPublish,
  onClose,
  onOpenListing,
}: ShareFlatScreenProps) {
  const [step, setStep] = useState(1);
  const [publishedId, setPublishedId] = useState<string | null>(null);
  const [location, setLocation] = useState('Lane 7, Viman Nagar, Pune');
  const [bedrooms, setBedrooms] = useState('2 BHK');
  const [availableRooms, setAvailableRooms] = useState(1);
  const [availableBeds, setAvailableBeds] = useState(1);
  const [rent, setRent] = useState(11500);
  const [deposit, setDeposit] = useState(20000);
  const [existingFlatmates, setExistingFlatmates] = useState('2 students (MIT-WPU & Symbiosis)');
  const [selectedAmenities, setSelectedAmenities] = useState<string[]>([
    'Wi-Fi',
    'Washing Machine',
    'Kitchen',
  ]);
  const [selectedPhotos, setSelectedPhotos] = useState<string[]>([ASSETS.flatLiving]);
  const [isDragging, setIsDragging] = useState(false);
  const [uploadingPhotos, setUploadingPhotos] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const [description, setDescription] = useState(
    'Sunlit 2BHK near Symbiosis. Looking for a tidy, easygoing student to take the second bedroom.'
  );
  const [houseRules, setHouseRules] = useState('No smoking indoors · Quiet hours after 11 PM');
  const [moveInDate, setMoveInDate] = useState('2027-01-15');

  const toggleAmenity = (item: string) => {
    setSelectedAmenities((prev) =>
      prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item]
    );
  };

  const processFiles = async (fileList: FileList | File[]) => {
    const incoming = Array.from(fileList);
    if (incoming.length === 0) return;

    const remainingSlots = MAX_LISTING_PHOTOS - selectedPhotos.length;
    if (remainingSlots <= 0) {
      setPhotoError(`You can upload up to ${MAX_LISTING_PHOTOS} photos per listing.`);
      return;
    }

    setPhotoError(null);
    setUploadingPhotos(true);

    try {
      const nextPhotos = [...selectedPhotos];
      let totalChars = nextPhotos.reduce(
        (sum, src) => sum + (src.startsWith('data:') ? src.length : 0),
        0
      );
      const errors: string[] = [];

      for (const file of incoming.slice(0, remainingSlots)) {
        try {
          const compressed = await compressListingPhoto(file);
          if (totalChars + compressed.length > MAX_TOTAL_IMAGE_CHARS) {
            errors.push('Total photo size limit reached. Remove a photo to add another.');
            break;
          }
          nextPhotos.push(compressed);
          totalChars += compressed.length;
        } catch (err) {
          errors.push(
            err instanceof Error ? err.message : `Could not process "${file.name}".`
          );
        }
      }

      if (incoming.length > remainingSlots) {
        errors.push(`Only the first ${remainingSlots} photo(s) were added (max ${MAX_LISTING_PHOTOS}).`);
      }

      setSelectedPhotos(nextPhotos);
      if (errors.length > 0) {
        setPhotoError(errors[0]);
      }
    } finally {
      setUploadingPhotos(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
      if (cameraInputRef.current) {
        cameraInputRef.current.value = '';
      }
    }
  };

  const handleRemovePhoto = (index: number) => {
    setPhotoError(null);
    setSelectedPhotos((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleMakeCover = (index: number) => {
    setSelectedPhotos((prev) => {
      if (index <= 0 || index >= prev.length) return prev;
      const target = prev[index];
      return [target, ...prev.slice(0, index), ...prev.slice(index + 1)];
    });
  };

  const handleAddSamplePhoto = () => {
    const next = PHOTO_POOL.find((p) => !selectedPhotos.includes(p.src));
    if (next && selectedPhotos.length < MAX_LISTING_PHOTOS) {
      setPhotoError(null);
      setSelectedPhotos((prev) => [...prev, next.src]);
    }
  };

  const handlePublish = () => {
    const id = `prop-user-${Date.now()}`;
    const locality = location.split(',')[1]?.trim() || location.split(',')[0]?.trim() || 'Pune';
    const newListing: PropertyListing = {
      id,
      title: `${bedrooms} Shared Flat · ${locality}`,
      shortTitle: `${bedrooms} in ${locality}`,
      type: 'flat',
      rent: rent || 11500,
      deposit: deposit || 20000,
      city: location.toLowerCase().includes('bengaluru')
        ? 'Bengaluru'
        : location.toLowerCase().includes('delhi')
        ? 'Delhi NCR'
        : 'Pune',
      locality,
      address: `${location} · Posted by ${user.name}`,
      campusTag: locality.toLowerCase().includes('kothrud')
        ? 'mitwpu'
        : locality.toLowerCase().includes('shivaji')
        ? 'coep'
        : 'symbiosis',
      campusName: locality.toLowerCase().includes('kothrud')
        ? 'MIT-WPU'
        : locality.toLowerCase().includes('shivaji')
        ? 'COEP Tech'
        : 'Symbiosis',
      distanceKm: 0.9,
      distanceLabel: `0.9 km from campus`,
      walkTimeLabel: `Short walk to nearby campus & transit · ${existingFlatmates}`,
      badgeText: 'Student Listed',
      badgeTone: 'primary',
      secondaryTag: `${availableBeds} bed left · Zero Brokerage`,
      availabilityText: `${availableBeds} ${availableBeds === 1 ? 'Bed' : 'Beds'} Available`,
      roomSummary: `${availableRooms} Room · ${selectedAmenities.slice(0, 2).join(' & ') || 'Furnished'}`,
      description,
      amenities: selectedAmenities.length > 0 ? selectedAmenities : ['Wi-Fi', 'Furnished'],
      houseRules,
      moveInDate,
      genderPolicy: 'Co-ed / Any',
      ownerName: user.name,
      ownerRole: 'Existing Flatmate',
      ownerInitials: user.name
        .split(' ')
        .map((n) => n[0])
        .join('')
        .slice(0, 2)
        .toUpperCase(),
      flatmates: [
        {
          name: user.name,
          subtitle: `${user.course} · ${existingFlatmates}`,
          initials: user.name
            .split(' ')
            .map((n) => n[0])
            .join('')
            .slice(0, 2)
            .toUpperCase(),
          tone: 'primary',
          avatarUrl: user.avatarUrl,
        },
      ],
      images:
        selectedPhotos.length > 0 ? selectedPhotos : [ASSETS.flatLiving],
      featured: true,
      postedByUser: true,
      moderationStatus: 'Pending Review',
    };

    onPublish(newListing);
    setPublishedId(id);
  };

  if (publishedId) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md bg-surface border border-outline-variant rounded-2xl p-6 lg:p-8 flex flex-col items-center text-center gap-4 shadow-[var(--shadow-card)]">
          <div className="w-14 h-14 rounded-full bg-success-container text-on-success-container flex items-center justify-center">
            <CheckCircle2 className="w-7 h-7" aria-hidden="true" />
          </div>
          <h1 className="font-headline text-2xl font-bold text-on-surface">
            Listing Published
          </h1>
          <p className="font-body text-sm text-on-surface-variant">
            Your flat listing is now live in Explore and queued for verification badge review.
          </p>
          <div className="w-full flex flex-col sm:flex-row gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => onOpenListing(publishedId)}
              className="flex-1 min-h-[44px] px-4 py-2.5 rounded-xl bg-primary text-on-primary font-label text-sm font-semibold hover:opacity-95"
            >
              View Listing
            </button>
            <button
              type="button"
              onClick={onClose}
              className="flex-1 min-h-[44px] px-4 py-2.5 rounded-xl bg-surface-container-low text-on-surface font-label text-sm font-semibold hover:bg-surface-container"
            >
              Back Home
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex flex-col justify-between px-4 py-6 lg:py-10">
      <div className="w-full max-w-md lg:max-w-xl mx-auto flex-1 flex flex-col justify-between gap-6">
        {/* Header & Progress */}
        <header className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={onClose}
              aria-label="Close listing form"
              className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-surface border border-outline-variant text-on-surface hover:bg-surface-container-low"
            >
              <ArrowLeft className="w-5 h-5" aria-hidden="true" />
            </button>
            <span className="font-title text-base font-semibold text-on-surface">
              Upload a Flat
            </span>
            <span className="font-mono text-xs text-on-surface-variant tabular-nums">
              {step} / 3
            </span>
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
            <section className="bg-surface border border-outline-variant rounded-2xl p-5 flex flex-col gap-4 shadow-[var(--shadow-card)]">
              <h1 className="font-headline text-xl font-bold text-on-surface">
                Flat &amp; rent details
              </h1>

              <label className="flex flex-col gap-1.5">
                <span className="font-label text-xs font-semibold text-on-surface">
                  Property Location
                </span>
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="w-full rounded-xl border border-outline-variant bg-surface px-3.5 py-2.5 text-sm text-on-surface focus:border-primary focus:outline-none"
                />
              </label>

              <div className="grid grid-cols-3 gap-2.5">
                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-xs font-semibold text-on-surface-variant">
                    Bedrooms
                  </span>
                  <select
                    value={bedrooms}
                    onChange={(e) => setBedrooms(e.target.value)}
                    className="w-full rounded-xl border border-outline-variant bg-surface px-2.5 py-2 text-sm text-on-surface focus:border-primary focus:outline-none"
                  >
                    <option value="1 BHK">1 BHK</option>
                    <option value="2 BHK">2 BHK</option>
                    <option value="3 BHK">3 BHK</option>
                  </select>
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-xs font-semibold text-on-surface-variant">
                    Avail. Rooms
                  </span>
                  <input
                    type="number"
                    min={1}
                    max={5}
                    value={availableRooms}
                    onChange={(e) => setAvailableRooms(Number(e.target.value) || 1)}
                    className="w-full rounded-xl border border-outline-variant bg-surface px-2.5 py-2 font-mono text-sm text-on-surface tabular-nums focus:border-primary focus:outline-none"
                  />
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-xs font-semibold text-on-surface-variant">
                    Avail. Beds
                  </span>
                  <input
                    type="number"
                    min={1}
                    max={6}
                    value={availableBeds}
                    onChange={(e) => setAvailableBeds(Number(e.target.value) || 1)}
                    className="w-full rounded-xl border border-outline-variant bg-surface px-2.5 py-2 font-mono text-sm text-on-surface tabular-nums focus:border-primary focus:outline-none"
                  />
                </label>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-xs font-semibold text-on-surface">
                    Rent per Person (₹)
                  </span>
                  <input
                    type="number"
                    step={500}
                    value={rent}
                    onChange={(e) => setRent(Number(e.target.value) || 0)}
                    className="w-full rounded-xl border border-outline-variant bg-surface px-3.5 py-2.5 font-mono text-sm text-on-surface tabular-nums focus:border-primary focus:outline-none"
                  />
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-xs font-semibold text-on-surface">
                    Security Deposit (₹)
                  </span>
                  <input
                    type="number"
                    step={1000}
                    value={deposit}
                    onChange={(e) => setDeposit(Number(e.target.value) || 0)}
                    className="w-full rounded-xl border border-outline-variant bg-surface px-3.5 py-2.5 font-mono text-sm text-on-surface tabular-nums focus:border-primary focus:outline-none"
                  />
                </label>
              </div>

              <label className="flex flex-col gap-1.5">
                <span className="font-label text-xs font-semibold text-on-surface">
                  Existing Flatmates
                </span>
                <input
                  type="text"
                  value={existingFlatmates}
                  onChange={(e) => setExistingFlatmates(e.target.value)}
                  className="w-full rounded-xl border border-outline-variant bg-surface px-3.5 py-2.5 text-sm text-on-surface focus:border-primary focus:outline-none"
                />
              </label>
            </section>
          )}

          {step === 2 && (
            <section className="bg-surface border border-outline-variant/85 rounded-3xl p-5 lg:p-6 flex flex-col gap-5 shadow-[var(--shadow-card)]">
              <h1 className="font-headline text-xl font-bold text-on-surface">
                Facilities &amp; photos
              </h1>

              <div className="flex flex-col gap-2">
                <span className="font-label text-xs font-semibold text-on-surface">
                  Included Amenities
                </span>
                <div className="flex flex-wrap gap-2">
                  {AMENITIES.map((amenity) => {
                    const active = selectedAmenities.includes(amenity);
                    return (
                      <button
                        key={amenity}
                        type="button"
                        onClick={() => toggleAmenity(amenity)}
                        className={`px-3.5 py-1.5 rounded-full font-label text-xs font-semibold transition-colors ${
                          active
                            ? 'bg-primary-container text-on-primary-container border border-primary/30'
                            : 'bg-surface border border-outline-variant text-on-surface hover:bg-surface-container-low'
                        }`}
                      >
                        {amenity}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-label text-xs font-semibold text-on-surface">
                    Property Photos
                  </span>
                  <span className="font-mono text-xs text-on-surface-variant tabular-nums">
                    {selectedPhotos.length} / {MAX_LISTING_PHOTOS}
                  </span>
                </div>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  className="sr-only"
                  onChange={(e) => {
                    if (e.target.files) {
                      void processFiles(e.target.files);
                    }
                  }}
                />
                <input
                  ref={cameraInputRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  className="sr-only"
                  onChange={(e) => {
                    if (e.target.files) {
                      void processFiles(e.target.files);
                    }
                  }}
                />

                {selectedPhotos.length < MAX_LISTING_PHOTOS && (
                  <div className="flex flex-col gap-3">
                    <div
                      role="button"
                      tabIndex={0}
                      onClick={() => fileInputRef.current?.click()}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          fileInputRef.current?.click();
                        }
                      }}
                      onDragOver={(e) => {
                        e.preventDefault();
                        setIsDragging(true);
                      }}
                      onDragLeave={() => setIsDragging(false)}
                      onDrop={(e) => {
                        e.preventDefault();
                        setIsDragging(false);
                        if (e.dataTransfer.files) {
                          void processFiles(e.dataTransfer.files);
                        }
                      }}
                      className={`rounded-2xl border-2 border-dashed px-4 py-6 flex flex-col items-center justify-center gap-2 text-center cursor-pointer transition-colors ${
                        isDragging
                          ? 'border-primary bg-primary-container/40'
                          : 'border-outline bg-surface-container-low/70 hover:border-primary hover:bg-primary-container/20'
                      }`}
                    >
                      <div className="w-11 h-11 rounded-2xl bg-primary-container text-on-primary-container flex items-center justify-center">
                        {uploadingPhotos ? (
                          <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" />
                        ) : (
                          <Upload className="w-5 h-5" aria-hidden="true" />
                        )}
                      </div>
                      <div className="flex flex-col gap-0.5">
                        <span className="font-label text-sm font-semibold text-on-surface">
                          {uploadingPhotos
                            ? 'Optimizing photos...'
                            : 'Upload photos from your device'}
                        </span>
                        <span className="font-body text-xs text-on-surface-variant">
                          Drag &amp; drop or tap to choose JPG, PNG, or WebP (auto-compressed)
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        disabled={uploadingPhotos}
                        onClick={() => cameraInputRef.current?.click()}
                        className="min-h-[44px] px-4 py-2.5 rounded-xl bg-primary-container text-on-primary-container font-label text-xs font-semibold inline-flex items-center justify-center gap-2 hover:opacity-90 disabled:opacity-60"
                      >
                        <Camera className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>Take Photo</span>
                      </button>
                      <button
                        type="button"
                        disabled={uploadingPhotos}
                        onClick={() => fileInputRef.current?.click()}
                        className="min-h-[44px] px-4 py-2.5 rounded-xl bg-surface border border-outline-variant text-on-surface font-label text-xs font-semibold inline-flex items-center justify-center gap-2 hover:bg-surface-container-low disabled:opacity-60"
                      >
                        <Upload className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>Choose Gallery</span>
                      </button>
                    </div>
                  </div>
                )}

                {photoError && (
                  <p role="alert" className="text-xs font-medium text-error">
                    {photoError}
                  </p>
                )}

                {selectedPhotos.length > 0 && (
                  <div className="grid grid-cols-2 gap-3">
                    {selectedPhotos.map((src, idx) => (
                      <div
                        key={`${idx}-${src.slice(-24)}`}
                        className="group photo-frame relative aspect-[16/10] rounded-2xl"
                      >
                        <SafeImage
                          src={src}
                          alt={`Property photo ${idx + 1}`}
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-black/75 to-transparent flex items-end justify-between px-2.5 pb-2">
                          {idx === 0 ? (
                            <span className="font-label text-[11px] font-semibold text-white">
                              Cover Photo
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleMakeCover(idx)}
                              className="inline-flex items-center gap-1 font-label text-[11px] font-semibold text-white/95 hover:text-white"
                            >
                              <Star className="w-3 h-3" aria-hidden="true" />
                              <span>Make Cover</span>
                            </button>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemovePhoto(idx)}
                          aria-label={`Remove photo ${idx + 1}`}
                          className="absolute top-2 right-2 w-7 h-7 rounded-full bg-black/65 hover:bg-error text-white flex items-center justify-center transition-colors backdrop-blur-xs"
                        >
                          <X className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {selectedPhotos.length < MAX_LISTING_PHOTOS &&
                  PHOTO_POOL.some((p) => !selectedPhotos.includes(p.src)) && (
                    <button
                      type="button"
                      onClick={handleAddSamplePhoto}
                      className="self-start text-xs font-label font-semibold text-primary hover:underline"
                    >
                      Or add a sample room photo
                    </button>
                  )}
              </div>
            </section>
          )}

          {step === 3 && (
            <section className="bg-surface border border-outline-variant rounded-2xl p-5 flex flex-col gap-4 shadow-[var(--shadow-card)]">
              <h1 className="font-headline text-xl font-bold text-on-surface">
                House rules &amp; move-in
              </h1>

              <label className="flex flex-col gap-1.5">
                <span className="font-label text-xs font-semibold text-on-surface">
                  Description
                </span>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full rounded-xl border border-outline-variant bg-surface px-3.5 py-2.5 text-sm text-on-surface focus:border-primary focus:outline-none"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="font-label text-xs font-semibold text-on-surface">
                  House Rules
                </span>
                <input
                  type="text"
                  value={houseRules}
                  onChange={(e) => setHouseRules(e.target.value)}
                  className="w-full rounded-xl border border-outline-variant bg-surface px-3.5 py-2.5 text-sm text-on-surface focus:border-primary focus:outline-none"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="font-label text-xs font-semibold text-on-surface">
                  Preferred Move-in Date
                </span>
                <input
                  type="date"
                  value={moveInDate}
                  onChange={(e) => setMoveInDate(e.target.value)}
                  className="w-full rounded-xl border border-outline-variant bg-surface px-3.5 py-2.5 text-sm text-on-surface focus:border-primary focus:outline-none"
                />
              </label>
            </section>
          )}
        </main>

        {/* Bottom Controls */}
        <footer className="flex items-center gap-2.5">
          {step > 1 && (
            <button
              type="button"
              onClick={() => setStep(step - 1)}
              className="min-h-[48px] px-5 py-3 rounded-xl bg-surface border border-outline-variant text-on-surface font-label text-sm font-semibold hover:bg-surface-container-low"
            >
              Back
            </button>
          )}
          <button
            type="button"
            onClick={() => (step < 3 ? setStep(step + 1) : handlePublish())}
            className="flex-1 min-h-[48px] inline-flex items-center justify-center gap-2 bg-primary text-on-primary px-5 py-3 rounded-xl font-label text-sm font-semibold hover:opacity-95 active:scale-[0.98] transition-all"
          >
            <span>
              {step === 1
                ? 'Next: Facilities & Photos'
                : step === 2
                ? 'Next: Rules & Move-in'
                : 'Publish Flat Listing'}
            </span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </footer>
      </div>
    </div>
  );
}
