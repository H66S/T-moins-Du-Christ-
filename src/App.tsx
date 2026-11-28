import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import {
  ArrowRight,
  Bookmark,
  BookOpen,
  Flag,
  Heart,
  Lock,
  LogOut,
  Menu,
  Moon,
  PenLine,
  Search,
  Share2,
  Sun,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { AdminModerationPanel } from './components/AdminModerationPanel';
import { AudioMiniBar } from './components/AudioMiniBar';
import { AuthModal, type AuthModalMode } from './components/AuthModal';
import { DailyVerseSection } from './components/DailyVerseSection';
import { NotificationsPanel } from './components/NotificationsPanel';
import { PrayerComposerModal } from './components/PrayerComposerModal';
import { PrayerRequestsSection } from './components/PrayerRequestsSection';
import { OfflineIndicator, PWAInstallButton } from './components/PWAControls';
import { ReportModal } from './components/ReportModal';
import { ResilientImage } from './components/ResilientImage';
import {
  ShareQuoteCardModal,
  type ShareCardData,
} from './components/ShareQuoteCardModal';
import {
  TestimonyComposerModal,
  type TestimonyComposerPrefill,
} from './components/TestimonyComposerModal';
import { formatFrenchDate, TestimonyModal } from './components/TestimonyModal';
import {
  DAILY_VERSES,
  getDailyVerse,
  getDateForOffset,
  type DailyVerse,
} from './data/dailyVerses';
import { useFocusTrap } from './hooks/useFocusTrap';
import { useSpeechSynthesis } from './hooks/useSpeechSynthesis';
import { auth } from './firebase';
import { generateMemberCode } from './lib/validation';
import {
  EMPTY_INTERACTIONS,
  subscribeUserInteractions,
  toggleFavoriteVerse,
} from './services/interactionsService';
import {
  clearReadNotifications,
  deleteUserNotification,
  markAllNotificationsAsRead,
  markNotificationAsRead,
  subscribeUserNotifications,
} from './services/notificationsService';
import {
  acceptToPray,
  confirmPrayerHeard,
  deletePrayerRequest,
  subscribePrayerRequests,
  updatePrayerRequestStatus,
} from './services/prayersService';
import {
  deleteTestimony,
  ensureUserProfile,
  fetchTestimonyById,
  subscribeMyTestimonies,
  subscribePublishedTestimonies,
  toggleAmenAtomic,
} from './services/testimoniesService';
import {
  TESTIMONY_CATEGORIES,
  type PrayerCommitmentStage,
  type PrayerRequest,
  type ReportTargetType,
  type Testimony,
  type TestimonyCategory,
  type UserInteractions,
  type UserNotification,
} from './types/testimony';

type ViewMode = 'community' | 'journal';
type SortMode = 'recent' | 'amens';
type ThemeMode = 'light' | 'dark';
type ActiveSection = 'all' | 'verse' | 'testimonies' | 'prayers' | 'journal';

const PAGE_STEP = 6;
const ADMIN_EMAIL = 'mdeuros94@gmail.com';

export default function App() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authTick, setAuthTick] = useState(0);
  const [memberCode, setMemberCode] = useState<string | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<AuthModalMode>('login');

  const [theme, setTheme] = useState<ThemeMode>(() =>
    typeof document !== 'undefined' && document.documentElement.classList.contains('dark')
      ? 'dark'
      : 'light'
  );
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const mobileDrawerRef = useRef<HTMLDivElement | null>(null);

  const [testimoniesLimit, setTestimoniesLimit] = useState(PAGE_STEP);
  const [hasMoreTestimonies, setHasMoreTestimonies] = useState(false);
  const [publishedTestimonies, setPublishedTestimonies] = useState<Testimony[]>([]);
  const [myTestimonies, setMyTestimonies] = useState<Testimony[]>([]);
  const [loadingFeed, setLoadingFeed] = useState(true);
  const [feedError, setFeedError] = useState<string | null>(null);

  const [userInteractions, setUserInteractions] = useState<
    Omit<UserInteractions, 'uid' | 'updatedAt'>
  >(EMPTY_INTERACTIONS);
  const [togglingAmenIds, setTogglingAmenIds] = useState<Set<string>>(new Set());

  const [activeSection, setActiveSection] = useState<ActiveSection>('all');
  const [viewMode, setViewMode] = useState<ViewMode>('community');
  const [selectedCategory, setSelectedCategory] = useState<'Tous' | TestimonyCategory>('Tous');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortMode, setSortMode] = useState<SortMode>('recent');

  const [verseDayOffset, setVerseDayOffset] = useState(0);

  const [readingTestimonyId, setReadingTestimonyId] = useState<string | null>(null);
  const [deepLinkedTestimony, setDeepLinkedTestimony] = useState<Testimony | null>(null);
  const [composerOpen, setComposerOpen] = useState(false);
  const [editingTestimony, setEditingTestimony] = useState<Testimony | null>(null);
  const [composerPrefill, setComposerPrefill] = useState<TestimonyComposerPrefill | null>(null);

  const [prayersLimit, setPrayersLimit] = useState(PAGE_STEP);
  const [hasMorePrayers, setHasMorePrayers] = useState(false);
  const [prayerRequests, setPrayerRequests] = useState<PrayerRequest[]>([]);
  const [loadingPrayers, setLoadingPrayers] = useState(true);
  const [busyPrayerIds, setBusyPrayerIds] = useState<Set<string>>(new Set());
  const [prayerComposerOpen, setPrayerComposerOpen] = useState(false);
  const [editingPrayerRequest, setEditingPrayerRequest] = useState<PrayerRequest | null>(null);
  const [highlightedPrayerId, setHighlightedPrayerId] = useState<string | null>(null);

  const [reportTarget, setReportTarget] = useState<{
    type: ReportTargetType;
    id: string;
    title: string;
  } | null>(null);

  const [shareCardData, setShareCardData] = useState<ShareCardData | null>(null);
  const [notifications, setNotifications] = useState<UserNotification[]>([]);

  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useFocusTrap(mobileMenuOpen, mobileDrawerRef, () => setMobileMenuOpen(false));

  const verseDate = useMemo(() => getDateForOffset(verseDayOffset), [verseDayOffset]);
  const dailyVerse = useMemo(() => getDailyVerse(verseDate), [verseDate]);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  const {
    speakingId,
    speakingTitle,
    chunkProgress,
    rate,
    setRate,
    volume,
    setVolume,
    frenchVoices,
    selectedVoiceURI,
    setSelectedVoiceURI,
    toggleSpeech,
    toggleSpeechText,
    stopSpeech,
  } = useSpeechSynthesis({
    onUnavailable: (reason) =>
      showToast(reason || "La synthèse vocale n'est pas prise en charge par ce navigateur."),
  });

  useEffect(() => {
    const isDark = theme === 'dark';
    document.documentElement.classList.toggle('dark', isDark);
    try {
      localStorage.setItem('recits-theme', theme);
    } catch {
      // Ignore storage failures in restricted browsers
    }
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', isDark ? '#141210' : '#78350F');
    }
  }, [theme]);

  // Deep linking on mount (?temoignage= or ?priere=)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const linkedTestimony = params.get('temoignage');
    const linkedPrayer = params.get('priere');
    if (linkedTestimony) {
      setReadingTestimonyId(linkedTestimony);
    }
    if (linkedPrayer) {
      setHighlightedPrayerId(linkedPrayer);
      window.setTimeout(() => {
        document
          .getElementById(`prayer-${linkedPrayer}`)
          ?.scrollIntoView({ behavior: 'smooth', block: 'center' }) ||
          document.getElementById('prieres')?.scrollIntoView({ behavior: 'smooth' });
      }, 450);
    }
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 5000);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
      setAuthReady(true);
      if (user) {
        setMemberCode(generateMemberCode(user.uid));
        if (user.emailVerified) {
          void ensureUserProfile(user)
            .then((code) => {
              if (code) setMemberCode(code);
            })
            .catch((err) => console.error(err));
        }
      } else {
        setMemberCode(null);
        setUserInteractions(EMPTY_INTERACTIONS);
        setMyTestimonies([]);
      }
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!authReady || !currentUser) {
      setUserInteractions(EMPTY_INTERACTIONS);
      return;
    }
    const unsubscribe = subscribeUserInteractions(currentUser.uid, (next) => {
      setUserInteractions({
        amenedTestimonyIds: next.amenedTestimonyIds,
        committedPrayerIds: next.committedPrayerIds,
        prayedPrayerIds: next.prayedPrayerIds,
        favoriteVerseRefs: next.favoriteVerseRefs,
      });
    });
    return () => unsubscribe();
  }, [authReady, currentUser]);

  useEffect(() => {
    if (!authReady || !currentUser) {
      setNotifications([]);
      return;
    }
    const unsubscribe = subscribeUserNotifications(
      currentUser.uid,
      (items) => setNotifications(items),
      (newNotif) => {
        showToast(
          newNotif.type === 'prayer_heard'
            ? `${newNotif.actorName} a prié pour votre sujet : « ${newNotif.targetTitle} »`
            : `${newNotif.actorName} a laissé un Amen sur votre témoignage : « ${newNotif.targetTitle} »`
        );
      },
      (err) => console.error(err)
    );
    return () => unsubscribe();
  }, [authReady, currentUser, showToast]);

  useEffect(() => {
    setLoadingFeed(true);
    const unsubscribe = subscribePublishedTestimonies(
      testimoniesLimit,
      (items, hasMore) => {
        setPublishedTestimonies(items);
        setHasMoreTestimonies(hasMore);
        setLoadingFeed(false);
        setFeedError(null);
      },
      (err) => {
        setLoadingFeed(false);
        if (err.message.includes('Quota exceeded')) {
          setFeedError(
            'Le quota quotidien de lectures gratuites est atteint. Revenez demain.'
          );
        } else {
          setFeedError('Impossible de charger les témoignages pour le moment.');
        }
      }
    );
    return () => unsubscribe();
  }, [testimoniesLimit]);

  useEffect(() => {
    if (!authReady || !currentUser) {
      setMyTestimonies([]);
      return;
    }
    const unsubscribe = subscribeMyTestimonies(
      currentUser.uid,
      (items) => setMyTestimonies(items),
      (err) => console.error(err)
    );
    return () => unsubscribe();
  }, [authReady, currentUser]);

  useEffect(() => {
    setLoadingPrayers(true);
    const unsubscribe = subscribePrayerRequests(
      prayersLimit,
      (items, hasMore) => {
        setPrayerRequests(items);
        setHasMorePrayers(hasMore);
        setLoadingPrayers(false);
      },
      (err) => {
        console.error(err);
        setLoadingPrayers(false);
      }
    );
    return () => unsubscribe();
  }, [prayersLimit]);

  const userAmens = useMemo(
    () => new Set(userInteractions.amenedTestimonyIds),
    [userInteractions.amenedTestimonyIds]
  );

  const prayerCommitments = useMemo(() => {
    const map = new Map<string, PrayerCommitmentStage>();
    for (const id of userInteractions.committedPrayerIds) {
      map.set(id, 'committed');
    }
    for (const id of userInteractions.prayedPrayerIds) {
      map.set(id, 'prayed');
    }
    return map;
  }, [userInteractions.committedPrayerIds, userInteractions.prayedPrayerIds]);

  const favoriteVerses = useMemo(
    () =>
      userInteractions.favoriteVerseRefs
        .map((ref) => DAILY_VERSES.find((v) => v.reference === ref))
        .filter((v): v is DailyVerse => Boolean(v)),
    [userInteractions.favoriteVerseRefs]
  );

  const isVerifiedSession = Boolean(currentUser && currentUser.emailVerified && authTick >= 0);

  const isAdmin = Boolean(
    currentUser &&
      currentUser.email?.toLowerCase() === ADMIN_EMAIL &&
      currentUser.emailVerified
  );

  const openAuthModal = useCallback(
    (mode: AuthModalMode = 'login') => {
      setReadingTestimonyId(null);
      setComposerOpen(false);
      setPrayerComposerOpen(false);
      setReportTarget(null);
      setAuthModalMode(currentUser && !currentUser.emailVerified ? 'verify' : mode);
      setAuthModalOpen(true);
    },
    [currentUser]
  );

  const handleVerifiedRefresh = useCallback(async (): Promise<boolean> => {
    if (!auth.currentUser) return false;
    await auth.currentUser.reload();
    await auth.currentUser.getIdToken(true);
    setCurrentUser(auth.currentUser);
    setAuthTick((t) => t + 1);
    if (auth.currentUser.emailVerified) {
      const code = await ensureUserProfile(auth.currentUser);
      if (code) setMemberCode(code);
      return true;
    }
    return false;
  }, []);

  const handleSignOut = useCallback(async () => {
    await signOut(auth);
    showToast('Vous êtes déconnecté.');
  }, [showToast]);

  const handleShareTestimony = useCallback((testimony: Testimony) => {
    const url = `${window.location.origin}${window.location.pathname}?temoignage=${encodeURIComponent(
      testimony.id
    )}`;
    setShareCardData({
      kindLabel: 'Témoignage',
      quote: testimony.bibleVerse || testimony.title,
      attribution: testimony.authorName,
      category: testimony.category,
      shareUrl: url,
      shareTitle: testimony.title,
      shareText: `Témoignage sur Récits de Grâce : « ${testimony.title} »`,
    });
  }, []);

  const handleSharePrayer = useCallback((request: PrayerRequest) => {
    const url = `${window.location.origin}${window.location.pathname}?priere=${encodeURIComponent(
      request.id
    )}#prieres`;
    setShareCardData({
      kindLabel: request.status === 'answered' ? 'Prière exaucée' : 'Sujet de prière',
      quote: request.title,
      attribution: request.authorName,
      category: request.category,
      shareUrl: url,
      shareTitle: request.title,
      shareText: `Sujet de prière sur Récits de Grâce : « ${request.title} »`,
    });
  }, []);

  const handleShareDailyVerse = useCallback((verse: DailyVerse) => {
    const url = `${window.location.origin}${window.location.pathname}#verset-du-jour`;
    setShareCardData({
      kindLabel: 'Verset du jour',
      quote: verse.text,
      attribution: verse.reference,
      category: verse.category,
      shareUrl: url,
      shareTitle: `Verset du jour — ${verse.reference}`,
      shareText: `« ${verse.text} » — ${verse.reference}`,
    });
  }, []);

  const handleOpenComposer = useCallback(
    (testimonyToEdit: Testimony | null = null) => {
      if (!testimonyToEdit && !isVerifiedSession) {
        openAuthModal('login');
        return;
      }
      setEditingTestimony(testimonyToEdit);
      setComposerPrefill(null);
      setReadingTestimonyId(null);
      setComposerOpen(true);
    },
    [isVerifiedSession, openAuthModal]
  );

  const handleTestifyOnDailyVerse = useCallback(
    (verse: DailyVerse) => {
      if (!isVerifiedSession) {
        openAuthModal('login');
        return;
      }
      setEditingTestimony(null);
      setComposerPrefill({
        bibleVerse: `${verse.reference} — ${verse.text}`,
        category: verse.category,
      });
      setReadingTestimonyId(null);
      setComposerOpen(true);
    },
    [isVerifiedSession, openAuthModal]
  );

  const handleTestifyFromPrayer = useCallback(
    (request: PrayerRequest) => {
      if (!isVerifiedSession) {
        openAuthModal('login');
        return;
      }
      setEditingTestimony(null);
      setComposerPrefill({
        title: `Exaucement : ${request.title}`,
        story: `Sujet confié précédemment : ${request.request}\n\nCe que Dieu a accompli :\n`,
        category: request.category,
      });
      setComposerOpen(true);
    },
    [isVerifiedSession, openAuthModal]
  );

  const handleToggleFavoriteVerse = useCallback(
    async (verse: DailyVerse) => {
      if (!currentUser || !currentUser.emailVerified) {
        openAuthModal('login');
        return;
      }
      try {
        const added = await toggleFavoriteVerse(currentUser.uid, verse.reference);
        showToast(
          added
            ? `${verse.reference} ajouté à vos versets favoris.`
            : `${verse.reference} retiré de vos favoris.`
        );
      } catch (err) {
        console.error(err);
        showToast("Impossible d'enregistrer ce verset pour le moment.");
      }
    },
    [currentUser, openAuthModal, showToast]
  );

  const handleToggleAmen = useCallback(
    async (testimony: Testimony) => {
      if (!currentUser || !currentUser.emailVerified) {
        openAuthModal('login');
        return;
      }
      if (togglingAmenIds.has(testimony.id)) return;

      const currentlyHasAmen = userAmens.has(testimony.id);
      const actorName = currentUser.displayName?.trim() || 'Un membre';
      setTogglingAmenIds((prev) => new Set(prev).add(testimony.id));

      try {
        await toggleAmenAtomic(
          testimony.id,
          currentUser.uid,
          currentlyHasAmen,
          testimony.amensCount,
          actorName
        );
      } catch (err) {
        console.error(err);
        showToast("Impossible d'enregistrer votre Amen pour le moment.");
      } finally {
        setTogglingAmenIds((prev) => {
          const next = new Set(prev);
          next.delete(testimony.id);
          return next;
        });
      }
    },
    [currentUser, openAuthModal, showToast, togglingAmenIds, userAmens]
  );

  const handleDeleteTestimony = useCallback(
    async (testimony: Testimony) => {
      try {
        await deleteTestimony(testimony.id, currentUser?.uid);
        setReadingTestimonyId(null);
        showToast('Votre témoignage a été supprimé.');
      } catch (err) {
        console.error(err);
        showToast('Impossible de supprimer ce témoignage.');
      }
    },
    [currentUser?.uid, showToast]
  );

  const handleAcceptToPray = useCallback(
    async (request: PrayerRequest) => {
      if (!currentUser || !currentUser.emailVerified) {
        openAuthModal('login');
        return;
      }
      if (busyPrayerIds.has(request.id)) return;
      setBusyPrayerIds((prev) => new Set(prev).add(request.id));
      try {
        await acceptToPray(request.id, currentUser.uid);
        showToast('Merci pour votre engagement dans la prière.');
      } catch (err) {
        console.error(err);
        showToast("Impossible d'enregistrer votre engagement pour le moment.");
      } finally {
        setBusyPrayerIds((prev) => {
          const next = new Set(prev);
          next.delete(request.id);
          return next;
        });
      }
    },
    [busyPrayerIds, currentUser, openAuthModal, showToast]
  );

  const handleConfirmPrayerHeard = useCallback(
    async (request: PrayerRequest) => {
      if (!currentUser || busyPrayerIds.has(request.id)) return;
      const actorName = currentUser.displayName?.trim() || 'Un membre';
      setBusyPrayerIds((prev) => new Set(prev).add(request.id));
      try {
        await confirmPrayerHeard(request.id, currentUser.uid, request.prayersCount, actorName);
        showToast('Amen ! Dieu a déjà entendu vos prières.');
      } catch (err) {
        console.error(err);
        showToast('Impossible de confirmer la prière pour le moment.');
      } finally {
        setBusyPrayerIds((prev) => {
          const next = new Set(prev);
          next.delete(request.id);
          return next;
        });
      }
    },
    [busyPrayerIds, currentUser, showToast]
  );

  const handleSelectNotification = useCallback(
    (notification: UserNotification) => {
      if (currentUser && !notification.read) {
        void markNotificationAsRead(currentUser.uid, notification.id).catch((err) =>
          console.error(err)
        );
      }
      if (notification.targetType === 'testimony') {
        setReadingTestimonyId(notification.targetId);
      } else {
        setActiveSection('prayers');
        setHighlightedPrayerId(notification.targetId);
        window.setTimeout(() => {
          document
            .getElementById(`prayer-${notification.targetId}`)
            ?.scrollIntoView({ behavior: 'smooth', block: 'center' }) ||
            document.getElementById('prieres')?.scrollIntoView({ behavior: 'smooth' });
        }, 120);
      }
    },
    [currentUser]
  );

  const handleMarkAllNotificationsRead = useCallback(() => {
    if (!currentUser) return;
    void markAllNotificationsAsRead(currentUser.uid, notifications).catch((err) =>
      console.error(err)
    );
  }, [currentUser, notifications]);

  const handleDeleteNotification = useCallback(
    (notificationId: string) => {
      if (!currentUser) return;
      void deleteUserNotification(currentUser.uid, notificationId).catch((err) =>
        console.error(err)
      );
    },
    [currentUser]
  );

  const handleClearReadNotifications = useCallback(() => {
    if (!currentUser) return;
    void clearReadNotifications(currentUser.uid, notifications).catch((err) =>
      console.error(err)
    );
  }, [currentUser, notifications]);

  const handleTogglePrayerAnswered = useCallback(
    async (request: PrayerRequest) => {
      try {
        const nextStatus = request.status === 'answered' ? 'open' : 'answered';
        await updatePrayerRequestStatus(request.id, nextStatus);
        showToast(
          nextStatus === 'answered'
            ? 'Gloire à Dieu ! Sujet marqué comme exaucé.'
            : 'Sujet rouvert dans la communauté.'
        );
      } catch (err) {
        console.error(err);
        showToast('Impossible de mettre à jour ce sujet.');
      }
    },
    [showToast]
  );

  const handleDeletePrayerRequest = useCallback(
    async (request: PrayerRequest) => {
      try {
        await deletePrayerRequest(request.id, currentUser?.uid);
        showToast('Votre sujet de prière a été supprimé.');
      } catch (err) {
        console.error(err);
        showToast('Impossible de supprimer ce sujet.');
      }
    },
    [currentUser?.uid, showToast]
  );

  const sourceList = viewMode === 'community' ? publishedTestimonies : myTestimonies;

  const filteredTestimonies = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = sourceList.filter((item) => {
      if (selectedCategory !== 'Tous' && item.category !== selectedCategory) {
        return false;
      }
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.story.toLowerCase().includes(q) ||
        item.authorName.toLowerCase().includes(q) ||
        item.bibleVerse.toLowerCase().includes(q)
      );
    });

    if (sortMode === 'amens') {
      return [...filtered].sort((a, b) => b.amensCount - a.amensCount);
    }
    return filtered;
  }, [searchQuery, selectedCategory, sortMode, sourceList]);

  const showLeadStory =
    viewMode === 'community' &&
    selectedCategory === 'Tous' &&
    searchQuery.trim() === '' &&
    sortMode === 'recent' &&
    filteredTestimonies.length > 0;

  const leadTestimony = showLeadStory ? filteredTestimonies[0] : null;
  const gridTestimonies = showLeadStory ? filteredTestimonies.slice(1) : filteredTestimonies;

  const totalAmens = useMemo(
    () => publishedTestimonies.reduce((acc, item) => acc + item.amensCount, 0),
    [publishedTestimonies]
  );

  useEffect(() => {
    if (!readingTestimonyId) {
      setDeepLinkedTestimony(null);
      return;
    }
    const alreadyLoaded =
      publishedTestimonies.some((t) => t.id === readingTestimonyId) ||
      myTestimonies.some((t) => t.id === readingTestimonyId);
    if (alreadyLoaded) {
      setDeepLinkedTestimony(null);
      return;
    }
    let active = true;
    void fetchTestimonyById(readingTestimonyId).then((item) => {
      if (active) setDeepLinkedTestimony(item);
    });
    return () => {
      active = false;
    };
  }, [myTestimonies, publishedTestimonies, readingTestimonyId]);

  const readingTestimony = useMemo(() => {
    if (!readingTestimonyId) return null;
    return (
      publishedTestimonies.find((t) => t.id === readingTestimonyId) ||
      myTestimonies.find((t) => t.id === readingTestimonyId) ||
      (deepLinkedTestimony?.id === readingTestimonyId ? deepLinkedTestimony : null)
    );
  }, [deepLinkedTestimony, myTestimonies, publishedTestimonies, readingTestimonyId]);

  const isDailyVerseFavorite = userInteractions.favoriteVerseRefs.includes(dailyVerse.reference);
  const unreadNotificationsCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  return (
    <div
      id="top"
      className="min-h-screen bg-[#FBF9F5] dark:bg-[#141210] text-[#1C1917] dark:text-stone-100 flex flex-col transition-colors duration-200"
    >
      {/* Top Bar Contract: 3 zones, single row, gap-8 */}
      <header className="sticky top-0 z-40 bg-[#FBF9F5]/95 dark:bg-[#141210]/95 backdrop-blur-sm border-b border-[#E5DFD3] dark:border-stone-800">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between gap-8">
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Ouvrir le menu de navigation"
              aria-expanded={mobileMenuOpen}
              className="md:hidden p-1.5 -ml-1.5 text-stone-700 dark:text-stone-300 hover:text-stone-900 dark:hover:text-stone-100 cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <a
              href="#top"
              onClick={() => setActiveSection('all')}
              className="font-serif text-2xl font-semibold tracking-tight text-stone-900 dark:text-stone-100 whitespace-nowrap shrink-0"
            >
              Récits de Grâce
            </a>
          </div>

          <nav
            aria-label="Navigation principale"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-stone-600 dark:text-stone-400"
          >
            <a
              href="#verset-du-jour"
              onClick={() => setActiveSection('verse')}
              className="hover:text-stone-900 dark:hover:text-stone-100 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Verset du jour
            </a>
            <a
              href="#temoignages"
              onClick={() => {
                setViewMode('community');
                setActiveSection('testimonies');
              }}
              className="hover:text-stone-900 dark:hover:text-stone-100 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Témoignages
            </a>
            <a
              href="#prieres"
              onClick={() => setActiveSection('prayers')}
              className="hover:text-stone-900 dark:hover:text-stone-100 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Sujets de prière
            </a>
            <a
              href="#temoignages"
              onClick={() => {
                setViewMode('journal');
                setActiveSection('journal');
              }}
              className="hover:text-stone-900 dark:hover:text-stone-100 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Mon journal
            </a>
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            {currentUser ? (
              <NotificationsPanel
                notifications={notifications}
                unreadCount={unreadNotificationsCount}
                onSelectNotification={handleSelectNotification}
                onMarkAllRead={handleMarkAllNotificationsRead}
                onDeleteNotification={handleDeleteNotification}
                onClearRead={handleClearReadNotifications}
              />
            ) : (
              <button
                type="button"
                onClick={() => openAuthModal('login')}
                className="px-3 py-2 text-xs sm:text-sm font-medium border border-[#E5DFD3] dark:border-stone-700 bg-white dark:bg-[#1E1B18] text-stone-800 dark:text-stone-200 hover:border-[#78350F] dark:hover:border-amber-500 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                Connexion
              </button>
            )}
            <button
              type="button"
              onClick={() => handleOpenComposer(null)}
              className="px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-medium bg-[#1C1917] dark:bg-amber-600 text-[#FBF9F5] dark:text-stone-950 hover:bg-[#78350F] dark:hover:bg-amber-500 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <span className="sm:hidden">Témoigner</span>
              <span className="hidden sm:inline">Déposer un témoignage</span>
            </button>
          </div>
        </div>
      </header>

      {currentUser && !currentUser.emailVerified && (
        <div className="bg-[#F3EFE7] dark:bg-[#1E1B18] border-b border-[#E5DFD3] dark:border-stone-800 px-6 py-2.5">
          <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-3 text-xs">
            <p className="text-stone-700 dark:text-stone-300">
              Identifiant attribué :{' '}
              <strong className="font-mono font-semibold text-stone-900 dark:text-stone-100">
                {memberCode || generateMemberCode(currentUser.uid)}
              </strong>{' '}
              — Confirmez le lien envoyé à{' '}
              <strong className="font-medium">{currentUser.email}</strong> pour débloquer la publication et les prières.
            </p>
            <button
              type="button"
              onClick={() => openAuthModal('verify')}
              className="font-medium text-[#78350F] dark:text-amber-400 underline underline-offset-4 cursor-pointer whitespace-nowrap"
            >
              Valider mon e-mail
            </button>
          </div>
        </div>
      )}

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 md:hidden bg-stone-950/60 backdrop-blur-[2px]"
          onClick={() => setMobileMenuOpen(false)}
        >
          <div
            ref={mobileDrawerRef}
            role="dialog"
            aria-modal="true"
            aria-label="Menu mobile"
            className="w-72 max-w-[85vw] h-full bg-[#FBF9F5] dark:bg-[#1E1B18] border-r border-[#E5DFD3] dark:border-stone-800 p-6 flex flex-col justify-between shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="space-y-6">
              <div className="flex items-center justify-between border-b border-[#E5DFD3] dark:border-stone-800 pb-4">
                <span className="font-serif text-xl font-semibold text-stone-900 dark:text-stone-100">
                  Récits de Grâce
                </span>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Fermer le menu"
                  className="p-1.5 text-stone-500 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <nav className="flex flex-col gap-3 text-base font-medium text-stone-800 dark:text-stone-200">
                <a
                  href="#top"
                  onClick={() => {
                    setActiveSection('all');
                    setMobileMenuOpen(false);
                  }}
                  className="py-2 hover:text-[#78350F] dark:hover:text-amber-400"
                >
                  Vue d'ensemble
                </a>
                <a
                  href="#verset-du-jour"
                  onClick={() => {
                    setActiveSection('verse');
                    setMobileMenuOpen(false);
                  }}
                  className="py-2 hover:text-[#78350F] dark:hover:text-amber-400"
                >
                  Verset du jour
                </a>
                <a
                  href="#temoignages"
                  onClick={() => {
                    setViewMode('community');
                    setActiveSection('testimonies');
                    setMobileMenuOpen(false);
                  }}
                  className="py-2 hover:text-[#78350F] dark:hover:text-amber-400"
                >
                  Témoignages
                </a>
                <a
                  href="#prieres"
                  onClick={() => {
                    setActiveSection('prayers');
                    setMobileMenuOpen(false);
                  }}
                  className="py-2 hover:text-[#78350F] dark:hover:text-amber-400"
                >
                  Sujets de prière
                </a>
                <a
                  href="#temoignages"
                  onClick={() => {
                    setViewMode('journal');
                    setActiveSection('journal');
                    setMobileMenuOpen(false);
                  }}
                  className="py-2 hover:text-[#78350F] dark:hover:text-amber-400"
                >
                  Mon journal
                </a>
              </nav>
            </div>

            <div className="space-y-4 pt-6 border-t border-[#E5DFD3] dark:border-stone-800">
              {currentUser ? (
                <div className="space-y-2 pb-2 border-b border-[#E5DFD3] dark:border-stone-800">
                  <p className="text-xs text-stone-600 dark:text-stone-400">
                    ID :{' '}
                    <span className="font-mono font-semibold text-stone-900 dark:text-stone-100">
                      {memberCode || generateMemberCode(currentUser.uid)}
                    </span>
                  </p>
                  <div className="flex flex-wrap items-center gap-3">
                    {!currentUser.emailVerified && (
                      <button
                        type="button"
                        onClick={() => {
                          setMobileMenuOpen(false);
                          openAuthModal('verify');
                        }}
                        className="text-xs font-medium text-[#78350F] dark:text-amber-400 underline underline-offset-4 cursor-pointer"
                      >
                        Valider mon e-mail
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setMobileMenuOpen(false);
                        void handleSignOut();
                      }}
                      className="inline-flex items-center gap-1.5 text-sm font-medium text-stone-700 dark:text-stone-300 hover:text-[#78350F] dark:hover:text-amber-400 cursor-pointer"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Déconnexion</span>
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    openAuthModal('login');
                  }}
                  className="w-full px-4 py-2 text-sm font-medium bg-[#1C1917] dark:bg-amber-600 text-[#FBF9F5] dark:text-stone-950 hover:bg-[#78350F] dark:hover:bg-amber-500 transition-colors cursor-pointer"
                >
                  Connexion / Créer un compte
                </button>
              )}
              <button
                type="button"
                onClick={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
                className="inline-flex items-center gap-2 text-sm font-medium text-stone-700 dark:text-stone-300 hover:text-[#78350F] dark:hover:text-amber-400 cursor-pointer"
              >
                {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                <span>{theme === 'dark' ? 'Passer en mode clair' : 'Passer en mode sombre'}</span>
              </button>
              <div>
                <PWAInstallButton />
              </div>
            </div>
          </div>
        </div>
      )}

      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-6 right-6 z-40 max-w-sm bg-[#1C1917] dark:bg-stone-800 text-[#FBF9F5] px-5 py-3.5 text-sm shadow-lg border border-stone-700"
        >
          {toastMessage}
        </div>
      )}

      <AudioMiniBar
        speakingId={speakingId}
        speakingTitle={speakingTitle}
        chunkProgress={chunkProgress}
        rate={rate}
        volume={volume}
        frenchVoices={frenchVoices}
        selectedVoiceURI={selectedVoiceURI}
        onChangeRate={setRate}
        onChangeVolume={setVolume}
        onChangeVoice={setSelectedVoiceURI}
        onStop={stopSpeech}
      />

      <OfflineIndicator />

      <main className="flex-1">
        {/* Hero Section */}
        <section className="max-w-6xl mx-auto px-6 pt-10 pb-12 lg:pt-14 lg:pb-16">
          <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
              <p className="text-sm font-medium text-[#78350F] dark:text-amber-500">
                Sanctuaire de reconnaissance et d'espérance
              </p>

              <h1 className="font-serif text-[clamp(2.35rem,4.2vw,3.75rem)] font-semibold leading-[1.08] tracking-tight text-stone-900 dark:text-stone-100 text-balance">
                Raconter ce que Dieu a fait dans nos vies.
              </h1>

              <p className="text-base sm:text-lg leading-relaxed text-stone-600 dark:text-stone-300 max-w-xl">
                Chaque prière exaucée, chaque guérison, chaque paix reçue dans l'épreuve mérite d'être écrite. Déposez votre récit pour rendre grâce et fortifier la foi de ceux qui vous lisent.
              </p>

              <div className="flex flex-wrap items-center gap-5 pt-2">
                <button
                  type="button"
                  onClick={() => handleOpenComposer(null)}
                  className="inline-flex items-center gap-2.5 px-6 py-3 text-sm font-medium bg-[#1C1917] dark:bg-amber-600 text-[#FBF9F5] dark:text-stone-950 hover:bg-[#78350F] dark:hover:bg-amber-500 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <PenLine className="w-4 h-4" />
                  <span>Partager mon témoignage</span>
                </button>
                <a
                  href="#temoignages"
                  className="inline-flex items-center gap-2 text-sm font-medium text-stone-800 dark:text-stone-200 hover:text-[#78350F] dark:hover:text-amber-400 transition-colors whitespace-nowrap"
                >
                  <span>Lire les récits</span>
                  <ArrowRight className="w-4 h-4" />
                </a>
              </div>

              <div className="pt-2 text-xs text-stone-500 dark:text-stone-400 flex flex-wrap items-center gap-3">
                {currentUser ? (
                  <>
                    <span>
                      Connecté en tant que{' '}
                      <strong className="font-medium text-stone-800 dark:text-stone-200">
                        {currentUser.displayName || currentUser.email}
                      </strong>
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono font-medium text-[#78350F] dark:text-amber-400">
                      ID : {memberCode || generateMemberCode(currentUser.uid)}
                    </span>
                    <span aria-hidden="true">·</span>
                    <a
                      href="#temoignages"
                      onClick={() => setViewMode('journal')}
                      className="text-stone-700 dark:text-stone-300 hover:text-[#78350F] dark:hover:text-amber-400 underline underline-offset-4 cursor-pointer"
                    >
                      Ouvrir mon journal
                    </a>
                    <span aria-hidden="true">·</span>
                    <button
                      type="button"
                      onClick={() => void handleSignOut()}
                      className="text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100 cursor-pointer"
                    >
                      Déconnexion
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => openAuthModal('login')}
                      className="text-stone-700 dark:text-stone-200 hover:text-[#78350F] dark:hover:text-amber-400 underline underline-offset-4 cursor-pointer font-medium"
                    >
                      Se connecter
                    </button>
                    <span aria-hidden="true">·</span>
                    <button
                      type="button"
                      onClick={() => openAuthModal('register')}
                      className="text-stone-600 dark:text-stone-400 hover:text-[#78350F] dark:hover:text-amber-400 underline underline-offset-4 cursor-pointer"
                    >
                      Première connexion (créer un compte)
                    </button>
                  </>
                )}

                <span aria-hidden="true" className="hidden sm:inline">
                  ·
                </span>
                <button
                  type="button"
                  onClick={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
                  aria-label={
                    theme === 'dark' ? 'Activer le mode clair' : 'Activer le mode sombre'
                  }
                  className="hidden sm:inline-flex items-center gap-1.5 text-stone-600 dark:text-stone-300 hover:text-[#78350F] dark:hover:text-amber-400 transition-colors cursor-pointer"
                >
                  {theme === 'dark' ? (
                    <>
                      <Sun className="w-3.5 h-3.5" />
                      <span>Mode clair</span>
                    </>
                  ) : (
                    <>
                      <Moon className="w-3.5 h-3.5" />
                      <span>Mode sombre</span>
                    </>
                  )}
                </button>
                <PWAInstallButton className="hidden sm:inline-flex" />
              </div>
            </div>

            <figure className="lg:col-span-6 flex flex-col">
              <div className="flex-1 overflow-hidden border border-[#E5DFD3] dark:border-stone-800 bg-[#F3EFE7] dark:bg-[#1E1B18]">
                <ResilientImage
                  src="/src/assets/images/hero_sanctuary_light_1795838889550.jpg"
                  alt="Lumière dorée du matin traversant les fenêtres cintrées d'un lieu paisible sur un carnet ouvert"
                  fallbackTitle="Lumière du matin sur le journal de grâce"
                  className="w-full h-72 sm:h-96 lg:h-full object-cover"
                />
              </div>
              <figcaption className="mt-2.5 text-xs font-serif italic text-stone-500 dark:text-stone-400">
                Fig. 1 — Lumière du matin et carnet de reconnaissance
              </figcaption>
            </figure>
          </div>

          {/* Full-width Editorial Summary Strip */}
          <div className="mt-12 grid grid-cols-1 sm:grid-cols-3 border-y border-[#E5DFD3] dark:border-stone-800 divide-y sm:divide-y-0 sm:divide-x divide-[#E5DFD3] dark:divide-stone-800">
            <div className="py-5 sm:pr-6 flex items-baseline justify-between sm:block">
              <p className="text-xs font-medium text-stone-500 dark:text-stone-400">
                Témoignages publiés
              </p>
              <p className="font-serif text-3xl font-semibold text-stone-900 dark:text-stone-100 tabular-nums mt-1">
                {publishedTestimonies.length}
                {hasMoreTestimonies ? '+' : ''}
              </p>
            </div>
            <div className="py-5 sm:px-6 flex items-baseline justify-between sm:block">
              <p className="text-xs font-medium text-stone-500 dark:text-stone-400">
                Amens partagés
              </p>
              <p className="font-serif text-3xl font-semibold text-stone-900 dark:text-stone-100 tabular-nums mt-1">
                {totalAmens}
              </p>
            </div>
            <div className="py-5 sm:pl-6 flex items-baseline justify-between sm:block">
              <p className="text-xs font-medium text-stone-500 dark:text-stone-400">
                Sujets de prière actifs
              </p>
              <p className="font-serif text-3xl font-semibold text-stone-900 dark:text-stone-100 tabular-nums mt-1">
                {prayerRequests.filter((r) => r.status === 'open').length}
              </p>
            </div>
          </div>

          {/* Focused Space Switcher (reduces vertical scroll fatigue) */}
          <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
            <div
              role="tablist"
              aria-label="Choisir l'espace à afficher"
              className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#F3EFE7] dark:bg-[#1E1B18] border border-[#E5DFD3] dark:border-stone-800"
            >
              {(
                [
                  { id: 'all', label: "Vue d'ensemble" },
                  { id: 'verse', label: 'Verset du jour' },
                  { id: 'testimonies', label: 'Témoignages' },
                  { id: 'prayers', label: 'Sujets de prière' },
                  { id: 'journal', label: 'Mon journal' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={activeSection === tab.id}
                  onClick={() => {
                    setActiveSection(tab.id);
                    if (tab.id === 'journal') setViewMode('journal');
                    if (tab.id === 'testimonies') setViewMode('community');
                  }}
                  className={`px-3.5 py-1.5 text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    activeSection === tab.id
                      ? 'bg-white dark:bg-[#141210] text-stone-900 dark:text-stone-100 shadow-xs'
                      : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Daily Verse & Meditation */}
        {(activeSection === 'all' || activeSection === 'verse') && (
          <DailyVerseSection
            verse={dailyVerse}
            verseDate={verseDate}
            dayOffset={verseDayOffset}
            isFavorite={isDailyVerseFavorite}
            relatedTestimoniesCount={
              publishedTestimonies.filter((t) =>
                t.bibleVerse.toLowerCase().includes(dailyVerse.reference.toLowerCase())
              ).length
            }
            isSpeaking={speakingId === 'daily-verse'}
            onChangeDayOffset={setVerseDayOffset}
            onToggleFavorite={(v) => void handleToggleFavoriteVerse(v)}
            onShareVerse={handleShareDailyVerse}
            onToggleSpeak={() =>
              toggleSpeechText(
                'daily-verse',
                `Verset du jour, ${dailyVerse.reference}. ${dailyVerse.text}. Piste de méditation : ${dailyVerse.meditation}`,
                `Verset · ${dailyVerse.reference}`
              )
            }
            onTestifyOnVerse={handleTestifyOnDailyVerse}
            onFilterByVerse={() => {
              setViewMode('community');
              setActiveSection('testimonies');
              setSelectedCategory('Tous');
              setSearchQuery(dailyVerse.reference);
            }}
          />
        )}

        {/* Main Testimonies Archive */}
        {(activeSection === 'all' ||
          activeSection === 'testimonies' ||
          activeSection === 'journal') && (
          <section id="temoignages" className="max-w-6xl mx-auto px-6 py-8 space-y-8">
          {/* Workspace Controls: View Mode + Search + Sort */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-[#E5DFD3] dark:border-stone-800">
            <div className="inline-flex items-center gap-1 p-1 bg-[#F3EFE7] dark:bg-[#1E1B18] border border-[#E5DFD3] dark:border-stone-800 self-start">
              <button
                type="button"
                onClick={() => setViewMode('community')}
                className={`px-4 py-2 text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  viewMode === 'community'
                    ? 'bg-white dark:bg-[#141210] text-stone-900 dark:text-stone-100 shadow-xs'
                    : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100'
                }`}
              >
                Communauté
              </button>
              <button
                type="button"
                onClick={() => setViewMode('journal')}
                className={`px-4 py-2 text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  viewMode === 'journal'
                    ? 'bg-white dark:bg-[#141210] text-stone-900 dark:text-stone-100 shadow-xs'
                    : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100'
                }`}
              >
                Mon journal {currentUser ? `(${myTestimonies.length})` : ''}
              </button>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <div className="relative">
                <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Rechercher un récit ou un verset…"
                  aria-label="Rechercher un témoignage"
                  className="w-full sm:w-64 bg-white dark:bg-[#1E1B18] border border-[#E5DFD3] dark:border-stone-700 pl-10 pr-4 py-2 text-sm text-stone-900 dark:text-stone-100 placeholder:text-stone-400 dark:placeholder:text-stone-500 focus:outline-none focus:border-[#78350F] dark:focus:border-amber-500"
                />
              </div>

              <div className="inline-flex items-center gap-1 p-1 bg-[#F3EFE7] dark:bg-[#1E1B18] border border-[#E5DFD3] dark:border-stone-800 self-start sm:self-auto">
                <button
                  type="button"
                  onClick={() => setSortMode('recent')}
                  className={`px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    sortMode === 'recent'
                      ? 'bg-white dark:bg-[#141210] text-stone-900 dark:text-stone-100 shadow-xs'
                      : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100'
                  }`}
                >
                  Plus récents
                </button>
                <button
                  type="button"
                  onClick={() => setSortMode('amens')}
                  className={`px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    sortMode === 'amens'
                      ? 'bg-white dark:bg-[#141210] text-stone-900 dark:text-stone-100 shadow-xs'
                      : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100'
                  }`}
                >
                  Les plus soutenus
                </button>
              </div>
            </div>
          </div>

          {/* Category Filter Row */}
          <div id="themes" className="flex flex-wrap items-center gap-2">
            {(['Tous', ...TESTIMONY_CATEGORIES] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-4 py-2 text-xs sm:text-sm font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                  selectedCategory === cat
                    ? 'bg-[#1C1917] dark:bg-amber-600 text-[#FBF9F5] dark:text-stone-950 border-[#1C1917] dark:border-amber-600'
                    : 'bg-white dark:bg-[#1E1B18] text-stone-700 dark:text-stone-300 border-[#E5DFD3] dark:border-stone-800 hover:border-stone-400'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Journal Auth Gate when signed out */}
          {viewMode === 'journal' && !currentUser ? (
            <div className="border border-[#E5DFD3] dark:border-stone-800 bg-white dark:bg-[#1E1B18] p-8 sm:p-12 text-center max-w-2xl mx-auto space-y-5">
              <BookOpen
                className="w-7 h-7 text-[#78350F] dark:text-amber-500 mx-auto"
                strokeWidth={1.5}
              />
              <h2 className="font-serif text-3xl font-semibold text-stone-900 dark:text-stone-100">
                Votre journal personnel de gratitude
              </h2>
              <p className="text-sm sm:text-base leading-relaxed text-stone-600 dark:text-stone-300">
                Connectez-vous avec votre adresse e-mail et votre mot de passe (ou Google) pour retrouver vos témoignages publiés, vos récits privés et vos versets favoris.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => openAuthModal('login')}
                  className="px-6 py-3 text-sm font-medium bg-[#1C1917] dark:bg-amber-600 text-[#FBF9F5] dark:text-stone-950 hover:bg-[#78350F] dark:hover:bg-amber-500 transition-colors cursor-pointer"
                >
                  Se connecter
                </button>
                <button
                  type="button"
                  onClick={() => openAuthModal('register')}
                  className="px-5 py-3 text-sm font-medium border border-[#E5DFD3] dark:border-stone-700 bg-white dark:bg-[#141210] text-stone-800 dark:text-stone-200 hover:border-[#78350F] transition-colors cursor-pointer"
                >
                  Première connexion
                </button>
              </div>
            </div>
          ) : (
            <>
              {viewMode === 'journal' && currentUser && (
                <div className="space-y-6">
                  <div className="flex flex-wrap items-center justify-between gap-4 bg-[#F3EFE7] dark:bg-[#1E1B18] border border-[#E5DFD3] dark:border-stone-800 px-6 py-4">
                    <div className="text-sm text-stone-700 dark:text-stone-300">
                      Journal de{' '}
                      <span className="font-medium text-stone-900 dark:text-stone-100">
                        {currentUser.displayName || currentUser.email}
                      </span>{' '}
                      <span className="font-mono text-xs text-[#78350F] dark:text-amber-400">
                        ({memberCode || generateMemberCode(currentUser.uid)})
                      </span>{' '}
                      <span className="text-stone-500 dark:text-stone-400">
                        — Retrouvez ici vos récits publics, vos notes privées et vos versets sauvegardés.
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleSignOut()}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-700 dark:text-stone-300 hover:text-stone-900 dark:hover:text-stone-100 cursor-pointer whitespace-nowrap"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>Se déconnecter</span>
                    </button>
                  </div>

                  {/* Favorite Verses inside Mon journal */}
                  {favoriteVerses.length > 0 && (
                    <div className="border border-[#E5DFD3] dark:border-stone-800 bg-white dark:bg-[#1E1B18] p-6 space-y-4">
                      <div className="flex items-center gap-2 text-xs font-medium text-[#78350F] dark:text-amber-500">
                        <Bookmark className="w-4 h-4 fill-current" />
                        <span>Mes versets enregistrés ({favoriteVerses.length})</span>
                      </div>
                      <ul className="divide-y divide-[#E5DFD3] dark:divide-stone-800">
                        {favoriteVerses.map((v) => (
                          <li
                            key={v.reference}
                            className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                          >
                            <div className="space-y-1">
                              <p className="font-serif text-lg italic text-stone-900 dark:text-stone-100">
                                « {v.text} »
                              </p>
                              <p className="text-xs font-medium text-[#78350F] dark:text-amber-500">
                                — {v.reference} · {v.category}
                              </p>
                            </div>
                            <div className="flex items-center gap-3 shrink-0">
                              <button
                                type="button"
                                onClick={() => handleTestifyOnDailyVerse(v)}
                                className="text-xs font-medium text-stone-800 dark:text-stone-200 hover:text-[#78350F] dark:hover:text-amber-400 underline underline-offset-4 cursor-pointer whitespace-nowrap"
                              >
                                Témoigner
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleToggleFavoriteVerse(v)}
                                className="text-xs text-stone-500 dark:text-stone-400 hover:text-red-800 dark:hover:text-red-400 cursor-pointer whitespace-nowrap"
                              >
                                Retirer
                              </button>
                            </div>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Admin Moderation Panel */}
                  {isAdmin && (
                    <AdminModerationPanel
                      onNotify={showToast}
                      onInspectTarget={(type, id) => {
                        if (type === 'testimony') {
                          setViewMode('community');
                          setReadingTestimonyId(id);
                        } else {
                          setHighlightedPrayerId(id);
                          document
                            .getElementById(`prayer-${id}`)
                            ?.scrollIntoView({ behavior: 'smooth', block: 'center' }) ||
                            document.getElementById('prieres')?.scrollIntoView({ behavior: 'smooth' });
                        }
                      }}
                    />
                  )}
                </div>
              )}

              {feedError && (
                <div className="border border-red-200 dark:border-red-900/60 bg-red-50/70 dark:bg-red-950/30 p-6 text-sm text-red-900 dark:text-red-300">
                  {feedError}
                </div>
              )}

              {loadingFeed && viewMode === 'community' ? (
                <div className="grid md:grid-cols-2 gap-6">
                  {[1, 2, 3, 4].map((skeleton) => (
                    <div
                      key={skeleton}
                      className="border border-[#E5DFD3] dark:border-stone-800 bg-white dark:bg-[#1E1B18] p-7 space-y-4 animate-pulse"
                    >
                      <div className="h-3 w-40 bg-stone-200 dark:bg-stone-700" />
                      <div className="h-7 w-3/4 bg-stone-200 dark:bg-stone-700" />
                      <div className="h-4 w-full bg-stone-100 dark:bg-stone-800" />
                      <div className="h-4 w-5/6 bg-stone-100 dark:bg-stone-800" />
                    </div>
                  ))}
                </div>
              ) : filteredTestimonies.length === 0 ? (
                <div className="border border-[#E5DFD3] dark:border-stone-800 bg-white dark:bg-[#1E1B18] p-8 sm:p-12 text-center space-y-5">
                  <h2 className="font-serif text-3xl font-semibold text-stone-900 dark:text-stone-100">
                    {searchQuery || selectedCategory !== 'Tous'
                      ? 'Aucun témoignage ne correspond à cette recherche'
                      : viewMode === 'journal'
                        ? 'Votre journal est encore vierge'
                        : 'Soyez le premier à témoigner'}
                  </h2>
                  <p className="text-sm sm:text-base text-stone-600 dark:text-stone-400 max-w-lg mx-auto leading-relaxed">
                    {searchQuery || selectedCategory !== 'Tous'
                      ? 'Essayez de modifier votre mot-clé ou de réinitialiser les thèmes.'
                      : 'Racontez ce que Dieu a accompli dans votre vie afin d’encourager la communauté.'}
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-4">
                    {(searchQuery || selectedCategory !== 'Tous') && (
                      <button
                        type="button"
                        onClick={() => {
                          setSearchQuery('');
                          setSelectedCategory('Tous');
                        }}
                        className="px-5 py-2.5 text-sm font-medium border border-[#E5DFD3] dark:border-stone-700 text-stone-700 dark:text-stone-300 hover:border-stone-400 cursor-pointer"
                      >
                        Afficher tous les récits
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleOpenComposer(null)}
                      className="px-6 py-2.5 text-sm font-medium bg-[#1C1917] dark:bg-amber-600 text-[#FBF9F5] dark:text-stone-950 hover:bg-[#78350F] dark:hover:bg-amber-500 transition-colors cursor-pointer"
                    >
                      Déposer un témoignage
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-8">
                  {/* Tier 1: Lead Editorial Story */}
                  {leadTestimony && (
                    <article className="group border border-[#E5DFD3] dark:border-stone-800 bg-white dark:bg-[#1E1B18] p-7 sm:p-10 space-y-6 transition-[transform,box-shadow,border-color] duration-200 ease-out hover:-translate-y-0.5 hover:shadow-[0_10px_28px_-12px_rgba(28,25,23,0.12)] hover:border-stone-300 dark:hover:border-stone-600">
                      <div className="flex flex-wrap items-center justify-between gap-4">
                        <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-stone-500 dark:text-stone-400">
                          <span className="text-[#78350F] dark:text-amber-500 font-semibold">
                            Récit à la une
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{leadTestimony.category}</span>
                          <span aria-hidden="true">·</span>
                          <span>{leadTestimony.authorName}</span>
                          <span aria-hidden="true">·</span>
                          <span>{formatFrenchDate(leadTestimony.createdAt)}</span>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleShareTestimony(leadTestimony)}
                            aria-label="Partager ce témoignage"
                            title="Partager"
                            className="p-1.5 text-stone-400 hover:text-stone-900 dark:hover:text-stone-100 transition-colors cursor-pointer"
                          >
                            <Share2 className="w-4 h-4" />
                          </button>
                          {currentUser?.uid !== leadTestimony.authorId && (
                            <button
                              type="button"
                              onClick={() =>
                                setReportTarget({
                                  type: 'testimony',
                                  id: leadTestimony.id,
                                  title: leadTestimony.title,
                                })
                              }
                              aria-label="Signaler ce témoignage"
                              title="Signaler"
                              className="p-1.5 text-stone-400 hover:text-[#78350F] dark:hover:text-amber-400 transition-colors cursor-pointer"
                            >
                              <Flag className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>

                      <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-stone-900 dark:text-stone-100 leading-[1.15] text-balance max-w-3xl">
                        <button
                          type="button"
                          onClick={() => setReadingTestimonyId(leadTestimony.id)}
                          className="text-left hover:text-[#78350F] dark:hover:text-amber-400 transition-colors cursor-pointer"
                        >
                          {leadTestimony.title}
                        </button>
                      </h2>

                      <p className="editorial-drop-cap text-base leading-[1.75] text-stone-700 dark:text-stone-300 max-w-3xl line-clamp-5">
                        {leadTestimony.story}
                      </p>

                      {leadTestimony.bibleVerse && (
                        <p className="py-3 border-y border-[#E5DFD3] dark:border-stone-800 font-serif text-lg italic text-stone-700 dark:text-stone-300 max-w-2xl">
                          « {leadTestimony.bibleVerse} »
                        </p>
                      )}

                      <div className="pt-2 flex flex-wrap items-center justify-between gap-4">
                        <div className="flex flex-wrap items-center gap-4">
                          <button
                            type="button"
                            onClick={() => setReadingTestimonyId(leadTestimony.id)}
                            className="inline-flex items-center gap-2 text-sm font-medium text-stone-900 dark:text-stone-100 hover:text-[#78350F] dark:hover:text-amber-400 transition-colors cursor-pointer whitespace-nowrap"
                          >
                            <span>Lire le témoignage complet</span>
                            <ArrowRight className="w-4 h-4 transition-transform duration-200 ease-out group-hover:translate-x-0.5" />
                          </button>

                          <button
                            type="button"
                            aria-pressed={speakingId === leadTestimony.id}
                            onClick={() => toggleSpeech(leadTestimony)}
                            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                              speakingId === leadTestimony.id
                                ? 'bg-[#1C1917] dark:bg-amber-600 text-[#FBF9F5] dark:text-stone-950 border-[#1C1917] dark:border-amber-600'
                                : 'bg-[#FBF9F5] dark:bg-[#141210] text-stone-800 dark:text-stone-200 border-[#E5DFD3] dark:border-stone-700 hover:border-stone-400'
                            }`}
                          >
                            {speakingId === leadTestimony.id ? (
                              <>
                                <VolumeX className="w-4 h-4" strokeWidth={1.75} />
                                <span>Arrêter l'écoute</span>
                              </>
                            ) : (
                              <>
                                <Volume2 className="w-4 h-4" strokeWidth={1.75} />
                                <span>Écouter le témoignage</span>
                              </>
                            )}
                          </button>
                        </div>

                        <button
                          type="button"
                          disabled={togglingAmenIds.has(leadTestimony.id)}
                          onClick={() => void handleToggleAmen(leadTestimony)}
                          className={`inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-medium border transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60 ${
                            userAmens.has(leadTestimony.id)
                              ? 'bg-[#78350F] dark:bg-amber-600 text-[#FBF9F5] dark:text-stone-950 border-[#78350F] dark:border-amber-600'
                              : 'bg-[#FBF9F5] dark:bg-[#141210] text-stone-800 dark:text-stone-200 border-[#E5DFD3] dark:border-stone-700 hover:border-[#78350F] dark:hover:border-amber-500 hover:text-[#78350F] dark:hover:text-amber-400'
                          }`}
                        >
                          <Heart
                            className={`w-4 h-4 ${userAmens.has(leadTestimony.id) ? 'fill-current' : ''}`}
                            strokeWidth={1.75}
                          />
                          <span>Amen</span>
                          <span className="tabular-nums">({leadTestimony.amensCount})</span>
                        </button>
                      </div>
                    </article>
                  )}

                  {/* Tier 2: Archive Grid */}
                  {gridTestimonies.length > 0 && (
                    <div className="grid md:grid-cols-2 gap-6">
                      {gridTestimonies.map((item) => {
                        const hasAmen = userAmens.has(item.id);
                        const isAuthor = currentUser?.uid === item.authorId;
                        return (
                          <article
                            key={item.id}
                            className="group border border-[#E5DFD3] dark:border-stone-800 bg-white dark:bg-[#1E1B18] p-7 flex flex-col justify-between gap-6 transition-[transform,box-shadow,border-color] duration-200 ease-out hover:-translate-y-0.5 hover:scale-[1.008] hover:shadow-[0_10px_28px_-12px_rgba(28,25,23,0.12)] hover:border-stone-300 dark:hover:border-stone-600"
                          >
                            <div className="space-y-4">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-stone-500 dark:text-stone-400">
                                  <span className="text-[#78350F] dark:text-amber-500">
                                    {item.category}
                                  </span>
                                  <span aria-hidden="true">·</span>
                                  <span>{item.authorName}</span>
                                  <span aria-hidden="true">·</span>
                                  <span>{formatFrenchDate(item.createdAt)}</span>
                                  {item.status === 'private' && (
                                    <>
                                      <span aria-hidden="true">·</span>
                                      <span className="inline-flex items-center gap-1 text-stone-700 dark:text-stone-300">
                                        <Lock className="w-3 h-3" />
                                        Privé
                                      </span>
                                    </>
                                  )}
                                </div>

                                {item.status === 'published' && (
                                  <div className="flex items-center gap-1">
                                    <button
                                      type="button"
                                      onClick={() => handleShareTestimony(item)}
                                      aria-label="Partager ce témoignage"
                                      title="Partager"
                                      className="p-1 text-stone-400 hover:text-stone-900 dark:hover:text-stone-100 transition-colors cursor-pointer"
                                    >
                                      <Share2 className="w-3.5 h-3.5" />
                                    </button>
                                    {!isAuthor && (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setReportTarget({
                                            type: 'testimony',
                                            id: item.id,
                                            title: item.title,
                                          })
                                        }
                                        aria-label="Signaler ce témoignage"
                                        title="Signaler"
                                        className="p-1 text-stone-400 hover:text-[#78350F] dark:hover:text-amber-400 transition-colors cursor-pointer"
                                      >
                                        <Flag className="w-3.5 h-3.5" />
                                      </button>
                                    )}
                                  </div>
                                )}
                              </div>

                              <h3 className="font-serif text-2xl font-semibold text-stone-900 dark:text-stone-100 leading-snug text-balance">
                                <button
                                  type="button"
                                  onClick={() => setReadingTestimonyId(item.id)}
                                  className="text-left hover:text-[#78350F] dark:hover:text-amber-400 transition-colors cursor-pointer"
                                >
                                  {item.title}
                                </button>
                              </h3>

                              <p className="text-sm leading-relaxed text-stone-600 dark:text-stone-300 line-clamp-3">
                                {item.story}
                              </p>

                              {item.bibleVerse && (
                                <p className="font-serif text-base italic text-stone-700 dark:text-stone-300 pt-1">
                                  « {item.bibleVerse} »
                                </p>
                              )}
                            </div>

                            <div className="pt-4 border-t border-[#E5DFD3] dark:border-stone-800 flex flex-wrap items-center justify-between gap-3">
                              <div className="flex flex-wrap items-center gap-3">
                                <button
                                  type="button"
                                  onClick={() => setReadingTestimonyId(item.id)}
                                  className="inline-flex items-center gap-1.5 text-sm font-medium text-stone-800 dark:text-stone-200 hover:text-[#78350F] dark:hover:text-amber-400 transition-colors cursor-pointer whitespace-nowrap"
                                >
                                  <span>Lire et encourager</span>
                                  <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 ease-out group-hover:translate-x-0.5" />
                                </button>

                                <button
                                  type="button"
                                  aria-pressed={speakingId === item.id}
                                  onClick={() => toggleSpeech(item)}
                                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                                    speakingId === item.id
                                      ? 'bg-[#1C1917] dark:bg-amber-600 text-[#FBF9F5] dark:text-stone-950 border-[#1C1917] dark:border-amber-600'
                                      : 'bg-[#FBF9F5] dark:bg-[#141210] text-stone-800 dark:text-stone-200 border-[#E5DFD3] dark:border-stone-700 hover:border-stone-400'
                                  }`}
                                >
                                  {speakingId === item.id ? (
                                    <>
                                      <VolumeX className="w-3.5 h-3.5" strokeWidth={1.75} />
                                      <span>Arrêter l'écoute</span>
                                    </>
                                  ) : (
                                    <>
                                      <Volume2 className="w-3.5 h-3.5" strokeWidth={1.75} />
                                      <span>Écouter le témoignage</span>
                                    </>
                                  )}
                                </button>
                              </div>

                              {item.status === 'published' ? (
                                <button
                                  type="button"
                                  disabled={togglingAmenIds.has(item.id)}
                                  onClick={() => void handleToggleAmen(item)}
                                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60 ${
                                    hasAmen
                                      ? 'bg-[#78350F] dark:bg-amber-600 text-[#FBF9F5] dark:text-stone-950 border-[#78350F] dark:border-amber-600'
                                      : 'bg-[#FBF9F5] dark:bg-[#141210] text-stone-800 dark:text-stone-200 border-[#E5DFD3] dark:border-stone-700 hover:border-[#78350F] dark:hover:border-amber-500 hover:text-[#78350F] dark:hover:text-amber-400'
                                  }`}
                                >
                                  <Heart
                                    className={`w-3.5 h-3.5 ${hasAmen ? 'fill-current' : ''}`}
                                    strokeWidth={1.75}
                                  />
                                  <span>Amen</span>
                                  <span className="tabular-nums">({item.amensCount})</span>
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => handleOpenComposer(item)}
                                  className="text-xs font-medium text-stone-600 dark:text-stone-400 hover:text-[#78350F] dark:hover:text-amber-400 cursor-pointer whitespace-nowrap"
                                >
                                  Modifier
                                </button>
                              )}
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  )}

                  {viewMode === 'community' && hasMoreTestimonies && (
                    <div className="flex justify-center pt-2">
                      <button
                        type="button"
                        onClick={() => setTestimoniesLimit((prev) => prev + PAGE_STEP)}
                        className="px-6 py-2.5 text-sm font-medium border border-[#E5DFD3] dark:border-stone-700 bg-white dark:bg-[#1E1B18] text-stone-800 dark:text-stone-200 hover:border-[#78350F] dark:hover:border-amber-500 hover:text-[#78350F] dark:hover:text-amber-400 transition-colors cursor-pointer"
                      >
                        Charger plus de témoignages
                      </button>
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </section>
        )}

        {/* Community Prayer Requests Section */}
        {(activeSection === 'all' || activeSection === 'prayers') && (
          <PrayerRequestsSection
            prayerRequests={prayerRequests}
            loading={loadingPrayers}
            hasMore={hasMorePrayers}
            highlightedRequestId={highlightedPrayerId}
            currentUser={currentUser}
            commitments={prayerCommitments}
            busyRequestIds={busyPrayerIds}
            onOpenComposer={() => {
              setEditingPrayerRequest(null);
              setPrayerComposerOpen(true);
            }}
            onEditRequest={(req) => {
              setEditingPrayerRequest(req);
              setPrayerComposerOpen(true);
            }}
            onLoadMore={() => setPrayersLimit((prev) => prev + PAGE_STEP)}
            onAcceptToPray={(r) => void handleAcceptToPray(r)}
            onConfirmPrayerHeard={(r) => void handleConfirmPrayerHeard(r)}
            onToggleAnswered={(r) => void handleTogglePrayerAnswered(r)}
            onTestifyFromPrayer={handleTestifyFromPrayer}
            onShareRequest={handleSharePrayer}
            onReportRequest={(req) =>
              setReportTarget({
                type: 'prayer',
                id: req.id,
                title: req.title,
              })
            }
            onDeleteRequest={(r) => void handleDeletePrayerRequest(r)}
          />
        )}

        {/* Editorial Reflection Section */}
        <section
          id="a-propos"
          className="max-w-6xl mx-auto px-6 py-16 border-t border-[#E5DFD3] dark:border-stone-800 mt-12"
        >
          <div className="grid lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-4 space-y-4">
              <p className="text-xs font-medium text-[#78350F] dark:text-amber-500">
                Mémoire de foi
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-stone-900 dark:text-stone-100 leading-tight text-balance">
                Pourquoi garder trace des œuvres de Dieu ?
              </h2>
              <p className="text-sm sm:text-base leading-relaxed text-stone-600 dark:text-stone-300">
                À travers les générations, se souvenir de ce que Dieu a accompli renouvelle le courage dans les saisons d'attente. Écrire un témoignage, c'est dresser une pierre de souvenir pour soi-même et offrir une lumière à son prochain.
              </p>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => handleOpenComposer(null)}
                  className="px-5 py-2.5 text-sm font-medium bg-[#1C1917] dark:bg-amber-600 text-[#FBF9F5] dark:text-stone-950 hover:bg-[#78350F] dark:hover:bg-amber-500 transition-colors cursor-pointer"
                >
                  Écrire mon récit
                </button>
              </div>
            </div>

            <div className="lg:col-span-8 grid sm:grid-cols-2 gap-6">
              <figure className="space-y-3">
                <div className="aspect-[4/3] overflow-hidden border border-[#E5DFD3] dark:border-stone-800 bg-[#F3EFE7] dark:bg-[#1E1B18]">
                  <ResilientImage
                    src="/src/assets/images/editorial_olive_vessel_1795838889856.jpg"
                    alt="Fleurs des champs dans un vase en grès devant une fenêtre baignée de lumière matinale"
                    fallbackTitle="Renouveau et paix intérieure"
                    className="w-full h-full object-cover"
                  />
                </div>
                <figcaption className="text-xs font-serif italic text-stone-500 dark:text-stone-400">
                  Fig. 2 — Guérison, paix et relèvement dans le quotidien
                </figcaption>
              </figure>

              <figure className="space-y-3">
                <div className="aspect-[4/3] overflow-hidden border border-[#E5DFD3] dark:border-stone-800 bg-[#F3EFE7] dark:bg-[#1E1B18]">
                  <ResilientImage
                    src="/src/assets/images/editorial_dawn_horizon_1795838889918.jpg"
                    alt="Champs dorés baignés de brume douce à l'aube vers l'horizon"
                    fallbackTitle="Provision et espérance nouvelle"
                    className="w-full h-full object-cover"
                  />
                </div>
                <figcaption className="text-xs font-serif italic text-stone-500 dark:text-stone-400">
                  Fig. 3 — Fidélité, provision et horizons ouverts
                </figcaption>
              </figure>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#E5DFD3] dark:border-stone-800 bg-[#F3EFE7] dark:bg-[#1E1B18]">
        <div className="max-w-6xl mx-auto px-6 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="font-serif text-lg font-semibold text-stone-900 dark:text-stone-100">
              Récits de Grâce
            </p>
            <p className="text-xs text-stone-600 dark:text-stone-400">
              « Qu'ainsi disent les rachetés de l'Éternel, ceux qu'il a délivrés. » — Psaume 107:2
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-xs font-medium text-stone-700 dark:text-stone-300">
            <a
              href="#temoignages"
              className="hover:text-[#78350F] dark:hover:text-amber-400 transition-colors"
            >
              Témoignages
            </a>
            <a
              href="#prieres"
              className="hover:text-[#78350F] dark:hover:text-amber-400 transition-colors"
            >
              Sujets de prière
            </a>
            <button
              type="button"
              onClick={() => handleOpenComposer(null)}
              className="hover:text-[#78350F] dark:hover:text-amber-400 transition-colors cursor-pointer"
            >
              Déposer un témoignage
            </button>
            <PWAInstallButton />
          </div>
        </div>
      </footer>

      <TestimonyModal
        testimony={readingTestimony}
        currentUser={currentUser}
        hasAmen={readingTestimony ? userAmens.has(readingTestimony.id) : false}
        isTogglingAmen={readingTestimony ? togglingAmenIds.has(readingTestimony.id) : false}
        isSpeaking={readingTestimony ? speakingId === readingTestimony.id : false}
        onToggleSpeak={(t) => toggleSpeech(t)}
        onClose={() => {
          setReadingTestimonyId(null);
        }}
        onToggleAmen={(t) => void handleToggleAmen(t)}
        onEdit={(t) => handleOpenComposer(t)}
        onDelete={(t) => void handleDeleteTestimony(t)}
        onShare={handleShareTestimony}
        onReport={(t) =>
          setReportTarget({
            type: 'testimony',
            id: t.id,
            title: t.title,
          })
        }
        onRequireAuth={() => openAuthModal('login')}
      />

      <TestimonyComposerModal
        isOpen={composerOpen}
        editingTestimony={editingTestimony}
        prefill={composerPrefill}
        currentUser={currentUser}
        onClose={() => {
          setComposerOpen(false);
          setEditingTestimony(null);
          setComposerPrefill(null);
        }}
        onSignIn={() => openAuthModal('login')}
        onSaved={(msg) => showToast(msg)}
      />

      <PrayerComposerModal
        isOpen={prayerComposerOpen}
        editingRequest={editingPrayerRequest}
        currentUser={currentUser}
        onClose={() => {
          setPrayerComposerOpen(false);
          setEditingPrayerRequest(null);
        }}
        onSignIn={() => openAuthModal('login')}
        onSaved={(msg) => showToast(msg)}
      />

      <ReportModal
        target={reportTarget}
        currentUser={currentUser}
        onClose={() => setReportTarget(null)}
        onSignIn={() => openAuthModal('login')}
        onSubmitted={(msg) => showToast(msg)}
      />

      <ShareQuoteCardModal
        data={shareCardData}
        onClose={() => setShareCardData(null)}
        onNotify={(msg) => showToast(msg)}
      />

      <AuthModal
        isOpen={authModalOpen}
        initialMode={authModalMode}
        currentUser={currentUser}
        memberCode={memberCode}
        onClose={() => setAuthModalOpen(false)}
        onAuthenticated={(msg) => showToast(msg)}
        onVerifiedRefresh={handleVerifiedRefresh}
      />
    </div>
  );
}
