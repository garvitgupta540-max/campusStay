export type ScreenId =
  | 'website'
  | 'welcome'
  | 'auth'
  | 'onboarding'
  | 'home'
  | 'explore'
  | 'details'
  | 'roommates'
  | 'share-flat'
  | 'messages'
  | 'profile'
  | 'admin';

export type UserRole = 'student' | 'flatmate' | 'owner';

export type PropertyType = 'flat' | 'pg' | 'single';

export type CampusKey = 'all' | 'symbiosis' | 'mitwpu' | 'coep';

export interface UserProfile {
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  college: string;
  course: string;
  graduationYear: string;
  gender: 'Male' | 'Female' | 'Other';
  city: string;
  hub: string;
  budget: number;
  preferredAccommodation: 'Shared Flat' | 'Private Room' | 'Student PG';
  moveInDate: string;
  foodPreference: 'Vegetarian' | 'Non-Veg' | 'Eggetarian';
  habits: string[];
  avatarUrl: string;
  verified: boolean;
}

export interface FlatmateSummary {
  name: string;
  subtitle: string;
  initials: string;
  tone: 'primary' | 'secondary' | 'success';
  avatarUrl?: string;
}

export interface PropertyListing {
  id: string;
  ownerUid?: string;
  title: string;
  shortTitle: string;
  type: PropertyType;
  rent: number;
  deposit: number;
  city: string;
  locality: string;
  address: string;
  campusTag: Exclude<CampusKey, 'all'>;
  campusName: string;
  distanceKm: number;
  distanceLabel: string;
  walkTimeLabel: string;
  badgeText: string;
  badgeTone: 'success' | 'secondary' | 'primary';
  secondaryTag: string;
  availabilityText: string;
  roomSummary: string;
  description: string;
  amenities: string[];
  houseRules: string;
  moveInDate: string;
  genderPolicy: string;
  ownerName: string;
  ownerRole: string;
  ownerInitials: string;
  flatmates: FlatmateSummary[];
  images: string[];
  featured?: boolean;
  addedToday?: boolean;
  postedByUser?: boolean;
  moderationStatus?: 'Approved' | 'Pending Review' | 'Rejected';
}

export interface RoommateProfile {
  id: string;
  name: string;
  college: string;
  course: string;
  sharedCount: string;
  bio: string;
  budgetRange: string;
  area: string;
  moveIn: string;
  food: 'veg' | 'nonveg' | 'egg';
  tags: string[];
  filterKeys: string[];
  initials: string;
  tone: 'primary' | 'secondary' | 'success';
  avatarUrl?: string;
  listingContext?: string;
}

export interface ChatMessage {
  id: string;
  sender: 'me' | 'other';
  text: string;
  time: string;
  read?: boolean;
}

export interface Conversation {
  id: string;
  participantName: string;
  participantInitials: string;
  participantTone: 'primary' | 'secondary' | 'success';
  participantAvatar?: string;
  subtitle: string;
  listingId?: string;
  listingBanner?: string;
  unread?: boolean;
  blocked?: boolean;
  reported?: boolean;
  messages: ChatMessage[];
}

export interface AccommodationRequest {
  id: string;
  listingId: string;
  listingTitle: string;
  locality: string;
  rent: number;
  requestedAt: string;
  status: 'Sent' | 'Accepted' | 'Visit Scheduled';
}

export interface StudentHub {
  id: string;
  label: string;
  city: string;
  area: string;
  stayCount: string;
  priceRange: string;
  imageUrl?: string;
  campusFilter: CampusKey;
}

export interface AdminReportItem {
  id: string;
  subject: string;
  category: 'Listing' | 'User';
  reason: string;
  submittedAt: string;
  status: 'Open' | 'Resolved' | 'Dismissed';
}
