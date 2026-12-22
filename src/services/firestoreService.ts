import {
  Timestamp,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import {
  ADMIN_EMAIL,
  OperationType,
  db,
  handleFirestoreError,
} from '../firebase';
import {
  ASSETS,
  INITIAL_LISTINGS,
  INITIAL_ROOMMATES,
  INITIAL_USER,
} from '../data/seed';
import {
  MAX_TOTAL_IMAGE_CHARS,
  sanitizeListingImageUrl,
} from '../utils/imageUpload';
import type {
  AccommodationRequest,
  AdminReportItem,
  ChatMessage,
  Conversation,
  PropertyListing,
  RoommateProfile,
  UserProfile,
} from '../types';

function clip(value: string, max: number): string {
  return value.trim().slice(0, max);
}

function safeId(prefix: string): string {
  const clean = `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  return clean.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 120);
}

function formatTimeLabel(value: unknown): string {
  if (value instanceof Timestamp) {
    return value.toDate().toLocaleTimeString('en-IN', {
      hour: 'numeric',
      minute: '2-digit',
    });
  }
  return 'Just now';
}

function formatRelativeLabel(value: unknown): string {
  if (value instanceof Timestamp) {
    return value.toDate().toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
    });
  }
  return 'Just now';
}

export function isAdminUser(fbUser: User | null): boolean {
  return Boolean(
    fbUser && fbUser.emailVerified && fbUser.email?.toLowerCase() === ADMIN_EMAIL
  );
}

// ---- Users ----
export async function loadOrCreateUserProfile(
  fbUser: User,
  defaults?: Partial<UserProfile>
): Promise<UserProfile> {
  const path = `users/${fbUser.uid}`;
  try {
    const ref = doc(db, 'users', fbUser.uid);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const data = snap.data() as Partial<UserProfile>;
      return {
        ...INITIAL_USER,
        ...data,
        name: data.name || fbUser.displayName || INITIAL_USER.name,
        email: data.email || fbUser.email || '',
        avatarUrl: data.avatarUrl || fbUser.photoURL || ASSETS.avatarAarav,
      };
    }

    const newProfile: UserProfile = {
      ...INITIAL_USER,
      ...defaults,
      name: clip(defaults?.name || fbUser.displayName || 'Student User', 80),
      email: clip(fbUser.email || '', 120),
      phone: clip(defaults?.phone || '', 30),
      avatarUrl: clip(fbUser.photoURL || ASSETS.avatarAarav, 400),
      verified: false,
    };

    await setDoc(ref, {
      uid: fbUser.uid,
      name: newProfile.name,
      email: newProfile.email,
      phone: newProfile.phone,
      role: newProfile.role,
      college: clip(newProfile.college, 120),
      course: clip(newProfile.course, 80),
      graduationYear: clip(newProfile.graduationYear, 8),
      gender: newProfile.gender,
      city: clip(newProfile.city, 40),
      hub: clip(newProfile.hub, 80),
      budget: Math.max(0, Math.min(200000, Number(newProfile.budget) || 12000)),
      preferredAccommodation: newProfile.preferredAccommodation,
      moveInDate: clip(newProfile.moveInDate, 20),
      foodPreference: newProfile.foodPreference,
      habits: newProfile.habits.slice(0, 8),
      avatarUrl: newProfile.avatarUrl,
      verified: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    return newProfile;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateUserProfileRemote(
  uid: string,
  patch: Partial<UserProfile>
): Promise<void> {
  const path = `users/${uid}`;
  const payload: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };

  if (patch.name !== undefined) payload.name = clip(patch.name, 80);
  if (patch.phone !== undefined) payload.phone = clip(patch.phone, 30);
  if (patch.role !== undefined) payload.role = patch.role;
  if (patch.college !== undefined) payload.college = clip(patch.college, 120);
  if (patch.course !== undefined) payload.course = clip(patch.course, 80);
  if (patch.graduationYear !== undefined) payload.graduationYear = clip(patch.graduationYear, 8);
  if (patch.gender !== undefined) payload.gender = patch.gender;
  if (patch.city !== undefined) payload.city = clip(patch.city, 40);
  if (patch.hub !== undefined) payload.hub = clip(patch.hub, 80);
  if (patch.budget !== undefined) {
    payload.budget = Math.max(0, Math.min(200000, Number(patch.budget) || 0));
  }
  if (patch.preferredAccommodation !== undefined) {
    payload.preferredAccommodation = patch.preferredAccommodation;
  }
  if (patch.moveInDate !== undefined) payload.moveInDate = clip(patch.moveInDate, 20);
  if (patch.foodPreference !== undefined) payload.foodPreference = patch.foodPreference;
  if (patch.habits !== undefined) payload.habits = patch.habits.slice(0, 8);
  if (patch.avatarUrl !== undefined) payload.avatarUrl = clip(patch.avatarUrl, 400);

  try {
    await updateDoc(doc(db, 'users', uid), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// ---- Listings ----
function mapListingDoc(id: string, data: Record<string, unknown>): PropertyListing {
  return {
    id,
    ownerUid: typeof data.ownerUid === 'string' ? data.ownerUid : undefined,
    title: String(data.title || ''),
    shortTitle: String(data.shortTitle || data.title || ''),
    type: (data.type as PropertyListing['type']) || 'flat',
    rent: Number(data.rent || 0),
    deposit: Number(data.deposit || 0),
    city: String(data.city || 'Pune'),
    locality: String(data.locality || ''),
    address: String(data.address || ''),
    campusTag: (data.campusTag as PropertyListing['campusTag']) || 'symbiosis',
    campusName: String(data.campusName || 'Symbiosis'),
    distanceKm: Number(data.distanceKm || 1),
    distanceLabel: String(data.distanceLabel || `${data.distanceKm || 1} km from campus`),
    walkTimeLabel: String(data.walkTimeLabel || 'Short walk to campus'),
    badgeText: String(data.badgeText || 'Verified'),
    badgeTone: (data.badgeTone as PropertyListing['badgeTone']) || 'primary',
    secondaryTag: String(data.secondaryTag || 'Zero Brokerage'),
    availabilityText: String(data.availabilityText || 'Available'),
    roomSummary: String(data.roomSummary || 'Shared Flat'),
    description: String(data.description || ''),
    amenities: Array.isArray(data.amenities) ? (data.amenities as string[]) : [],
    houseRules: String(data.houseRules || 'No smoking indoors'),
    moveInDate: String(data.moveInDate || 'Jan 2027'),
    genderPolicy: String(data.genderPolicy || 'Co-ed / Any'),
    ownerName: String(data.ownerName || 'Property Owner'),
    ownerRole: String(data.ownerRole || 'Verified Owner'),
    ownerInitials: String(data.ownerInitials || 'PO'),
    flatmates: [
      {
        name: String(data.ownerName || 'Current Flatmate'),
        subtitle: String(data.ownerRole || 'Verified student host'),
        initials: String(data.ownerInitials || 'CF'),
        tone: 'primary',
      },
    ],
    images:
      Array.isArray(data.images) && data.images.length > 0
        ? (data.images as string[])
        : [ASSETS.flatLiving],
    addedToday: Boolean(data.addedToday),
    featured: Boolean(data.featured),
    moderationStatus: (data.moderationStatus as PropertyListing['moderationStatus']) || 'Approved',
  };
}

export async function fetchListingsForUser(fbUser: User | null): Promise<PropertyListing[]> {
  try {
    if (isAdminUser(fbUser)) {
      const snap = await getDocs(query(collection(db, 'listings'), limit(100)));
      return snap.docs.map((d) => mapListingDoc(d.id, d.data() as Record<string, unknown>));
    }

    const approvedSnap = await getDocs(
      query(
        collection(db, 'listings'),
        where('moderationStatus', '==', 'Approved'),
        limit(50)
      )
    );
    const byId = new Map<string, PropertyListing>();
    approvedSnap.docs.forEach((d) => {
      byId.set(d.id, mapListingDoc(d.id, d.data() as Record<string, unknown>));
    });

    if (fbUser) {
      const mineSnap = await getDocs(
        query(collection(db, 'listings'), where('ownerUid', '==', fbUser.uid), limit(30))
      );
      mineSnap.docs.forEach((d) => {
        const mapped = mapListingDoc(d.id, d.data() as Record<string, unknown>);
        byId.set(d.id, { ...mapped, postedByUser: true });
      });
    }

    return Array.from(byId.values());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'listings');
  }
}

export async function createListingRemote(
  listing: PropertyListing,
  fbUser: User
): Promise<PropertyListing> {
  const id = safeId('listing');
  const path = `listings/${id}`;
  const moderationStatus: PropertyListing['moderationStatus'] = isAdminUser(fbUser)
    ? 'Approved'
    : 'Pending Review';

  try {
    await setDoc(doc(db, 'listings', id), {
      ownerUid: fbUser.uid,
      title: clip(listing.title, 120),
      shortTitle: clip(listing.shortTitle, 60),
      type: listing.type,
      rent: Math.max(500, Math.min(200000, Number(listing.rent) || 10000)),
      deposit: Math.max(0, Math.min(1000000, Number(listing.deposit) || 0)),
      city: clip(listing.city, 40),
      locality: clip(listing.locality, 60),
      address: clip(listing.address, 180),
      campusTag: listing.campusTag,
      campusName: clip(listing.campusName, 40),
      distanceKm: Math.max(0, Math.min(50, Number(listing.distanceKm) || 1)),
      distanceLabel: clip(listing.distanceLabel, 80),
      walkTimeLabel: clip(listing.walkTimeLabel, 180),
      badgeText: clip(listing.badgeText, 40),
      badgeTone: listing.badgeTone,
      secondaryTag: clip(listing.secondaryTag, 80),
      availabilityText: clip(listing.availabilityText, 60),
      roomSummary: clip(listing.roomSummary, 80),
      description: clip(listing.description, 1200),
      amenities: listing.amenities.slice(0, 12).map((a) => clip(a, 60)),
      houseRules: clip(listing.houseRules, 300),
      moveInDate: clip(listing.moveInDate, 40),
      genderPolicy: clip(listing.genderPolicy, 40),
      ownerName: clip(listing.ownerName, 80),
      ownerRole: clip(listing.ownerRole, 60),
      ownerInitials: clip(listing.ownerInitials, 4),
      images: (() => {
        const sanitized: string[] = [];
        let totalLen = 0;
        for (const raw of listing.images.slice(0, 6)) {
          const valid = sanitizeListingImageUrl(raw);
          if (!valid) continue;
          if (totalLen + valid.length > MAX_TOTAL_IMAGE_CHARS) break;
          sanitized.push(valid);
          totalLen += valid.length;
        }
        return sanitized.length > 0 ? sanitized : [ASSETS.flatLiving];
      })(),
      moderationStatus,
      addedToday: true,
      featured: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    return {
      ...listing,
      id,
      ownerUid: fbUser.uid,
      postedByUser: true,
      moderationStatus,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function moderateListingRemote(
  listingId: string,
  status: 'Approved' | 'Rejected'
): Promise<void> {
  const path = `listings/${listingId}`;
  try {
    await updateDoc(doc(db, 'listings', listingId), {
      moderationStatus: status,
      badgeText: status === 'Approved' ? 'ID Verified' : 'Needs Review',
      badgeTone: status === 'Approved' ? 'success' : 'secondary',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// ---- Saved Items ----
export async function fetchSavedListingIds(uid: string): Promise<string[]> {
  const path = `users/${uid}/savedListings`;
  try {
    const snap = await getDocs(query(collection(db, path), limit(50)));
    return snap.docs.map((d) => d.id);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function setSavedListingRemote(
  uid: string,
  listingId: string,
  save: boolean
): Promise<void> {
  const path = `users/${uid}/savedListings/${listingId}`;
  try {
    if (save) {
      await setDoc(doc(db, 'users', uid, 'savedListings', listingId), {
        userId: uid,
        targetId: listingId,
        createdAt: serverTimestamp(),
      });
    } else {
      await deleteDoc(doc(db, 'users', uid, 'savedListings', listingId));
    }
  } catch (error) {
    handleFirestoreError(error, save ? OperationType.CREATE : OperationType.DELETE, path);
  }
}

export async function fetchSavedRoommateIds(uid: string): Promise<string[]> {
  const path = `users/${uid}/savedRoommates`;
  try {
    const snap = await getDocs(query(collection(db, path), limit(50)));
    return snap.docs.map((d) => d.id);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function setSavedRoommateRemote(
  uid: string,
  roommateId: string,
  save: boolean
): Promise<void> {
  const path = `users/${uid}/savedRoommates/${roommateId}`;
  try {
    if (save) {
      await setDoc(doc(db, 'users', uid, 'savedRoommates', roommateId), {
        userId: uid,
        targetId: roommateId,
        createdAt: serverTimestamp(),
      });
    } else {
      await deleteDoc(doc(db, 'users', uid, 'savedRoommates', roommateId));
    }
  } catch (error) {
    handleFirestoreError(error, save ? OperationType.CREATE : OperationType.DELETE, path);
  }
}

// ---- Roommates ----
export async function fetchRoommatesRemote(): Promise<RoommateProfile[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'roommates'), where('listed', '==', true), limit(50))
    );
    return snap.docs.map((d) => {
      const data = d.data() as Record<string, unknown>;
      return {
        id: d.id,
        name: String(data.name || ''),
        college: String(data.college || ''),
        course: String(data.course || ''),
        sharedCount: String(data.sharedCount || '3/5 Shared'),
        bio: String(data.bio || ''),
        budgetRange: String(data.budgetRange || ''),
        area: String(data.area || ''),
        moveIn: String(data.moveIn || ''),
        food: (data.food as RoommateProfile['food']) || 'veg',
        tags: Array.isArray(data.tags) ? (data.tags as string[]) : [],
        filterKeys: Array.isArray(data.filterKeys) ? (data.filterKeys as string[]) : [],
        initials: String(data.initials || 'ST'),
        tone: (data.tone as RoommateProfile['tone']) || 'primary',
        avatarUrl: typeof data.avatarUrl === 'string' && data.avatarUrl ? data.avatarUrl : undefined,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'roommates');
  }
}

// ---- Accommodation Requests ----
export async function fetchRequestsRemote(
  uid: string,
  admin: boolean
): Promise<AccommodationRequest[]> {
  try {
    if (admin) {
      const snap = await getDocs(query(collection(db, 'requests'), limit(50)));
      return snap.docs.map((d) => mapRequestDoc(d.id, d.data() as Record<string, unknown>));
    }

    const [asStudent, asOwner] = await Promise.all([
      getDocs(query(collection(db, 'requests'), where('studentUid', '==', uid), limit(30))),
      getDocs(query(collection(db, 'requests'), where('ownerUid', '==', uid), limit(30))),
    ]);

    const merged = new Map<string, AccommodationRequest>();
    [...asStudent.docs, ...asOwner.docs].forEach((d) => {
      merged.set(d.id, mapRequestDoc(d.id, d.data() as Record<string, unknown>));
    });
    return Array.from(merged.values());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'requests');
  }
}

function mapRequestDoc(id: string, data: Record<string, unknown>): AccommodationRequest {
  return {
    id,
    listingId: String(data.listingId || ''),
    listingTitle: String(data.listingTitle || ''),
    locality: String(data.locality || ''),
    rent: Number(data.rent || 0),
    requestedAt: formatRelativeLabel(data.createdAt),
    status: (data.status as AccommodationRequest['status']) || 'Sent',
  };
}

export async function createRequestRemote(
  studentUid: string,
  studentName: string,
  listing: PropertyListing
): Promise<AccommodationRequest> {
  const id = safeId('req');
  const path = `requests/${id}`;
  const ownerUid = listing.ownerUid || studentUid;

  try {
    await setDoc(doc(db, 'requests', id), {
      studentUid,
      ownerUid,
      listingId: listing.id,
      listingTitle: clip(listing.title, 120),
      locality: clip(`${listing.locality}, ${listing.city}`, 80),
      rent: Math.max(500, Math.min(200000, Number(listing.rent) || 10000)),
      studentName: clip(studentName, 80),
      status: 'Sent',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    return {
      id,
      listingId: listing.id,
      listingTitle: listing.title,
      locality: `${listing.locality}, ${listing.city}`,
      rent: listing.rent,
      requestedAt: 'Just now',
      status: 'Sent',
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

// ---- Conversations & Live Messages ----
export async function fetchConversationsRemote(uid: string): Promise<Conversation[]> {
  try {
    const [aSnap, bSnap] = await Promise.all([
      getDocs(query(collection(db, 'conversations'), where('memberAUid', '==', uid), limit(30))),
      getDocs(query(collection(db, 'conversations'), where('memberBUid', '==', uid), limit(30))),
    ]);

    const merged = new Map<string, Conversation>();
    [...aSnap.docs, ...bSnap.docs].forEach((d) => {
      const data = d.data() as Record<string, unknown>;
      const isA = data.memberAUid === uid;
      merged.set(d.id, {
        id: d.id,
        participantName: String(isA ? data.memberBName : data.memberAName),
        participantInitials: String(isA ? data.memberBInitials : data.memberAInitials),
        participantTone: ((isA ? data.memberBTone : data.memberATone) as Conversation['participantTone']) || 'primary',
        subtitle: String(data.subtitle || ''),
        listingId: typeof data.listingId === 'string' && data.listingId ? data.listingId : undefined,
        listingBanner:
          typeof data.listingBanner === 'string' && data.listingBanner ? data.listingBanner : undefined,
        blocked: Boolean(data.blockedBy),
        messages: data.lastMessageText
          ? [
              {
                id: `${d.id}-preview`,
                sender: 'other',
                text: String(data.lastMessageText),
                time: formatRelativeLabel(data.updatedAt),
              },
            ]
          : [],
      });
    });

    return Array.from(merged.values());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'conversations');
  }
}

export async function createConversationRemote(params: {
  currentUid: string;
  currentName: string;
  otherUid: string;
  otherName: string;
  otherInitials: string;
  otherTone: 'primary' | 'secondary' | 'success';
  subtitle: string;
  listingId?: string;
  listingBanner?: string;
  introMessage: string;
}): Promise<string> {
  const id = safeId('conv');
  const path = `conversations/${id}`;
  const currentInitials = params.currentName
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase() || 'ME';

  try {
    await setDoc(doc(db, 'conversations', id), {
      memberAUid: params.currentUid,
      memberBUid: params.otherUid,
      memberAName: clip(params.currentName, 80),
      memberBName: clip(params.otherName, 80),
      memberAInitials: clip(currentInitials, 4),
      memberBInitials: clip(params.otherInitials, 4),
      memberATone: 'primary',
      memberBTone: params.otherTone,
      subtitle: clip(params.subtitle, 120),
      listingId: clip(params.listingId || '', 128),
      listingBanner: clip(params.listingBanner || '', 140),
      lastMessageText: clip(params.introMessage, 300),
      blockedBy: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await setDoc(doc(db, 'conversations', id, 'messages', safeId('msg')), {
      senderUid: params.currentUid,
      text: clip(params.introMessage, 1500),
      createdAt: serverTimestamp(),
    });

    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export function subscribeMessages(
  conversationId: string,
  currentUid: string,
  onMessages: (msgs: ChatMessage[]) => void
): Unsubscribe {
  const path = `conversations/${conversationId}/messages`;
  const q = query(collection(db, path), orderBy('createdAt', 'asc'), limit(100));
  return onSnapshot(
    q,
    (snapshot) => {
      const msgs: ChatMessage[] = snapshot.docs.map((d) => {
        const data = d.data() as Record<string, unknown>;
        return {
          id: d.id,
          sender: data.senderUid === currentUid ? 'me' : 'other',
          text: String(data.text || ''),
          time: formatTimeLabel(data.createdAt),
          read: true,
        };
      });
      onMessages(msgs);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function sendMessageRemote(
  conversationId: string,
  senderUid: string,
  text: string
): Promise<void> {
  const msgId = safeId('msg');
  const msgPath = `conversations/${conversationId}/messages/${msgId}`;
  const cleanText = clip(text, 1500);
  if (!cleanText) return;

  try {
    await setDoc(doc(db, 'conversations', conversationId, 'messages', msgId), {
      senderUid,
      text: cleanText,
      createdAt: serverTimestamp(),
    });
    await updateDoc(doc(db, 'conversations', conversationId), {
      lastMessageText: clip(cleanText, 300),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, msgPath);
  }
}

export async function toggleConversationBlockRemote(
  conversationId: string,
  uid: string,
  block: boolean
): Promise<void> {
  const path = `conversations/${conversationId}`;
  try {
    await updateDoc(doc(db, 'conversations', conversationId), {
      blockedBy: block ? uid : '',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// ---- Safety & Moderation Reports ----
export async function fetchReportsRemote(
  uid: string,
  admin: boolean
): Promise<AdminReportItem[]> {
  try {
    const q = admin
      ? query(collection(db, 'reports'), limit(50))
      : query(collection(db, 'reports'), where('reporterUid', '==', uid), limit(30));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data() as Record<string, unknown>;
      return {
        id: d.id,
        subject: String(data.subject || ''),
        category: (data.category as AdminReportItem['category']) || 'User',
        reason: String(data.reason || ''),
        submittedAt: formatRelativeLabel(data.createdAt),
        status: (data.status as AdminReportItem['status']) || 'Open',
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'reports');
  }
}

export async function createReportRemote(
  reporterUid: string,
  subject: string,
  category: 'Listing' | 'User',
  reason: string,
  targetId?: string
): Promise<AdminReportItem> {
  const id = safeId('rep');
  const path = `reports/${id}`;
  try {
    await setDoc(doc(db, 'reports', id), {
      reporterUid,
      subject: clip(subject, 120),
      category,
      reason: clip(reason, 500),
      targetId: clip(targetId || '', 128),
      status: 'Open',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return {
      id,
      subject,
      category,
      reason,
      submittedAt: 'Just now',
      status: 'Open',
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateReportStatusRemote(
  reportId: string,
  status: AdminReportItem['status']
): Promise<void> {
  const path = `reports/${reportId}`;
  try {
    await updateDoc(doc(db, 'reports', reportId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// ---- Explicit One-Click Admin Seed (never runs automatically on mount) ----
export async function seedStarterDataRemote(adminUser: User): Promise<void> {
  if (!isAdminUser(adminUser)) return;
  try {
    for (const item of INITIAL_LISTINGS) {
      await setDoc(doc(db, 'listings', item.id), {
        ownerUid: adminUser.uid,
        title: clip(item.title, 120),
        shortTitle: clip(item.shortTitle, 60),
        type: item.type,
        rent: item.rent,
        deposit: item.deposit,
        city: clip(item.city, 40),
        locality: clip(item.locality, 60),
        address: clip(item.address, 180),
        campusTag: item.campusTag,
        campusName: clip(item.campusName, 40),
        distanceKm: item.distanceKm,
        distanceLabel: clip(item.distanceLabel, 80),
        walkTimeLabel: clip(item.walkTimeLabel, 180),
        badgeText: clip(item.badgeText, 40),
        badgeTone: item.badgeTone,
        secondaryTag: clip(item.secondaryTag, 80),
        availabilityText: clip(item.availabilityText, 60),
        roomSummary: clip(item.roomSummary, 80),
        description: clip(item.description, 1200),
        amenities: item.amenities.slice(0, 12),
        houseRules: clip(item.houseRules, 300),
        moveInDate: clip(item.moveInDate, 40),
        genderPolicy: clip(item.genderPolicy, 40),
        ownerName: clip(item.ownerName, 80),
        ownerRole: clip(item.ownerRole, 60),
        ownerInitials: clip(item.ownerInitials, 4),
        images: item.images.slice(0, 6),
        moderationStatus: item.moderationStatus || 'Approved',
        addedToday: Boolean(item.addedToday),
        featured: Boolean(item.featured),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const rm of INITIAL_ROOMMATES) {
      await setDoc(doc(db, 'roommates', rm.id), {
        userId: rm.id,
        name: clip(rm.name, 80),
        college: clip(rm.college, 80),
        course: clip(rm.course, 80),
        sharedCount: clip(rm.sharedCount, 24),
        bio: clip(rm.bio, 500),
        budgetRange: clip(rm.budgetRange, 30),
        area: clip(rm.area, 60),
        moveIn: clip(rm.moveIn, 30),
        food: rm.food,
        tags: rm.tags.slice(0, 6),
        filterKeys: rm.filterKeys.slice(0, 6),
        initials: clip(rm.initials, 4),
        tone: rm.tone,
        avatarUrl: clip(rm.avatarUrl || '', 400),
        listed: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'listings');
  }
}
