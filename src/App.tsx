/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import {
  GoogleAuthProvider,
  getRedirectResult,
  onAuthStateChanged,
  signInWithCredential,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  type User,
} from 'firebase/auth';
import { FirebaseAuthentication } from '@capacitor-firebase/authentication';
import {
  ADMIN_REPORTS_SEED_IDS,
  INITIAL_ADMIN_REPORTS,
  INITIAL_CONVERSATIONS,
  INITIAL_LISTINGS,
  INITIAL_REQUESTS,
  INITIAL_ROOMMATES,
  INITIAL_USER,
  SAMPLE_CONVERSATION_IDS,
  SAMPLE_LISTING_IDS,
  SAMPLE_REQUEST_IDS,
  SAMPLE_ROOMMATE_IDS,
} from './data/seed';
import type {
  AccommodationRequest,
  AdminReportItem,
  CampusKey,
  Conversation,
  PropertyListing,
  PropertyType,
  RoommateProfile,
  ScreenId,
  UserProfile,
} from './types';
import { auth, googleProvider, testConnection } from './firebase';
import {
  createConversationRemote,
  createListingRemote,
  createReportRemote,
  createRequestRemote,
  fetchConversationsRemote,
  fetchListingsForUser,
  fetchReportsRemote,
  fetchRequestsRemote,
  fetchRoommatesRemote,
  fetchSavedListingIds,
  fetchSavedRoommateIds,
  isAdminUser,
  loadOrCreateUserProfile,
  moderateListingRemote,
  seedStarterDataRemote,
  sendMessageRemote,
  setSavedListingRemote,
  setSavedRoommateRemote,
  subscribeMessages,
  toggleConversationBlockRemote,
  updateReportStatusRemote,
  updateUserProfileRemote,
} from './services/firestoreService';
import { ErrorBoundary } from './components/ErrorBoundary';
import { SplashScreenView } from './components/SplashScreenView';
import {
  DesktopTopBar,
  MobileBottomNav,
  MobileUploadFlatButton,
} from './components/Navigation';
import { lookupCollegeByEmail } from './utils/collegeLookup';
import {
  chatSocket,
  type ChatConnectionState,
} from './services/chatSocketClient';
import { WelcomeScreen } from './screens/WelcomeScreen';
import { AuthScreen } from './screens/AuthScreen';
import { OnboardingScreen } from './screens/OnboardingScreen';
import { HomeScreen } from './screens/HomeScreen';
import { ExploreScreen } from './screens/ExploreScreen';
import { PropertyDetailsScreen } from './screens/PropertyDetailsScreen';
import { RoommatesScreen } from './screens/RoommatesScreen';
import { ShareFlatScreen } from './screens/ShareFlatScreen';
import { MessagesScreen } from './screens/MessagesScreen';
import { ProfileScreen } from './screens/ProfileScreen';
import { AdminScreen } from './screens/AdminScreen';
import { WebsiteScreen } from './screens/WebsiteScreen';

const STORAGE_KEY = 'campusstay_state_v1';

interface PersistedState {
  user: UserProfile;
  listings: PropertyListing[];
  roommates: RoommateProfile[];
  savedIds: string[];
  savedRoommateIds: string[];
  requests: AccommodationRequest[];
  conversations: Conversation[];
  adminReports: AdminReportItem[];
}

function dropSampleIfReal<T extends { id: string }>(
  items: T[],
  sampleIds: Set<string>
): T[] {
  const real = items.filter((item) => !sampleIds.has(item.id));
  return real.length > 0 ? real : items;
}

function loadState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      throw new Error('empty');
    }
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    const listings =
      Array.isArray(parsed.listings) && parsed.listings.length > 0
        ? dropSampleIfReal(parsed.listings, SAMPLE_LISTING_IDS)
        : INITIAL_LISTINGS;
    const hasRealListings = listings.some((l) => !SAMPLE_LISTING_IDS.has(l.id));
    const roommates =
      Array.isArray(parsed.roommates) && parsed.roommates.length > 0
        ? dropSampleIfReal(parsed.roommates, SAMPLE_ROOMMATE_IDS)
        : INITIAL_ROOMMATES;
    const requests = Array.isArray(parsed.requests)
      ? dropSampleIfReal(parsed.requests, SAMPLE_REQUEST_IDS)
      : INITIAL_REQUESTS;
    const conversations =
      Array.isArray(parsed.conversations) && parsed.conversations.length > 0
        ? dropSampleIfReal(parsed.conversations, SAMPLE_CONVERSATION_IDS)
        : INITIAL_CONVERSATIONS;
    const adminReports = Array.isArray(parsed.adminReports)
      ? dropSampleIfReal(parsed.adminReports, ADMIN_REPORTS_SEED_IDS)
      : INITIAL_ADMIN_REPORTS;
    const savedIds = Array.isArray(parsed.savedIds)
      ? hasRealListings
        ? parsed.savedIds.filter((id) => !SAMPLE_LISTING_IDS.has(id))
        : parsed.savedIds
      : hasRealListings
      ? []
      : ['prop-viman-2bhk', 'prop-kothrud-pg'];
    return {
      user: parsed.user ? { ...INITIAL_USER, ...parsed.user } : INITIAL_USER,
      listings,
      roommates,
      savedIds,
      savedRoommateIds: Array.isArray(parsed.savedRoommateIds)
        ? parsed.savedRoommateIds
        : [],
      requests,
      conversations,
      adminReports,
    };
  } catch {
    return {
      user: INITIAL_USER,
      listings: INITIAL_LISTINGS,
      roommates: INITIAL_ROOMMATES,
      savedIds: ['prop-viman-2bhk', 'prop-kothrud-pg'],
      savedRoommateIds: [],
      requests: INITIAL_REQUESTS,
      conversations: INITIAL_CONVERSATIONS,
      adminReports: INITIAL_ADMIN_REPORTS,
    };
  }
}

const CHROME_LESS_SCREENS: ScreenId[] = ['website', 'welcome', 'auth', 'onboarding', 'share-flat'];

function isMobileAppExperience(): boolean {
  if (Capacitor.isNativePlatform()) return true;
  if (typeof window === 'undefined') return false;
  const isStandalone =
    window.matchMedia?.('(display-mode: standalone)').matches ||
    (window.navigator as unknown as { standalone?: boolean }).standalone === true;
  return isStandalone || window.innerWidth < 1024;
}

export default function App() {
  const [bootOnMobile] = useState<boolean>(() => isMobileAppExperience());
  const [showSplash, setShowSplash] = useState<boolean>(() => bootOnMobile);
  const [splashFading, setSplashFading] = useState(false);
  const [state, setState] = useState<PersistedState>(() => loadState());
  const [fbUser, setFbUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [remoteListingIds, setRemoteListingIds] = useState<Set<string>>(() => new Set());
  const [remoteConversationIds, setRemoteConversationIds] = useState<Set<string>>(() => new Set());
  const [remoteReportIds, setRemoteReportIds] = useState<Set<string>>(() => new Set());
  const [chatConnectionState, setChatConnectionState] = useState<ChatConnectionState>('connecting');
  const [roomOnlineUids, setRoomOnlineUids] = useState<Record<string, string[]>>({});
  const [roomTypingUids, setRoomTypingUids] = useState<Record<string, string | null>>({});
  const [syncNotice, setSyncNotice] = useState<string | null>(null);
  const [screen, setScreen] = useState<ScreenId>(() =>
    bootOnMobile ? 'welcome' : 'website'
  );
  const [authInitialTab, setAuthInitialTab] = useState<'login' | 'register'>('login');
  const [selectedListingId, setSelectedListingId] = useState<string>(
    () => state.listings[0]?.id ?? 'prop-viman-2bhk'
  );
  const [activeConversationId, setActiveConversationId] = useState<string>(
    () => state.conversations[0]?.id ?? 'conv-rohan'
  );
  const activeConversationRef = useRef(activeConversationId);
  activeConversationRef.current = activeConversationId;
  const [explorePreset, setExplorePreset] = useState<{
    campus?: CampusKey;
    type?: 'all' | PropertyType;
    query?: string;
    nonce: number;
  }>({ nonce: 0 });

  const adminMode = isAdminUser(fbUser);

  const flashNotice = useCallback((msg: string) => {
    setSyncNotice(msg);
    window.setTimeout(() => {
      setSyncNotice((cur) => (cur === msg ? null : cur));
    }, 3500);
  }, []);

  const syncRemoteData = useCallback(async (currentUser: User | null) => {
    try {
      const remoteListings = await fetchListingsForUser(currentUser);
      setRemoteListingIds(new Set(remoteListings.map((l) => l.id)));

      if (!currentUser) {
        if (remoteListings.length > 0) {
          setState((prev) => ({ ...prev, listings: remoteListings }));
        }
        return;
      }

      const isCurrentAdmin = isAdminUser(currentUser);
      const [
        profile,
        savedListingIds,
        savedRoommateIds,
        remoteRoommates,
        remoteRequests,
        remoteConversations,
        remoteReports,
      ] = await Promise.all([
        loadOrCreateUserProfile(currentUser),
        fetchSavedListingIds(currentUser.uid),
        fetchSavedRoommateIds(currentUser.uid),
        fetchRoommatesRemote(),
        fetchRequestsRemote(currentUser.uid, isCurrentAdmin),
        fetchConversationsRemote(currentUser.uid),
        fetchReportsRemote(currentUser.uid, isCurrentAdmin),
      ]);

      setRemoteConversationIds(new Set(remoteConversations.map((c) => c.id)));
      setRemoteReportIds(new Set(remoteReports.map((r) => r.id)));

      setState((prev) => ({
        ...prev,
        user: profile,
        listings: remoteListings.length > 0 ? remoteListings : prev.listings,
        roommates: remoteRoommates.length > 0 ? remoteRoommates : prev.roommates,
        savedIds: savedListingIds,
        savedRoommateIds,
        requests: remoteRequests.length > 0 ? remoteRequests : prev.requests,
        conversations:
          remoteConversations.length > 0 ? remoteConversations : prev.conversations,
        adminReports: remoteReports.length > 0 ? remoteReports : prev.adminReports,
      }));
    } catch (err) {
      console.error('Background sync error:', err);
    }
  }, []);

  useEffect(() => {
    void testConnection();
  }, []);

  useEffect(() => {
    if (!bootOnMobile) return;
    const fadeTimer = window.setTimeout(() => {
      setSplashFading(true);
    }, 1350);
    const hideTimer = window.setTimeout(() => {
      setShowSplash(false);
    }, 1680);
    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(hideTimer);
    };
  }, [bootOnMobile]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setFbUser(nextUser);
      setAuthReady(true);
      void syncRemoteData(nextUser);
    });
    return unsubscribe;
  }, [syncRemoteData]);

  useEffect(() => {
    const unsubscribeState = chatSocket.onStateChange(setChatConnectionState);
    chatSocket.setRoomCallbacks({
      onHistory: ({ roomId, messages, blockedBy, onlineUids }) => {
        setRoomOnlineUids((prev) => ({ ...prev, [roomId]: onlineUids }));
        setState((prev) => ({
          ...prev,
          conversations: prev.conversations.map((conv) => {
            if (conv.id !== roomId) return conv;
            // Merge server history idempotently so initial preview lines stay intact if room is brand new
            const merged = [...(messages.length > 0 ? messages : conv.messages)];
            if (messages.length > 0) {
              const seen = new Set(messages.map((m) => m.id));
              for (const localMsg of conv.messages) {
                if (!seen.has(localMsg.id) && localMsg.id.startsWith('srv-')) {
                  merged.push(localMsg);
                }
              }
            }
            return {
              ...conv,
              blocked: Boolean(blockedBy),
              messages: merged,
            };
          }),
        }));
      },
      onMessage: (roomId, msg) => {
        setState((prev) => ({
          ...prev,
          conversations: prev.conversations.map((conv) => {
            if (conv.id !== roomId) return conv;
            if (conv.messages.some((existing) => existing.id === msg.id)) {
              return conv;
            }
            return {
              ...conv,
              unread: activeConversationRef.current !== roomId && msg.sender === 'other',
              messages: [...conv.messages, msg],
            };
          }),
        }));
      },
      onPresence: (roomId, onlineUids) => {
        setRoomOnlineUids((prev) => ({ ...prev, [roomId]: onlineUids }));
      },
      onTyping: (roomId, uid, isTyping) => {
        setRoomTypingUids((prev) => ({
          ...prev,
          [roomId]: isTyping ? uid : null,
        }));
      },
      onBlockState: (roomId, blockedBy) => {
        setState((prev) => ({
          ...prev,
          conversations: prev.conversations.map((conv) =>
            conv.id === roomId ? { ...conv, blocked: Boolean(blockedBy) } : conv
          ),
        }));
      },
      onError: (_roomId, message) => {
        flashNotice(message);
      },
    });

    chatSocket.connect(state.user.name, async () =>
      auth.currentUser ? auth.currentUser.getIdToken() : null
    );

    return () => {
      unsubscribeState();
      chatSocket.dispose();
    };
    // Intentionally initialize socket lifecycle once
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!authReady) return;
    chatSocket.refreshAuth(state.user.name, async () =>
      fbUser ? fbUser.getIdToken() : null
    );
  }, [authReady, fbUser, state.user.name]);

  useEffect(() => {
    if (!activeConversationId || screen !== 'messages') return;
    chatSocket.joinRoom(activeConversationId);
  }, [screen, activeConversationId]);

  useEffect(() => {
    if (
      !authReady ||
      !fbUser ||
      screen !== 'messages' ||
      !activeConversationId ||
      !remoteConversationIds.has(activeConversationId)
    ) {
      return;
    }

    const unsubscribe = subscribeMessages(
      activeConversationId,
      fbUser.uid,
      (msgs) => {
        setState((prev) => ({
          ...prev,
          conversations: prev.conversations.map((conv) => {
            if (conv.id !== activeConversationId) return conv;
            const byId = new Map(conv.messages.map((m) => [m.id, m]));
            for (const m of msgs) {
              if (!byId.has(m.id)) byId.set(m.id, m);
            }
            return { ...conv, messages: Array.from(byId.values()) };
          }),
        }));
      }
    );

    return unsubscribe;
  }, [authReady, fbUser, screen, activeConversationId, remoteConversationIds]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota failures silently
    }
  }, [state]);

  const navigate = (next: ScreenId) => {
    setScreen(next);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const completeGoogleSignIn = useCallback(
    async (signedInUser: User) => {
      const detected = signedInUser.email
        ? await lookupCollegeByEmail(signedInUser.email)
        : null;

      const profile = await loadOrCreateUserProfile(signedInUser, {
        role: state.user.role,
        ...(detected
          ? {
              college: detected.name,
              ...(detected.city ? { city: detected.city } : {}),
              ...(detected.hub ? { hub: detected.hub } : {}),
            }
          : {}),
      });

      const finalProfile =
        detected && profile.college !== detected.name
          ? {
              ...profile,
              college: detected.name,
              ...(detected.city ? { city: detected.city } : {}),
              ...(detected.hub ? { hub: detected.hub } : {}),
            }
          : profile;

      if (detected && profile.college !== detected.name) {
        try {
          await updateUserProfileRemote(signedInUser.uid, {
            college: detected.name,
            ...(detected.city ? { city: detected.city } : {}),
            ...(detected.hub ? { hub: detected.hub } : {}),
          });
        } catch (err) {
          console.error('Failed to sync detected college:', err);
        }
      }

      setState((prev) => ({ ...prev, user: finalProfile }));
      await syncRemoteData(signedInUser);
      setScreen((prev) =>
        prev === 'auth' || prev === 'welcome' ? 'home' : prev
      );
      flashNotice(
        detected
          ? `Signed in · Detected ${detected.name}`
          : `Signed in as ${finalProfile.name}`
      );
    },
    [state.user.role, syncRemoteData, flashNotice]
  );

  useEffect(() => {
    void getRedirectResult(auth)
      .then((result) => {
        if (result?.user) {
          void completeGoogleSignIn(result.user);
        }
      })
      .catch((err) => {
        console.error('Google redirect sign-in error:', err);
      });
  }, [completeGoogleSignIn]);

  const handleGoogleSignIn = async () => {
    if (Capacitor.isNativePlatform()) {
      try {
        const result = await FirebaseAuthentication.signInWithGoogle();
        const idToken = result.credential?.idToken;
        if (!idToken) {
          throw new Error('Google sign-in did not return an ID token. Check Firebase SHA-1 and google-services.json.');
        }
        const credential = GoogleAuthProvider.credential(idToken);
        const userCredential = await signInWithCredential(auth, credential);
        await completeGoogleSignIn(userCredential.user);
        return;
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        if (message.toLowerCase().includes('cancel')) {
          throw new Error('Google sign-in was cancelled.');
        }
        throw err;
      }
    }
    try {
      const credential = await signInWithPopup(auth, googleProvider);
      await completeGoogleSignIn(credential.user);
    } catch (err) {
      const code = (err as { code?: string })?.code ?? '';
      if (code === 'auth/popup-blocked') {
        await signInWithRedirect(auth, googleProvider);
        return;
      }
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        throw new Error('Google sign-in popup was closed before completing.');
      }
      if (code === 'auth/unauthorized-domain') {
        const host = typeof window !== 'undefined' ? window.location.hostname : 'this domain';
        throw new Error(
          `Domain "${host}" is not authorized yet. Add it in Firebase Console → Authentication → Settings → Authorized domains.`
        );
      }
      if (code === 'auth/operation-not-allowed') {
        throw new Error(
          'Google Sign-In is disabled. Enable Google in Firebase Console → Authentication → Sign-in method.'
        );
      }
      throw err;
    }
  };

  const handleLogout = async () => {
    if (Capacitor.isNativePlatform()) {
      await FirebaseAuthentication.signOut().catch(() => {});
    }
    if (fbUser) {
      await signOut(auth);
      setRemoteConversationIds(new Set());
      setRemoteReportIds(new Set());
    }
    navigate('welcome');
  };

  const updateUser = (patch: Partial<UserProfile>) => {
    setState((prev) => ({
      ...prev,
      user: { ...prev.user, ...patch },
    }));
    if (fbUser) {
      void updateUserProfileRemote(fbUser.uid, patch).catch((err) => {
        console.error('Failed to update profile:', err);
        flashNotice('Could not save profile changes to cloud.');
      });
    }
  };

  const toggleSaveListing = (id: string) => {
    const willSave = !state.savedIds.includes(id);
    setState((prev) => ({
      ...prev,
      savedIds: willSave
        ? [...prev.savedIds, id]
        : prev.savedIds.filter((item) => item !== id),
    }));
    if (fbUser && remoteListingIds.has(id)) {
      void setSavedListingRemote(fbUser.uid, id, willSave).catch((err) => {
        console.error('Failed to sync saved listing:', err);
      });
    }
  };

  const toggleSaveRoommate = (id: string) => {
    const willSave = !state.savedRoommateIds.includes(id);
    setState((prev) => ({
      ...prev,
      savedRoommateIds: willSave
        ? [...prev.savedRoommateIds, id]
        : prev.savedRoommateIds.filter((item) => item !== id),
    }));
    if (fbUser) {
      void setSavedRoommateRemote(fbUser.uid, id, willSave).catch((err) => {
        console.error('Failed to sync saved roommate:', err);
      });
    }
  };

  const openListing = (id: string) => {
    setSelectedListingId(id);
    navigate('details');
  };

  const openExplore = (preset?: {
    campus?: CampusKey;
    type?: 'all' | PropertyType;
    query?: string;
  }) => {
    setExplorePreset({
      campus: preset?.campus ?? 'all',
      type: preset?.type ?? 'all',
      query: preset?.query ?? '',
      nonce: Date.now(),
    });
    navigate('explore');
  };

  const handleSendRequest = (listing: PropertyListing) => {
    if (state.requests.some((r) => r.listingId === listing.id)) return;
    const localReq: AccommodationRequest = {
      id: `req-${Date.now()}`,
      listingId: listing.id,
      listingTitle: listing.title,
      locality: `${listing.locality}, ${listing.city}`,
      rent: listing.rent,
      requestedAt: 'Just now',
      status: 'Sent',
    };
    setState((prev) => ({
      ...prev,
      requests: [
        localReq,
        ...prev.requests.filter((r) => !SAMPLE_REQUEST_IDS.has(r.id)),
      ],
    }));

    if (fbUser && remoteListingIds.has(listing.id) && listing.ownerUid) {
      void createRequestRemote(fbUser.uid, state.user.name, listing)
        .then((savedReq) => {
          setState((prev) => ({
            ...prev,
            requests: prev.requests.map((r) => (r.id === localReq.id ? savedReq : r)),
          }));
          flashNotice('Request sent to property owner.');
        })
        .catch((err) => {
          console.error('Failed to persist request:', err);
        });
    }
  };

  const startConversationForListing = (listing: PropertyListing) => {
    const existing = state.conversations.find(
      (c) => c.participantName === listing.ownerName || c.listingId === listing.id
    );
    if (existing) {
      setActiveConversationId(existing.id);
      navigate('messages');
      return;
    }

    const intro = `Hi ${listing.ownerName.split(' ')[0]}, I'm interested in ${listing.shortTitle}. Could we schedule a visit?`;
    const localId = `conv-${Date.now()}`;
    const newConv: Conversation = {
      id: localId,
      participantName: listing.ownerName,
      participantInitials: listing.ownerInitials,
      participantTone: 'success',
      subtitle: `${listing.ownerRole} · ${listing.locality}`,
      listingId: listing.id,
      listingBanner: `${listing.shortTitle} · ₹${listing.rent.toLocaleString('en-IN')}/mo`,
      messages: [
        {
          id: `msg-init-${Date.now()}`,
          sender: 'other',
          text: `Hi ${state.user.name.split(' ')[0]}! Thanks for checking out ${listing.shortTitle}. Feel free to ask about move-in dates or schedule a visit.`,
          time: 'Just now',
        },
      ],
    };
    setState((prev) => ({
      ...prev,
      conversations: [
        newConv,
        ...prev.conversations.filter((c) => !SAMPLE_CONVERSATION_IDS.has(c.id)),
      ],
    }));
    setActiveConversationId(localId);
    navigate('messages');

    if (fbUser && listing.ownerUid) {
      void createConversationRemote({
        currentUid: fbUser.uid,
        currentName: state.user.name,
        otherUid: listing.ownerUid,
        otherName: listing.ownerName,
        otherInitials: listing.ownerInitials,
        otherTone: 'success',
        subtitle: `${listing.ownerRole} · ${listing.locality}`,
        listingId: listing.id,
        listingBanner: `${listing.shortTitle} · ₹${listing.rent.toLocaleString('en-IN')}/mo`,
        introMessage: intro,
      })
        .then((remoteId) => {
          setRemoteConversationIds((prev) => new Set(prev).add(remoteId));
          setState((prev) => ({
            ...prev,
            conversations: prev.conversations.map((c) =>
              c.id === localId ? { ...c, id: remoteId } : c
            ),
          }));
          setActiveConversationId(remoteId);
        })
        .catch((err) => console.error('Failed to create conversation:', err));
    }
  };

  const handleConnectRoommate = (rm: RoommateProfile) => {
    const existing = state.conversations.find((c) => c.participantName === rm.name);
    if (existing) {
      setActiveConversationId(existing.id);
      navigate('messages');
      return;
    }

    const intro = `Hey ${rm.name.split(' ')[0]}! Looks like we share ${rm.sharedCount} lifestyle habits. Are you free to chat about flats in ${rm.area}?`;
    const localId = `conv-rm-${rm.id}`;
    const newConv: Conversation = {
      id: localId,
      participantName: rm.name,
      participantInitials: rm.initials,
      participantTone: rm.tone,
      participantAvatar: rm.avatarUrl,
      subtitle: `${rm.college} · ${rm.course}`,
      messages: [
        {
          id: `msg-rm-${Date.now()}`,
          sender: 'other',
          text: `Hey ${state.user.name.split(' ')[0]}! Looks like we share ${rm.sharedCount} lifestyle habits. Are you free to chat about flats in ${rm.area}?`,
          time: 'Just now',
        },
      ],
    };
    setState((prev) => ({
      ...prev,
      conversations: [
        newConv,
        ...prev.conversations.filter((c) => !SAMPLE_CONVERSATION_IDS.has(c.id)),
      ],
    }));
    setActiveConversationId(localId);
    navigate('messages');

    if (fbUser) {
      void createConversationRemote({
        currentUid: fbUser.uid,
        currentName: state.user.name,
        otherUid: rm.id,
        otherName: rm.name,
        otherInitials: rm.initials,
        otherTone: rm.tone,
        subtitle: `${rm.college} · ${rm.course}`,
        introMessage: intro,
      })
        .then((remoteId) => {
          setRemoteConversationIds((prev) => new Set(prev).add(remoteId));
          setState((prev) => ({
            ...prev,
            conversations: prev.conversations.map((c) =>
              c.id === localId ? { ...c, id: remoteId } : c
            ),
          }));
          setActiveConversationId(remoteId);
        })
        .catch((err) => console.error('Failed to start roommate chat:', err));
    }
  };

  const handleSendMessage = (conversationId: string, text: string) => {
    const clientMsgId = `msg-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const nowLabel = new Date().toLocaleTimeString('en-IN', {
      hour: 'numeric',
      minute: '2-digit',
    });
    setState((prev) => ({
      ...prev,
      conversations: prev.conversations.map((conv) =>
        conv.id === conversationId
          ? {
              ...conv,
              unread: false,
              messages: [
                ...conv.messages,
                {
                  id: clientMsgId,
                  sender: 'me',
                  text,
                  time: nowLabel,
                  read: true,
                },
              ],
            }
          : conv
      ),
    }));

    // Instant delivery over private WebSocket chat server
    chatSocket.sendMessage(conversationId, text, clientMsgId);

    // Optional cross-device cloud backup when signed into a Firestore conversation
    if (fbUser && remoteConversationIds.has(conversationId)) {
      void sendMessageRemote(conversationId, fbUser.uid, text).catch((err) => {
        console.error('Failed to back up message:', err);
      });
    }
  };

  const handleTyping = (conversationId: string, isTyping: boolean) => {
    chatSocket.sendTyping(conversationId, isTyping);
  };

  const handleToggleBlock = (conversationId: string) => {
    const target = state.conversations.find((c) => c.id === conversationId);
    const nextBlocked = !target?.blocked;
    setState((prev) => ({
      ...prev,
      conversations: prev.conversations.map((conv) =>
        conv.id === conversationId ? { ...conv, blocked: nextBlocked } : conv
      ),
    }));
    chatSocket.setBlocked(conversationId, nextBlocked);
    if (fbUser && remoteConversationIds.has(conversationId)) {
      void toggleConversationBlockRemote(conversationId, fbUser.uid, nextBlocked).catch(
        (err) => console.error('Failed to update block status:', err)
      );
    }
  };

  const handleReportUser = (conversationId: string) => {
    const conv = state.conversations.find((c) => c.id === conversationId);
    if (!conv) return;
    const localReport: AdminReportItem = {
      id: `rep-${Date.now()}`,
      subject: conv.participantName,
      category: 'User',
      reason: 'Reported from Messages safety menu',
      submittedAt: 'Just now',
      status: 'Open',
    };
    setState((prev) => ({
      ...prev,
      adminReports: [
        localReport,
        ...prev.adminReports.filter((r) => !ADMIN_REPORTS_SEED_IDS.has(r.id)),
      ],
    }));

    if (fbUser) {
      void createReportRemote(
        fbUser.uid,
        conv.participantName,
        'User',
        'Reported from Messages safety menu',
        conversationId
      )
        .then((saved) => {
          setRemoteReportIds((prev) => new Set(prev).add(saved.id));
          setState((prev) => ({
            ...prev,
            adminReports: prev.adminReports.map((r) =>
              r.id === localReport.id ? saved : r
            ),
          }));
          flashNotice('Report submitted to CampusStay moderation.');
        })
        .catch((err) => console.error('Failed to submit report:', err));
    }
  };

  const handlePublishListing = (listing: PropertyListing) => {
    setState((prev) => {
      const realOnly = prev.listings.filter((l) => !SAMPLE_LISTING_IDS.has(l.id));
      return {
        ...prev,
        listings: [listing, ...realOnly],
        savedIds: prev.savedIds.filter((id) => !SAMPLE_LISTING_IDS.has(id)),
      };
    });

    if (fbUser) {
      void createListingRemote(listing, fbUser)
        .then((saved) => {
          setRemoteListingIds((prev) => new Set(prev).add(saved.id));
          setState((prev) => ({
            ...prev,
            listings: prev.listings.map((l) => (l.id === listing.id ? saved : l)),
          }));
          setSelectedListingId(saved.id);
          flashNotice(
            saved.moderationStatus === 'Approved'
              ? 'Listing published live.'
              : 'Listing submitted for admin verification.'
          );
        })
        .catch((err) => {
          console.error('Failed to publish listing:', err);
          flashNotice('Saved locally. Sign in with Google to publish live.');
        });
    }
  };

  const handleModerateListing = (id: string, status: 'Approved' | 'Rejected') => {
    setState((prev) => ({
      ...prev,
      listings: prev.listings.map((l) =>
        l.id === id ? { ...l, moderationStatus: status } : l
      ),
    }));
    if (fbUser && adminMode && remoteListingIds.has(id)) {
      void moderateListingRemote(id, status).catch((err) => {
        console.error('Failed to moderate listing:', err);
      });
    }
  };

  const handleUpdateReport = (id: string, status: AdminReportItem['status']) => {
    setState((prev) => ({
      ...prev,
      adminReports: prev.adminReports.map((r) =>
        r.id === id ? { ...r, status } : r
      ),
    }));
    if (fbUser && adminMode && remoteReportIds.has(id)) {
      void updateReportStatusRemote(id, status).catch((err) => {
        console.error('Failed to update report:', err);
      });
    }
  };

  const handleSeedStarterData = async () => {
    if (!fbUser || !adminMode) return;
    await seedStarterDataRemote(fbUser);
    await syncRemoteData(fbUser);
    flashNotice('Starter listings and roommate profiles seeded to Firestore.');
  };

  const activeListing =
    state.listings.find((l) => l.id === selectedListingId) ?? state.listings[0];
  const hasUnreadMessages = state.conversations.some((c) => c.unread);
  const showShell = !CHROME_LESS_SCREENS.includes(screen);

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-background text-on-background">
        {showSplash && <SplashScreenView fading={splashFading} />}

        {syncNotice && (
          <div
            role="status"
            className="fixed bottom-20 lg:bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl bg-on-surface text-surface font-label text-xs font-semibold shadow-lg whitespace-nowrap"
          >
            {syncNotice}
          </div>
        )}

        {showShell && (
          <DesktopTopBar
            currentScreen={screen}
            onNavigate={navigate}
            hasUnreadMessages={hasUnreadMessages}
          />
        )}

        <div key={screen} className="screen-enter">
        {screen === 'website' && (
          <WebsiteScreen
            listings={state.listings}
            onLaunchApp={() => navigate('home')}
            onOpenAuth={() => navigate('welcome')}
            onOpenExplore={openExplore}
            onOpenRoommates={() => navigate('roommates')}
            onOpenShareFlat={() => navigate('share-flat')}
            onOpenListing={openListing}
            onOpenAdmin={() => navigate('admin')}
          />
        )}

        {screen === 'welcome' && (
          <WelcomeScreen
            selectedRole={state.user.role}
            onSelectRole={(role) => updateUser({ role })}
            onContinue={() => {
              setAuthInitialTab('register');
              navigate('auth');
            }}
            onLogin={() => {
              setAuthInitialTab('login');
              navigate('auth');
            }}
          />
        )}

        {screen === 'auth' && (
          <AuthScreen
            initialTab={authInitialTab}
            role={state.user.role}
            user={state.user}
            onUpdateUser={updateUser}
            onGoogleSignIn={handleGoogleSignIn}
            onBack={() => navigate('welcome')}
            onAuthenticated={() => navigate('home')}
            onProceedToOnboarding={() => navigate('onboarding')}
          />
        )}

      {screen === 'onboarding' && (
        <OnboardingScreen
          user={state.user}
          onSaveUser={updateUser}
          onFinish={() => navigate('home')}
          onCancel={() => navigate('home')}
        />
      )}

      {screen === 'home' && (
        <HomeScreen
          user={state.user}
          listings={state.listings}
          savedIds={state.savedIds}
          onToggleSave={toggleSaveListing}
          onSelectHub={(hub) => updateUser({ hub })}
          onOpenListing={openListing}
          onOpenExplore={openExplore}
          onOpenRoommates={() => navigate('roommates')}
          onOpenShareFlat={() => navigate('share-flat')}
          onOpenProfile={() => navigate('profile')}
        />
      )}

      {screen === 'explore' && (
        <ExploreScreen
          key={explorePreset.nonce}
          listings={state.listings}
          savedIds={state.savedIds}
          onToggleSave={toggleSaveListing}
          onOpenListing={openListing}
          initialCampus={explorePreset.campus}
          initialType={explorePreset.type}
          initialQuery={explorePreset.query}
        />
      )}

      {screen === 'details' && activeListing && (
        <PropertyDetailsScreen
          listing={activeListing}
          isSaved={state.savedIds.includes(activeListing.id)}
          hasRequested={state.requests.some((r) => r.listingId === activeListing.id)}
          onBack={() => navigate('explore')}
          onToggleSave={() => toggleSaveListing(activeListing.id)}
          onSendRequest={() => handleSendRequest(activeListing)}
          onStartChat={() => startConversationForListing(activeListing)}
        />
      )}

      {screen === 'roommates' && (
        <RoommatesScreen
          roommates={state.roommates}
          savedRoommateIds={state.savedRoommateIds}
          onToggleSaveRoommate={toggleSaveRoommate}
          onConnectRoommate={handleConnectRoommate}
          onEditPreferences={() => navigate('onboarding')}
        />
      )}

      {screen === 'share-flat' && (
        <ShareFlatScreen
          user={state.user}
          onPublish={handlePublishListing}
          onClose={() => navigate('home')}
          onOpenListing={openListing}
        />
      )}

      {screen === 'messages' && (
        <MessagesScreen
          conversations={state.conversations}
          activeConversationId={activeConversationId}
          peerOnline={
            (roomOnlineUids[activeConversationId] ?? []).filter(
              (uid) => uid !== chatSocket.getUid()
            ).length > 0
          }
          peerTyping={Boolean(
            roomTypingUids[activeConversationId] &&
              roomTypingUids[activeConversationId] !== chatSocket.getUid()
          )}
          connectionState={chatConnectionState}
          onSelectConversation={(id) => {
            setActiveConversationId(id);
            setState((prev) => ({
              ...prev,
              conversations: prev.conversations.map((c) =>
                c.id === id ? { ...c, unread: false } : c
              ),
            }));
          }}
          onSendMessage={handleSendMessage}
          onTyping={handleTyping}
          onToggleBlock={handleToggleBlock}
          onReportUser={handleReportUser}
          onOpenListing={openListing}
        />
      )}

      {screen === 'profile' && (
        <ProfileScreen
          user={state.user}
          isSignedIn={Boolean(fbUser)}
          isAdmin={adminMode}
          savedListings={state.listings.filter((l) => state.savedIds.includes(l.id))}
          requests={state.requests}
          postedListings={state.listings.filter(
            (l) => l.postedByUser || (fbUser && l.ownerUid === fbUser.uid)
          )}
          onEditProfile={() => navigate('onboarding')}
          onOpenListing={openListing}
          onOpenShareFlat={() => navigate('share-flat')}
          onOpenAdmin={() => navigate('admin')}
          onOpenWebsite={() => navigate('website')}
          onOpenLogin={() => {
            setAuthInitialTab('login');
            navigate('auth');
          }}
          onGoogleSignIn={handleGoogleSignIn}
          onLogout={() => void handleLogout()}
        />
      )}

      {screen === 'admin' && (
        <AdminScreen
          listings={state.listings}
          reports={state.adminReports}
          isAdmin={adminMode}
          onSeedData={handleSeedStarterData}
          onModerateListing={handleModerateListing}
          onUpdateReport={handleUpdateReport}
          onOpenWebsite={() => navigate('website')}
          onBack={() => navigate('profile')}
        />
      )}
        </div>

      {showShell && (screen === 'home' || screen === 'explore') && (
        <MobileUploadFlatButton onClick={() => navigate('share-flat')} />
      )}

      {showShell && screen !== 'details' && (
        <MobileBottomNav
          currentScreen={screen}
          onNavigate={navigate}
          hasUnreadMessages={hasUnreadMessages}
        />
      )}
      </div>
    </ErrorBoundary>
  );
}
