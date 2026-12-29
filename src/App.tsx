import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Moon, Sun } from 'lucide-react';
import type { User } from 'firebase/auth';
import { ErrorBoundary } from './components/ErrorBoundary';
import { OverviewDeck } from './components/OverviewDeck';
import { VenturesMatrix } from './components/VenturesMatrix';
import { VentureDrawer } from './components/VentureDrawer';
import { OrbitalScene } from './components/OrbitalScene';
import { AiConsoleView } from './components/AiConsoleView';
import { ArenaView, type ArenaTab } from './components/ArenaView';
import { FounderReelsFeed } from './components/FounderReelsFeed';
import { type FounderFeedTab } from './utils/founderFeed';
import { WorkspaceView, type WorkspaceSection } from './components/WorkspaceView';
import { CommandPalette } from './components/CommandPalette';
import { CheckoutModal } from './components/CheckoutModal';
import { PaywallModal } from './components/PaywallModal';
import { KipTourGuide } from './components/KipTourGuide';
import {
  EASE_FLUID,
  RouteProgressIndicator,
  ScrollProgressBar,
} from './components/MotionPrimitives';
import { CelebrationProvider, ParticleField } from './components/ParticleField';
import { useTheme } from './hooks/useTheme';
import { computeStreakUpdate, type CommunityCategory, type CommunityPost } from './utils/community';
import { ARENA_CATALOG_LOTS, ROADMAP_UPDATES, WEEKLY_DROPS } from './data/arena';
import {
  FREE_PREVIEW_CREDITS,
  SHIELD_COST_FC,
  SHIELD_DURATION_MS,
  getTierStartingCredits,
  type ArenaActivityItem,
  type ArenaCompetitor,
  type ArenaTrackLot,
  type SubmittedCommunityIdea,
} from './utils/arena';
import {
  claimDailyStreakAtomic,
  commitArenaBid,
  commitArenaShield,
  commitArenaSteal,
  createCommunityIdea,
  createCommunityPost,
  deleteCommunityIdea,
  deleteCommunityPost,
  fetchMyArenaProfile,
  fetchUserDropAlerts,
  fetchUserLikedPosts,
  fetchUserVotedItems,
  postArenaActivity,
  removeUserDropAlert,
  saveCommunityIdeaAiScore,
  saveUserDropAlert,
  subscribeArenaActivity,
  subscribeArenaLots,
  subscribeArenaProfiles,
  subscribeArenaVoteCounts,
  subscribeCommunityIdeas,
  subscribeCommunityPosts,
  syncArenaProfile,
  toggleArenaItemUpvote,
  toggleCommunityIdeaUpvote,
  toggleCommunityPostLike,
  type LiveArenaLotDoc,
  type LiveCommunityIdeaDoc,
} from './lib/arenaDb';
import {
  canAccessFeature,
  generateReferralCode,
  getTierDisplayLabel,
  isVentureUnlocked,
  type FeatureKey,
  type SubscriptionTier,
} from './utils/entitlements';
import {
  initAuth,
  googleSignIn,
  connectGoogleForms,
  getAccessToken,
  signOutUser,
  fetchUserVentureStates,
  saveUserVentureState,
  createUserDeal,
  fetchWorkspaceSettings,
  saveWorkspaceSettings,
  logUserActivity,
  type StoredVentureState,
} from './lib/firebase';
import { ALL_VENTURES, VENTURE_BY_NUMBER, type DivisionId, type VentureIdea } from './data/ventures';
import { buildStandalonePreviewHtml } from './utils/economics';
import {
  buildPortfolioCsv,
  formatAuthError,
  sanitizeOrgSlug,
  type BillingCycle,
  type DemoRequestInput,
  type PlanTierId,
} from './utils/saas';

type ViewId = 'overview' | 'arena' | 'pulse' | 'ventures' | 'orbital' | 'ai' | 'workspace';

const LOCAL_STORAGE_KEY = 'meridian_venture_states_v1';
const WATCHLIST_STORAGE_KEY = 'meridian_watchlist_v1';
const DEMO_REQUESTS_STORAGE_KEY = 'meridian_demo_requests_v1';
const PENDING_PLAN_STORAGE_KEY = 'meridian_pending_plan_v1';
const SUBSCRIPTION_TIER_KEY = 'meridian_subscription_tier_v1';
const BONUS_UNLOCKED_KEY = 'meridian_bonus_unlocked_v1';
const AI_PROMPTS_USED_KEY = 'meridian_ai_prompts_used_v1';
const ARENA_CREDITS_KEY = 'meridian_arena_credits_v1';
const ARENA_FREE_BIDS_KEY = 'meridian_arena_free_bids_v1';
const ALL_ARENA_VOTE_IDS = [...WEEKLY_DROPS.map((d) => d.id), ...ROADMAP_UPDATES.map((r) => r.id)];

const NAV_ITEMS: Array<{ id: ViewId; label: string; mobileLabel: string }> = [
  { id: 'overview', label: 'Overview', mobileLabel: 'Overview' },
  { id: 'arena', label: 'Arena', mobileLabel: 'Arena' },
  { id: 'pulse', label: 'Pulse', mobileLabel: 'Pulse' },
  { id: 'ventures', label: 'Directory', mobileLabel: 'Directory' },
  { id: 'workspace', label: 'Workspace', mobileLabel: 'Workspace' },
];

export default function App() {
  const [activeView, setActiveView] = useState<ViewId>(() => {
    try {
      const v = new URLSearchParams(window.location.search).get('view');
      if (
        v === 'overview' ||
        v === 'arena' ||
        v === 'pulse' ||
        v === 'ventures' ||
        v === 'orbital' ||
        v === 'ai' ||
        v === 'workspace'
      ) {
        return v;
      }
    } catch {
      // Ignore URL parse error
    }
    return 'overview';
  });
  const [arenaInitialTab, setArenaInitialTab] = useState<ArenaTab>('auctions');
  const [pulseInitialTab, setPulseInitialTab] = useState<FounderFeedTab>(() => {
    try {
      const t = new URLSearchParams(window.location.search).get('tab');
      if (
        t === 'for-you' ||
        t === 'community' ||
        t === 'future' ||
        t === 'ideas' ||
        t === 'stories' ||
        t === 'news' ||
        t === 'saved'
      ) {
        return t;
      }
    } catch {
      // Ignore URL parse error
    }
    return 'for-you';
  });
  const [initialDivision, setInitialDivision] = useState<DivisionId | 'all'>('all');
  const [workspaceSection, setWorkspaceSection] = useState<WorkspaceSection>('forms');
  const [preselectedPlan, setPreselectedPlan] = useState<PlanTierId | undefined>(undefined);
  const [settingsVersion, setSettingsVersion] = useState(0);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [checkoutConfig, setCheckoutConfig] = useState<{
    plan: PlanTierId;
    cycle: BillingCycle;
    seats: number;
  }>({ plan: 'starter', cycle: 'annual', seats: 3 });
  const [subscriptionTier, setSubscriptionTier] = useState<SubscriptionTier>(() => {
    try {
      const raw = localStorage.getItem(SUBSCRIPTION_TIER_KEY);
      if (raw === 'starter' || raw === 'growth' || raw === 'enterprise' || raw === 'free') {
        return raw;
      }
    } catch {
      // Ignore storage error
    }
    return 'free';
  });
  const [bonusUnlocked, setBonusUnlocked] = useState<number[]>(() => {
    try {
      const raw = localStorage.getItem(BONUS_UNLOCKED_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed)
        ? parsed.filter((n): n is number => Number.isInteger(n) && n >= 1 && n <= 67)
        : [];
    } catch {
      return [];
    }
  });
  const [aiPromptsUsed, setAiPromptsUsed] = useState<number>(() => {
    try {
      const raw = Number(localStorage.getItem(AI_PROMPTS_USED_KEY));
      return Number.isFinite(raw) && raw >= 0 ? Math.floor(raw) : 0;
    } catch {
      return 0;
    }
  });
  const [liveLotsByNumber, setLiveLotsByNumber] = useState<Record<number, LiveArenaLotDoc>>({});
  const [arenaProfiles, setArenaProfiles] = useState<ArenaCompetitor[]>([]);
  const [arenaCredits, setArenaCredits] = useState<number>(() => getTierStartingCredits(subscriptionTier));
  const [freeBidsUsed, setFreeBidsUsed] = useState<number>(() => {
    try {
      const num = Number(localStorage.getItem(ARENA_FREE_BIDS_KEY));
      return Number.isFinite(num) && num >= 0 ? Math.floor(num) : 0;
    } catch {
      return 0;
    }
  });
  const { isDark, toggleTheme } = useTheme();
  const [stealsWon, setStealsWon] = useState<number>(0);
  const [streakDays, setStreakDays] = useState<number>(0);
  const [longestStreak, setLongestStreak] = useState<number>(0);
  const [lastCheckInDay, setLastCheckInDay] = useState<string | null>(null);
  const [arenaActivity, setArenaActivity] = useState<ArenaActivityItem[]>([]);
  const [voteCounts, setVoteCounts] = useState<Record<string, number>>({});
  const [votedArenaIds, setVotedArenaIds] = useState<string[]>([]);
  const [votedIdeaIds, setVotedIdeaIds] = useState<string[]>([]);
  const [dropAlerts, setDropAlerts] = useState<Record<string, string>>({});
  const [communityIdeas, setCommunityIdeas] = useState<LiveCommunityIdeaDoc[]>([]);
  const [communityPosts, setCommunityPosts] = useState<CommunityPost[]>([]);
  const [likedPostIds, setLikedPostIds] = useState<string[]>([]);
  const [paywallFeature, setPaywallFeature] = useState<FeatureKey | null>(null);
  const [paywallVentureNum, setPaywallVentureNum] = useState<number | undefined>(undefined);
  const [referralCopied, setReferralCopied] = useState(false);
  const [watchlist, setWatchlist] = useState<number[]>(() => {
    try {
      const raw = localStorage.getItem(WATCHLIST_STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed)
        ? parsed.filter((n): n is number => Number.isInteger(n) && n >= 1 && n <= 67)
        : [];
    } catch {
      return [];
    }
  });
  const [demoRequests, setDemoRequests] = useState<DemoRequestInput[]>(() => {
    try {
      const raw = localStorage.getItem(DEMO_REQUESTS_STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? (parsed as DemoRequestInput[]) : [];
    } catch {
      return [];
    }
  });
  const [commandOpen, setCommandOpen] = useState(false);
  const [selectedVenture, setSelectedVenture] = useState<VentureIdea | null>(null);
  const [userStates, setUserStates] = useState<Record<number, StoredVentureState>>(() => {
    try {
      const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as Record<number, StoredVentureState>) : {};
    } catch {
      return {};
    }
  });

  // Firebase Auth state
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [isConnectingForms, setIsConnectingForms] = useState(false);
  const [formsConnected, setFormsConnected] = useState(false);
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [authNoticeTone, setAuthNoticeTone] = useState<'error' | 'success'>('error');

  useEffect(() => {
    const unsubscribe = initAuth(
      (signedInUser) => {
        setUser(signedInUser);
        setFormsConnected(Boolean(getAccessToken()));
        setIsCheckingAuth(false);
        void fetchWorkspaceSettings(signedInUser.uid)
          .then((cfg) => {
            if (cfg && (cfg.planTier === 'starter' || cfg.planTier === 'growth' || cfg.planTier === 'enterprise' || cfg.planTier === 'free')) {
              setSubscriptionTier(cfg.planTier);
              try {
                localStorage.setItem(SUBSCRIPTION_TIER_KEY, cfg.planTier);
              } catch {
                // Ignore storage errors
              }
            }
          })
          .catch(() => {
            // Keep local tier on transient read failure
          });
        void fetchUserVentureStates(signedInUser.uid)
          .then((list) => {
            const map: Record<number, StoredVentureState> = {};
            for (const item of list) {
              map[item.ventureNumber] = item;
            }
            setUserStates(map);
          })
          .catch(() => {
            // Keep existing local states on transient read failure
          });
        void fetchMyArenaProfile(signedInUser.uid)
          .then((prof) => {
            if (prof) {
              setArenaCredits(prof.credits);
              setStealsWon(prof.stealsWon);
              setStreakDays(prof.streakDays);
              setLongestStreak(prof.longestStreak);
              setLastCheckInDay(prof.lastCheckInDay);
            }
          })
          .catch(() => {
            // Keep defaults on transient failure
          });
        void fetchUserDropAlerts(signedInUser.uid)
          .then((alerts) => setDropAlerts(alerts))
          .catch(() => {
            // Non-blocking
          });
      },
      () => {
        setUser(null);
        setFormsConnected(false);
        setIsCheckingAuth(false);
        setVotedArenaIds([]);
        setVotedIdeaIds([]);
        setLikedPostIds([]);
        setDropAlerts({});
        setStreakDays(0);
        setLongestStreak(0);
        setLastCheckInDay(null);
      }
    );
    return unsubscribe;
  }, []);

  // Real-time public Firestore Arena subscriptions
  useEffect(() => {
    const unsubLots = subscribeArenaLots((map) => setLiveLotsByNumber(map));
    const unsubProfiles = subscribeArenaProfiles((list) => setArenaProfiles(list));
    const unsubActivity = subscribeArenaActivity((items) => setArenaActivity(items));
    const unsubIdeas = subscribeCommunityIdeas((ideas) => setCommunityIdeas(ideas));
    const unsubPosts = subscribeCommunityPosts((posts) => setCommunityPosts(posts));
    const unsubCounts = subscribeArenaVoteCounts((counts) => setVoteCounts(counts));
    return () => {
      unsubLots();
      unsubProfiles();
      unsubActivity();
      unsubIdeas();
      unsubPosts();
      unsubCounts();
    };
  }, []);

  // Fetch authenticated user's personal vote markers whenever uid or ideas list changes
  const ideaIdsKey = useMemo(() => communityIdeas.map((i) => i.id).sort().join(','), [communityIdeas]);
  useEffect(() => {
    if (!user) return;
    const ideaIds = ideaIdsKey ? ideaIdsKey.split(',') : [];
    void fetchUserVotedItems(user.uid, ALL_ARENA_VOTE_IDS, ideaIds).then((res) => {
      setVotedArenaIds(res.votedArenaIds);
      setVotedIdeaIds(res.votedIdeaIds);
    });
  }, [user, ideaIdsKey]);

  const postIdsKey = useMemo(() => communityPosts.map((p) => p.id).sort().join(','), [communityPosts]);
  useEffect(() => {
    if (!user || !postIdsKey) return;
    void fetchUserLikedPosts(user.uid, postIdsKey.split(',')).then((ids) => {
      setLikedPostIds(ids);
    });
  }, [user, postIdsKey]);

  const arenaLots: ArenaTrackLot[] = useMemo(() => {
    return ARENA_CATALOG_LOTS.map((base) => {
      const live = liveLotsByNumber[base.ventureNumber];
      if (!live) return base;
      return {
        ...base,
        currentBid: live.currentBid,
        holderId: live.holderId,
        holderName: live.holderName,
        holderHandle: live.holderHandle,
        isUserHolder: Boolean(user && live.holderId === user.uid),
        shieldUntilMs: live.shieldUntilMs > 0 ? live.shieldUntilMs : null,
        bidsCount: live.bidsCount,
        stealsCount: live.stealsCount,
      };
    });
  }, [liveLotsByNumber, user]);

  // Global Cmd/Ctrl+K quick command palette shortcut
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Read shareable ?venture=XX deep link on initial load
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const ventureParam = Number(params.get('venture'));
      if (Number.isInteger(ventureParam) && ventureParam >= 1 && ventureParam <= 67) {
        const match = VENTURE_BY_NUMBER.get(ventureParam);
        if (match) {
          if (isVentureUnlocked(subscriptionTier, match.number, bonusUnlocked)) {
            setSelectedVenture(match);
          } else {
            setPaywallVentureNum(match.number);
            setPaywallFeature('all-ventures');
          }
        }
      }
    } catch {
      // Ignore malformed query strings
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const [routeTransitioning, setRouteTransitioning] = useState(false);
  const routeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (routeTimerRef.current !== null) window.clearTimeout(routeTimerRef.current);
    };
  }, []);

  const triggerRouteProgress = useCallback(() => {
    setRouteTransitioning(true);
    if (routeTimerRef.current !== null) window.clearTimeout(routeTimerRef.current);
    routeTimerRef.current = window.setTimeout(() => {
      setRouteTransitioning(false);
    }, 280);
  }, []);

  const navigate = useCallback(
    (view: ViewId) => {
      if (view === 'ventures') {
        setInitialDivision('all');
      }
      if (view !== activeView) {
        triggerRouteProgress();
      }
      setActiveView(view);
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    },
    [activeView, triggerRouteProgress]
  );

  const handleJumpToDivision = useCallback(
    (div: DivisionId) => {
      setInitialDivision(div);
      triggerRouteProgress();
      setActiveView('ventures');
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    },
    [triggerRouteProgress]
  );

  const handleSignIn = async () => {
    setIsLoggingIn(true);
    setAuthNotice(null);
    try {
      const res = await googleSignIn();
      setUser(res.user);
      setFormsConnected(Boolean(res.accessToken ?? getAccessToken()));
      setAuthNoticeTone('success');
      setAuthNotice(`Signed in as ${res.user.displayName || res.user.email || 'Google account'}.`);
      window.setTimeout(() => {
        setAuthNotice((prev) => (prev && prev.startsWith('Signed in as ') ? null : prev));
      }, 3500);
      try {
        const list = await fetchUserVentureStates(res.user.uid);
        const map: Record<number, StoredVentureState> = {};
        for (const item of list) {
          map[item.ventureNumber] = item;
        }
        setUserStates(map);
      } catch {
        // Keep local states if initial cloud fetch encounters a transient error
      }
    } catch (err) {
      setAuthNoticeTone('error');
      setAuthNotice(formatAuthError(err, window.location.hostname));
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleConnectGoogleForms = async () => {
    setIsConnectingForms(true);
    setAuthNotice(null);
    try {
      const res = await connectGoogleForms();
      setUser(res.user);
      setFormsConnected(Boolean(res.accessToken));
      if (res.accessToken) {
        setAuthNoticeTone('success');
        setAuthNotice('Google Forms access connected for this session.');
      } else {
        setAuthNoticeTone('error');
        setAuthNotice('Google Forms permission was not returned. Try clicking Connect Google Forms again.');
      }
    } catch (err) {
      setAuthNoticeTone('error');
      setAuthNotice(formatAuthError(err, window.location.hostname));
    } finally {
      setIsConnectingForms(false);
    }
  };

  const handleSignOut = async () => {
    await signOutUser();
    setUser(null);
    setFormsConnected(false);
    setAuthNotice(null);
  };

  const handleSaveVentureState = async (payload: Omit<StoredVentureState, 'id'>) => {
    const existed = Boolean(userStates[payload.ventureNumber]);
    const nextEntry: StoredVentureState = {
      id: `v${payload.ventureNumber}`,
      ...payload,
    };

    setUserStates((prev) => {
      const next = { ...prev, [payload.ventureNumber]: nextEntry };
      try {
        localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage quota errors
      }
      return next;
    });

    if (user) {
      await saveUserVentureState(user.uid, payload, existed);
      const v = VENTURE_BY_NUMBER.get(payload.ventureNumber);
      void logUserActivity(user.uid, {
        area: 'ventures',
        action: 'Updated venture allocation',
        detail: `#${String(payload.ventureNumber).padStart(2, '0')} ${v?.title ?? ''} → $${payload.allocatedMillions.toLocaleString('en-US')}M · ${payload.status} · ${payload.convictionScore}% conviction`,
      }).catch(() => {
        // Non-blocking audit write
      });
    }
  };

  const handleResetLocalStates = useCallback(() => {
    setUserStates({});
    try {
      localStorage.removeItem(LOCAL_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  }, []);

  const handleTriggerPaywall = useCallback((feature: FeatureKey, ventureNumber?: number) => {
    setPaywallVentureNum(ventureNumber);
    setPaywallFeature(feature);
  }, []);

  const handleIncrementAiPrompt = useCallback(() => {
    setAiPromptsUsed((prev) => {
      const next = prev + 1;
      try {
        localStorage.setItem(AI_PROMPTS_USED_KEY, String(next));
      } catch {
        // Ignore storage error
      }
      return next;
    });
  }, []);

  const handleShareReferral = useCallback(
    async (ventureNumber?: number) => {
      const code = generateReferralCode(user?.email?.split('@')[0] || 'founder');
      const url = `${window.location.origin}/?ref=${encodeURIComponent(code)}${
        ventureNumber ? `&venture=${ventureNumber}` : ''
      }`;
      try {
        await navigator.clipboard.writeText(url);
      } catch {
        // Ignore clipboard denial in restricted environments
      }
      setReferralCopied(true);
      window.setTimeout(() => setReferralCopied(false), 3000);

      // Award 1 bonus track unlock on first free share
      const candidate = ventureNumber ?? paywallVentureNum;
      if (subscriptionTier === 'free' && bonusUnlocked.length === 0 && candidate && candidate > 6) {
        setBonusUnlocked([candidate]);
        try {
          localStorage.setItem(BONUS_UNLOCKED_KEY, JSON.stringify([candidate]));
        } catch {
          // Ignore storage error
        }
      }
    },
    [user, paywallVentureNum, subscriptionTier, bonusUnlocked.length]
  );

  const handleExportCsv = useCallback(() => {
    if (!canAccessFeature(subscriptionTier, 'exports')) {
      handleTriggerPaywall('exports');
      return;
    }
    const enriched = ALL_VENTURES.map((v) => {
      const ov = userStates[v.number];
      return {
        number: v.number,
        title: v.title,
        division: v.division,
        tamBillions: v.tamBillions,
        allocatedMillions: ov?.allocatedMillions ?? v.allocatedMillions,
        convictionScore: ov?.convictionScore ?? v.convictionScore,
        status: ov?.status ?? v.status,
        summary: v.summary,
      };
    });
    const csv = buildPortfolioCsv(enriched);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'meridian-startup-library.csv';
    a.click();
    URL.revokeObjectURL(url);
  }, [userStates, subscriptionTier, handleTriggerPaywall]);

  const handleExportHtml = useCallback(() => {
    if (!canAccessFeature(subscriptionTier, 'exports')) {
      handleTriggerPaywall('exports');
      return;
    }
    const enriched = ALL_VENTURES.map((v) => {
      const ov = userStates[v.number];
      return {
        ...v,
        status: ov?.status ?? v.status,
        allocatedMillions: ov?.allocatedMillions ?? v.allocatedMillions,
        convictionScore: ov?.convictionScore ?? v.convictionScore,
      };
    });
    const html = buildStandalonePreviewHtml(enriched);
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'meridian-startup-library-preview.html';
    a.click();
    URL.revokeObjectURL(url);
  }, [userStates, subscriptionTier, handleTriggerPaywall]);

  const handleOpenCheckout = useCallback((plan: PlanTierId, cycle: BillingCycle, seats: number) => {
    setCheckoutConfig({ plan, cycle, seats });
    setCheckoutOpen(true);
  }, []);

  const handleConfirmPlan = useCallback(
    async (selection: {
      planTier: PlanTierId;
      billingCycle: BillingCycle;
      seatCount: number;
      orgName: string;
      workEmail: string;
      paymentMethod: string;
      orderRef?: string;
    }) => {
      setPreselectedPlan(selection.planTier);
      setSubscriptionTier(selection.planTier);
      try {
        localStorage.setItem(SUBSCRIPTION_TIER_KEY, selection.planTier);
      } catch {
        // Ignore storage errors
      }
      if (user) {
        const existing = await fetchWorkspaceSettings(user.uid);
        const nextSettings = {
          orgName: selection.orgName || existing?.orgName || 'Meridian Workspace',
          orgSlug: sanitizeOrgSlug(selection.orgName || existing?.orgSlug || 'meridian-org'),
          planTier: selection.planTier,
          billingCycle: selection.billingCycle,
          seatCount: selection.seatCount,
          defaultModel: existing?.defaultModel ?? 'thinking',
          focusDivision: existing?.focusDivision ?? 'all',
        };
        await saveWorkspaceSettings(user.uid, nextSettings, Boolean(existing));
        void logUserActivity(user.uid, {
          area: 'settings',
          action: selection.orderRef ? 'Saved plan quote' : 'Updated workspace plan',
          detail: `${selection.orderRef ? `${selection.orderRef} · ` : ''}${selection.planTier} (${selection.billingCycle}, ${selection.seatCount} seats · ${selection.paymentMethod})`,
        }).catch(() => {
          // Non-blocking audit write
        });
        setSettingsVersion((v) => v + 1);
      } else {
        try {
          localStorage.setItem(PENDING_PLAN_STORAGE_KEY, JSON.stringify(selection));
        } catch {
          // Ignore storage quota errors
        }
      }
    },
    [user]
  );

  const handleRevertToFree = useCallback(() => {
    setSubscriptionTier('free');
    setPreselectedPlan(undefined);
    setArenaCredits(FREE_PREVIEW_CREDITS);
    setFreeBidsUsed(0);
    try {
      localStorage.setItem(SUBSCRIPTION_TIER_KEY, 'free');
      localStorage.setItem(ARENA_CREDITS_KEY, String(FREE_PREVIEW_CREDITS));
      localStorage.setItem(ARENA_FREE_BIDS_KEY, '0');
    } catch {
      // Ignore storage error
    }
    if (user) {
      void fetchWorkspaceSettings(user.uid)
        .then((existing) => {
          if (!existing) return;
          return saveWorkspaceSettings(user.uid, { ...existing, planTier: 'free' }, true);
        })
        .then(() => setSettingsVersion((v) => v + 1))
        .catch(() => {
          // Ignore transient write errors
        });
    }
  }, [user]);

  const pushProfileSync = useCallback(
    async (overrides?: {
      credits?: number;
      stealsWon?: number;
      tier?: SubscriptionTier;
      deltaTracks?: number;
      deltaPortfolio?: number;
      deltaIdeas?: number;
      deltaVotes?: number;
      streakDays?: number;
      longestStreak?: number;
      lastCheckInDay?: string | null;
    }) => {
      if (!user) return;
      const effectiveTier = overrides?.tier ?? subscriptionTier;
      const heldLots = arenaLots.filter((l) => l.isUserHolder);
      const tracksHeld = Math.max(0, heldLots.length + (overrides?.deltaTracks ?? 0));
      const portfolioValue = Math.max(
        0,
        heldLots.reduce((sum, l) => sum + l.currentBid, 0) + (overrides?.deltaPortfolio ?? 0)
      );
      const mySteals = Math.max(0, overrides?.stealsWon ?? stealsWon);
      const myIdeas = Math.max(
        0,
        communityIdeas.filter((i) => i.authorId === user.uid).length + (overrides?.deltaIdeas ?? 0)
      );
      const myVotes = Math.max(0, votedArenaIds.length + (overrides?.deltaVotes ?? 0));
      const nextStreak = overrides?.streakDays ?? streakDays;
      const nextLongest = overrides?.longestStreak ?? longestStreak;
      const nextDay = overrides?.lastCheckInDay ?? lastCheckInDay ?? undefined;
      const weeklyPoints = tracksHeld * 140 + mySteals * 220 + myIdeas * 150 + myVotes * 20 + nextStreak * 25;
      const displayName = user.displayName || user.email?.split('@')[0] || 'Founder';
      const handle = `@${displayName.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 14) || 'founder'}`;
      await syncArenaProfile(user.uid, {
        displayName,
        handle,
        studio: 'Meridian Workspace',
        tierLabel: getTierDisplayLabel(effectiveTier) as ArenaCompetitor['tierLabel'],
        credits: Math.max(0, overrides?.credits ?? arenaCredits),
        tracksHeld,
        portfolioValue,
        stealsWon: mySteals,
        ideasSubmitted: myIdeas,
        weeklyPoints,
        streakDays: nextStreak,
        longestStreak: nextLongest,
        lastCheckInDay: nextDay,
      }).catch(() => {
        // Non-blocking profile refresh
      });
    },
    [
      user,
      subscriptionTier,
      arenaLots,
      stealsWon,
      communityIdeas,
      votedArenaIds.length,
      arenaCredits,
      streakDays,
      longestStreak,
      lastCheckInDay,
    ]
  );

  const handlePlaceBid = useCallback(
    async (ventureNumber: number, amount: number) => {
      if (!user) throw new Error('Sign in with Google to place a live bid.');
      const lot = arenaLots.find((l) => l.ventureNumber === ventureNumber);
      if (!lot) throw new Error('Track not found.');
      const actorName = user.displayName || user.email?.split('@')[0] || 'Founder';
      const handle = `@${actorName.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 14) || 'founder'}`;
      const { nextCredits } = await commitArenaBid({ uid: user.uid, actorName, handle, lot, amount });
      setArenaCredits(nextCredits);
      try {
        localStorage.setItem(ARENA_CREDITS_KEY, String(nextCredits));
      } catch {
        // Ignore storage error
      }
      if (subscriptionTier === 'free') {
        setFreeBidsUsed((prev) => {
          const next = prev + 1;
          try {
            localStorage.setItem(ARENA_FREE_BIDS_KEY, String(next));
          } catch {
            // Ignore storage error
          }
          return next;
        });
      }
    },
    [user, arenaLots, subscriptionTier]
  );

  const handleStealTrack = useCallback(
    async (ventureNumber: number, amount: number) => {
      if (!user) throw new Error('Sign in with Google to steal a track.');
      const lot = arenaLots.find((l) => l.ventureNumber === ventureNumber);
      if (!lot) throw new Error('Track not found.');
      const actorName = user.displayName || user.email?.split('@')[0] || 'Founder';
      const handle = `@${actorName.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 14) || 'founder'}`;
      const { nextCredits, nextSteals } = await commitArenaSteal({ uid: user.uid, actorName, handle, lot, amount });
      setArenaCredits(nextCredits);
      setStealsWon(nextSteals);
      try {
        localStorage.setItem(ARENA_CREDITS_KEY, String(nextCredits));
      } catch {
        // Ignore storage error
      }
    },
    [user, arenaLots]
  );

  const handleShieldTrack = useCallback(
    async (ventureNumber: number) => {
      if (!user) throw new Error('Sign in with Google to shield a track.');
      const lot = arenaLots.find((l) => l.ventureNumber === ventureNumber);
      if (!lot) throw new Error('Track not found.');
      const actorName = user.displayName || user.email?.split('@')[0] || 'Founder';
      const { nextCredits } = await commitArenaShield({
        uid: user.uid,
        actorName,
        lot,
        shieldUntilMs: Date.now() + SHIELD_DURATION_MS,
        costFc: SHIELD_COST_FC,
      });
      setArenaCredits(nextCredits);
      try {
        localStorage.setItem(ARENA_CREDITS_KEY, String(nextCredits));
      } catch {
        // Ignore storage error
      }
    },
    [user, arenaLots]
  );

  const handleToggleArenaUpvote = useCallback(
    async (id: string, title: string) => {
      if (!user) throw new Error('Sign in with Google to upvote.');
      const currentlyVoted = votedArenaIds.includes(id);
      const actorName = user.displayName || user.email?.split('@')[0] || 'Founder';
      await toggleArenaItemUpvote({ uid: user.uid, actorName, itemId: id, title, currentlyVoted });
      setVotedArenaIds((prev) =>
        currentlyVoted ? prev.filter((item) => item !== id) : [...prev, id]
      );
      await pushProfileSync({ deltaVotes: currentlyVoted ? -1 : 1 });
    },
    [user, votedArenaIds, pushProfileSync]
  );

  const handleToggleIdeaUpvote = useCallback(
    async (ideaId: string) => {
      if (!user) throw new Error('Sign in with Google to upvote pitches.');
      const currentlyVoted = votedIdeaIds.includes(ideaId);
      await toggleCommunityIdeaUpvote({ uid: user.uid, ideaId, currentlyVoted });
      setVotedIdeaIds((prev) =>
        currentlyVoted ? prev.filter((item) => item !== ideaId) : [...prev, ideaId]
      );
    },
    [user, votedIdeaIds]
  );

  const handleSaveDropAlert = useCallback(
    async (dropId: string, email: string) => {
      if (!user) throw new Error('Sign in with Google to save private drop alerts.');
      await saveUserDropAlert(user.uid, dropId, email);
      setDropAlerts((prev) => ({ ...prev, [dropId]: email }));
    },
    [user]
  );

  const handleRemoveDropAlert = useCallback(
    async (dropId: string) => {
      if (!user) return;
      await removeUserDropAlert(user.uid, dropId);
      setDropAlerts((prev) => {
        const next = { ...prev };
        delete next[dropId];
        return next;
      });
    },
    [user]
  );

  const handleSubmitCommunityIdea = useCallback(
    async (idea: { title: string; division: string; summary: string; tamLabel?: string }) => {
      if (!user) throw new Error('Sign in with Google to publish a pitch.');
      const authorName = user.displayName || user.email?.split('@')[0] || 'Founder';
      await createCommunityIdea({
        uid: user.uid,
        authorName,
        title: idea.title,
        division: idea.division,
        summary: idea.summary,
        tamLabel: idea.tamLabel,
      });
      await pushProfileSync({ deltaIdeas: 1 });
    },
    [user, pushProfileSync]
  );

  const handleClaimDailyStreak = useCallback(async () => {
    if (!user) return null;
    const actorName = user.displayName || user.email?.split('@')[0] || 'Founder';
    const handle = `@${actorName.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 14) || 'founder'}`;
    const res = await claimDailyStreakAtomic({
      uid: user.uid,
      actorName,
      handle,
      computeNext: (state) => computeStreakUpdate(state),
    });
    if (res.alreadyCheckedIn) return null;
    setStreakDays(res.nextStreakDays);
    setLongestStreak(res.nextLongestStreak);
    setLastCheckInDay(res.lastCheckInDay);
    setArenaCredits(res.nextCredits);
    try {
      localStorage.setItem(ARENA_CREDITS_KEY, String(res.nextCredits));
    } catch {
      // Ignore storage errors
    }
    return { bonusCredits: res.bonusCredits, nextStreakDays: res.nextStreakDays };
  }, [user]);

  const handleCreateCommunityPost = useCallback(
    async (post: {
      category: CommunityCategory;
      title: string;
      body: string;
      trackCode?: string;
      linkUrl?: string;
    }) => {
      if (!user) throw new Error('Sign in with Google to publish a post.');
      const authorName = user.displayName || user.email?.split('@')[0] || 'Founder';
      const authorHandle = `@${authorName.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 14) || 'founder'}`;
      await createCommunityPost({
        uid: user.uid,
        authorName,
        authorHandle,
        tierLabel: getTierDisplayLabel(subscriptionTier) as CommunityPost['tierLabel'],
        ...post,
      });
    },
    [user, subscriptionTier]
  );

  const handleToggleLikePost = useCallback(
    async (postId: string, currentlyLiked: boolean) => {
      if (!user) return;
      await toggleCommunityPostLike({ uid: user.uid, postId, currentlyLiked });
      setLikedPostIds((prev) =>
        currentlyLiked ? prev.filter((id) => id !== postId) : [...prev, postId]
      );
    },
    [user]
  );

  const handleDeleteCommunityPost = useCallback(async (postId: string) => {
    await deleteCommunityPost(postId);
  }, []);

  const handleScoreIdea = useCallback(
    async (idea: SubmittedCommunityIdea): Promise<{ score: number; verdict: string }> => {
      const res = await fetch('/api/gemini/score-idea', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: idea.title,
          division: idea.division,
          summary: idea.summary,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'Live scoring failed. Please try again.');
      }
      const score = Number(data.score ?? 72);
      const verdict = String(data.verdict ?? '');
      if (user && idea.authorId === user.uid) {
        await saveCommunityIdeaAiScore(idea.id, score, verdict).catch(() => {
          // Non-blocking save; score is still shown immediately
        });
      }
      return { score, verdict };
    },
    [user]
  );

  const handleDeleteIdea = useCallback(
    async (ideaId: string) => {
      if (!user) return;
      await deleteCommunityIdea(ideaId);
      await pushProfileSync({ deltaIdeas: -1 });
    },
    [user, pushProfileSync]
  );

  const handleToggleWatchlist = useCallback((num: number) => {
    setWatchlist((prev) => {
      const next = prev.includes(num) ? prev.filter((id) => id !== num) : [...prev, num];
      try {
        localStorage.setItem(WATCHLIST_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage error
      }
      return next;
    });
  }, []);

  const handleSubmitDemoRequest = useCallback((req: DemoRequestInput) => {
    setDemoRequests((prev) => {
      const next = [req, ...prev].slice(0, 50);
      try {
        localStorage.setItem(DEMO_REQUESTS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage error
      }
      return next;
    });
  }, []);

  const handleDismissDemoRequest = useCallback((leadId: string) => {
    setDemoRequests((prev) => {
      const next = prev.filter((item) => item.id !== leadId);
      try {
        localStorage.setItem(DEMO_REQUESTS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage error
      }
      return next;
    });
  }, []);

  const handleTrackInCrm = useCallback(
    async (venture: VentureIdea) => {
      if (!user) {
        setSelectedVenture(null);
        setWorkspaceSection('crm');
        setActiveView('workspace');
        window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
        return;
      }
      const ov = userStates[venture.number];
      await createUserDeal(user.uid, {
        company: `${venture.title} Opportunity`,
        contactName: 'Track Lead',
        ventureNumber: venture.number,
        stage: 'prospect',
        valueMillions: ov?.allocatedMillions ?? venture.allocatedMillions,
        notes: venture.summary,
      });
      await logUserActivity(user.uid, {
        area: 'crm',
        action: 'Tracked startup idea in CRM',
        detail: `#${String(venture.number).padStart(2, '0')} ${venture.title}`,
      });
    },
    [user, userStates]
  );

  const scrollToOverviewSection = useCallback((sectionId: string) => {
    setActiveView('overview');
    window.setTimeout(() => {
      document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
    }, 80);
  }, []);

  return (
    <CelebrationProvider>
      <ErrorBoundary>
        <div className="relative min-h-screen bg-[#FAF9F7] dark:bg-[#0B0D12] text-[#111318] flex flex-col">
          {/* Site-wide Real Architectural Background Texture + Interactive Ambient Particles */}
          <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
            <img
              src="/src/assets/images/meridian_ambient_backdrop_1798392725265.jpg"
              alt=""
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover object-center opacity-[0.20] dark:opacity-[0.17] scale-[1.02]"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-[#FAF9F7]/68 via-[#FAF9F7]/80 to-[#F6F5F2]/90 dark:from-[#0B0D12]/76 dark:via-[#0B0D12]/84 dark:to-[#0B0D12]/92" />
            <ParticleField variant="ambient" isDark={isDark} className="w-full h-full opacity-90" />
          </div>
          <div className="relative z-10 flex flex-col min-h-screen">
          <ScrollProgressBar />
          <RouteProgressIndicator active={routeTransitioning} />
          {/* Strict 3-zone Top Bar Contract */}
        <header className="sticky top-0 z-30 h-16 border-b border-[#E5E7EB]/90 bg-white/88 backdrop-blur-md">
          <div className="max-w-[1360px] mx-auto h-full px-5 sm:px-6 flex items-center justify-between gap-8">
            {/* Zone 1: Single text wordmark */}
            <button
              type="button"
              onClick={() => navigate('overview')}
              className="text-lg font-bold tracking-tight text-[#111318] whitespace-nowrap shrink-0 font-display"
            >
              Meridian
            </button>

            {/* Zone 2: 5 clean single-line navigation links */}
            <nav
              aria-label="Primary navigation"
              className="hidden md:flex items-center gap-7 text-sm font-medium"
            >
              {NAV_ITEMS.map((item) => {
                const active = activeView === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigate(item.id)}
                    className={`relative py-1 transition-colors whitespace-nowrap shrink-0 ${
                      active ? 'text-[#111318]' : 'text-[#5B616E] hover:text-[#111318]'
                    }`}
                  >
                    {item.label}
                    {active && (
                      <motion.span
                        layoutId="nav-underline"
                        className="absolute left-0 right-0 -bottom-[21px] h-[2px] bg-[#F26522]"
                        transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                      />
                    )}
                  </button>
                );
              })}
            </nav>

            {/* Zone 3: Theme Toggle + 1 primary action */}
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={toggleTheme}
                aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
                title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
                className="h-9 w-9 rounded-lg border border-[#E5E7EB] bg-white hover:border-[#D1D5DB] text-[#4B5563] hover:text-[#111318] inline-flex items-center justify-center transition-colors shrink-0"
              >
                {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
              {user ? (
                <button
                  type="button"
                  onClick={() => navigate('workspace')}
                  className="px-4 py-2 text-xs font-semibold text-[#111318] bg-[#F3F4F6] border border-[#E5E7EB] hover:bg-[#E5E7EB] rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  Open Workspace
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => void handleSignIn()}
                  disabled={isLoggingIn}
                  className="btn-shimmer px-4 py-2 text-xs font-semibold text-white bg-[#F26522] hover:bg-[#DC5416] disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  {isLoggingIn ? 'Connecting...' : 'Sign in with Google'}
                </button>
              )}
            </div>
          </div>
        </header>

        {/* Mobile navigation strip */}
        <nav
          aria-label="Mobile navigation"
          className="md:hidden grid grid-cols-5 gap-1 px-2.5 py-2 border-b border-[#E5E7EB] bg-[#F6F7F9]"
        >
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => navigate(item.id)}
              className={`px-1 py-1.5 rounded-md text-[11px] font-medium text-center whitespace-nowrap transition-colors ${
                activeView === item.id
                  ? 'bg-[#F26522] text-white'
                  : 'text-[#4B5563] hover:text-[#111318]'
              }`}
            >
              {item.mobileLabel}
            </button>
          ))}
        </nav>

        {/* Global sign-in / OAuth status banner (visible on every view, including Overview) */}
        {authNotice && (
          <div
            role={authNoticeTone === 'error' ? 'alert' : 'status'}
            className={`border-b px-5 py-2.5 text-xs ${
              authNoticeTone === 'error'
                ? 'border-red-200 bg-red-50 text-red-900'
                : 'border-emerald-200 bg-emerald-50 text-emerald-900'
            }`}
          >
            <div className="max-w-[1360px] mx-auto flex items-center justify-between gap-4">
              <span className="leading-snug">{authNotice}</span>
              <button
                type="button"
                onClick={() => setAuthNotice(null)}
                aria-label="Dismiss notification"
                className="font-medium underline underline-offset-2 shrink-0 hover:opacity-75"
              >
                Dismiss
              </button>
            </div>
          </div>
        )}

        {/* Main Viewport */}
        <main className="flex-1">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeView}
              initial={{ opacity: 0, y: 10, scale: 0.996 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6, scale: 0.996 }}
              transition={{ duration: 0.24, ease: EASE_FLUID }}
            >
              {activeView === 'overview' && (
                <OverviewDeck
                  userStates={userStates}
                  isAuthenticated={Boolean(user)}
                  tier={subscriptionTier}
                  arenaLots={arenaLots}
                  arenaProfiles={arenaProfiles}
                  streakDays={streakDays}
                  lastCheckInDay={lastCheckInDay}
                  communityPosts={communityPosts}
                  onNavigate={navigate}
                  onOpenArenaTab={(tab) => {
                    setArenaInitialTab(tab);
                    navigate('arena');
                  }}
                  onOpenPulseTab={(tab) => {
                    setPulseInitialTab(tab);
                    navigate('pulse');
                  }}
                  onJumpToDivision={handleJumpToDivision}
                  onOpenVenture={(v) => {
                    if (isVentureUnlocked(subscriptionTier, v.number, bonusUnlocked)) {
                      setSelectedVenture(v);
                    } else {
                      handleTriggerPaywall('all-ventures', v.number);
                    }
                  }}
                  onOpenCheckout={handleOpenCheckout}
                  onTriggerPaywall={handleTriggerPaywall}
                  onShareReferral={handleShareReferral}
                  referralCopied={referralCopied}
                  onSubmitDemoRequest={handleSubmitDemoRequest}
                  onOpenCommandPalette={() => setCommandOpen(true)}
                  onExportCsv={handleExportCsv}
                />
              )}
              {activeView === 'arena' && (
                <ArenaView
                  initialTab={arenaInitialTab}
                  tier={subscriptionTier}
                  isAuthenticated={Boolean(user)}
                  currentUserId={user?.uid ?? null}
                  userEmail={user?.email ?? null}
                  userName={user?.displayName || user?.email?.split('@')[0] || null}
                  lots={arenaLots}
                  profiles={arenaProfiles}
                  credits={arenaCredits}
                  freeBidsUsed={freeBidsUsed}
                  stealsWon={stealsWon}
                  activity={arenaActivity}
                  voteCounts={voteCounts}
                  votedArenaIds={votedArenaIds}
                  votedIdeaIds={votedIdeaIds}
                  dropAlerts={dropAlerts}
                  communityIdeas={communityIdeas}
                  streakDays={streakDays}
                  longestStreak={longestStreak}
                  lastCheckInDay={lastCheckInDay}
                  communityPosts={communityPosts}
                  likedPostIds={likedPostIds}
                  onSignIn={handleSignIn}
                  onClaimDailyStreak={handleClaimDailyStreak}
                  onCreatePost={handleCreateCommunityPost}
                  onToggleLikePost={handleToggleLikePost}
                  onDeletePost={handleDeleteCommunityPost}
                  onPlaceBid={handlePlaceBid}
                  onStealTrack={handleStealTrack}
                  onShieldTrack={handleShieldTrack}
                  onToggleArenaUpvote={handleToggleArenaUpvote}
                  onToggleIdeaUpvote={handleToggleIdeaUpvote}
                  onSaveDropAlert={handleSaveDropAlert}
                  onRemoveDropAlert={handleRemoveDropAlert}
                  onSubmitIdea={handleSubmitCommunityIdea}
                  onScoreIdea={handleScoreIdea}
                  onDeleteIdea={handleDeleteIdea}
                  onOpenVentureByNumber={(num) => {
                    const match = VENTURE_BY_NUMBER.get(num);
                    if (!match) return;
                    if (isVentureUnlocked(subscriptionTier, match.number, bonusUnlocked)) {
                      setSelectedVenture(match);
                    } else {
                      handleTriggerPaywall('all-ventures', match.number);
                    }
                  }}
                  onOpenAdvisor={() => navigate('ai')}
                  onTriggerPaywall={handleTriggerPaywall}
                  onOpenUpgrade={() => handleOpenCheckout('starter', 'annual', 3)}
                />
              )}
              {activeView === 'pulse' && (
                <FounderReelsFeed
                  initialTab={pulseInitialTab}
                  isAuthenticated={Boolean(user)}
                  currentUserId={user?.uid ?? null}
                  userName={user?.displayName || user?.email?.split('@')[0] || 'Founder'}
                  userHandle={`@${(user?.displayName || user?.email?.split('@')[0] || 'founder')
                    .toLowerCase()
                    .replace(/[^a-z0-9]/g, '')
                    .slice(0, 14) || 'founder'}`}
                  communityPosts={communityPosts}
                  likedPostIds={likedPostIds}
                  onSignIn={handleSignIn}
                  onCreatePost={handleCreateCommunityPost}
                  onToggleLikePost={handleToggleLikePost}
                  onOpenVenture={(v) => {
                    if (isVentureUnlocked(subscriptionTier, v.number, bonusUnlocked)) {
                      setSelectedVenture(v);
                    } else {
                      handleTriggerPaywall('all-ventures', v.number);
                    }
                  }}
                  onOpenArenaTab={(tab) => {
                    setArenaInitialTab(tab);
                    navigate('arena');
                  }}
                />
              )}
              {activeView === 'ventures' && (
                <VenturesMatrix
                  userStates={userStates}
                  initialDivision={initialDivision}
                  watchlist={watchlist}
                  onToggleWatchlist={handleToggleWatchlist}
                  onOpenVenture={(v) => setSelectedVenture(v)}
                  onOpenCommandPalette={() => setCommandOpen(true)}
                  onResetLocal={handleResetLocalStates}
                  isAuthenticated={Boolean(user)}
                  tier={subscriptionTier}
                  bonusUnlocked={bonusUnlocked}
                  onTriggerPaywall={handleTriggerPaywall}
                />
              )}
              {activeView === 'orbital' && (
                <OrbitalScene
                  tier={subscriptionTier}
                  onTriggerPaywall={handleTriggerPaywall}
                  onOpenVentureByNumber={(num) => {
                    const match = VENTURE_BY_NUMBER.get(num);
                    if (!match) return;
                    if (isVentureUnlocked(subscriptionTier, match.number, bonusUnlocked)) {
                      setSelectedVenture(match);
                    } else {
                      handleTriggerPaywall('all-ventures', match.number);
                    }
                  }}
                />
              )}
              {activeView === 'ai' && (
                <AiConsoleView
                  tier={subscriptionTier}
                  aiPromptsUsed={aiPromptsUsed}
                  onIncrementAiPrompt={handleIncrementAiPrompt}
                  onTriggerPaywall={handleTriggerPaywall}
                />
              )}
              {activeView === 'workspace' && (
                <WorkspaceView
                  user={user}
                  isCheckingAuth={isCheckingAuth}
                  isLoggingIn={isLoggingIn}
                  authNotice={authNotice}
                  formsConnected={formsConnected}
                  isConnectingForms={isConnectingForms}
                  onConnectGoogleForms={handleConnectGoogleForms}
                  onSignIn={handleSignIn}
                  onSignOut={handleSignOut}
                  initialSection={workspaceSection}
                  preselectedPlan={preselectedPlan}
                  settingsVersion={settingsVersion}
                  demoRequests={demoRequests}
                  onDismissDemoRequest={handleDismissDemoRequest}
                  onOpenCheckout={handleOpenCheckout}
                  tier={subscriptionTier}
                  onTriggerPaywall={handleTriggerPaywall}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </main>

        {/* Clean 4-column SaaS Footer */}
        {activeView !== 'orbital' && activeView !== 'pulse' && (
          <footer className="border-t border-[#E5E7EB] bg-[#F6F7F9]/90 backdrop-blur-sm py-14 px-6 text-xs text-[#4B5563]">
            <div className="max-w-[1360px] mx-auto grid grid-cols-2 md:grid-cols-5 gap-8">
              <div className="col-span-2 space-y-3 pr-4">
                <div className="text-lg font-bold tracking-tight text-[#111318] font-display">
                  Meridian
                </div>
                <p className="text-xs text-[#6B7280] leading-relaxed max-w-sm">
                  Official Y Combinator Request-for-Startups tracks and weekly researched ideas organized in one workspace for research, unit economics, intake forms, and CRM pipelines.
                </p>
                <div className="flex flex-wrap gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => handleOpenCheckout('growth', 'annual', 5)}
                    className="btn-shimmer px-3.5 py-2 rounded-lg bg-[#F26522] hover:bg-[#DC5416] text-white font-semibold transition-colors"
                  >
                    Configure Plan
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollToOverviewSection('demo')}
                    className="px-3.5 py-2 rounded-lg border border-[#D1D5DB] bg-white hover:bg-[#ECEEF2] text-[#111318] font-medium transition-colors"
                  >
                    Request Onboarding
                  </button>
                </div>
              </div>

              <div className="space-y-2.5">
                <div className="font-semibold text-[#111318]">Product</div>
                <ul className="space-y-2">
                  <li>
                    <button type="button" onClick={() => navigate('pulse')} className="hover:text-[#111318]">
                      Founder Pulse Feed
                    </button>
                  </li>
                  <li>
                    <button type="button" onClick={() => navigate('arena')} className="hover:text-[#111318]">
                      Arena & Drops
                    </button>
                  </li>
                  <li>
                    <button type="button" onClick={() => navigate('ventures')} className="hover:text-[#111318]">
                      Startup Library
                    </button>
                  </li>
                  <li>
                    <button type="button" onClick={() => navigate('orbital')} className="hover:text-[#111318]">
                      3D Spatial Model
                    </button>
                  </li>
                  <li>
                    <button type="button" onClick={() => navigate('ai')} className="hover:text-[#111318]">
                      Strategy Advisor
                    </button>
                  </li>
                  <li>
                    <button type="button" onClick={() => setCommandOpen(true)} className="hover:text-[#111318]">
                      Quick Jump (⌘K)
                    </button>
                  </li>
                </ul>
              </div>

              <div className="space-y-2.5">
                <div className="font-semibold text-[#111318]">Workspace</div>
                <ul className="space-y-2">
                  <li>
                    <button
                      type="button"
                      onClick={() => {
                        setWorkspaceSection('forms');
                        navigate('workspace');
                      }}
                      className="hover:text-[#111318]"
                    >
                      Google Forms Sync
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => {
                        setWorkspaceSection('crm');
                        navigate('workspace');
                      }}
                      className="hover:text-[#111318]"
                    >
                      CRM Pipeline
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => {
                        setWorkspaceSection('billing');
                        navigate('workspace');
                      }}
                      className="hover:text-[#111318]"
                    >
                      Billing & Usage
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => {
                        setWorkspaceSection('automations');
                        navigate('workspace');
                      }}
                      className="hover:text-[#111318]"
                    >
                      Workflow Rules
                    </button>
                  </li>
                </ul>
              </div>

              <div className="space-y-2.5">
                <div className="font-semibold text-[#111318]">Resources</div>
                <ul className="space-y-2">
                  <li>
                    <button type="button" onClick={() => scrollToOverviewSection('roi')} className="hover:text-[#111318]">
                      ROI Calculator
                    </button>
                  </li>
                  <li>
                    <button type="button" onClick={() => scrollToOverviewSection('plans')} className="hover:text-[#111318]">
                      Plans & Limits
                    </button>
                  </li>
                  <li>
                    <button type="button" onClick={() => scrollToOverviewSection('faq')} className="hover:text-[#111318]">
                      FAQ
                    </button>
                  </li>
                  <li>
                    <button type="button" onClick={handleExportCsv} className="hover:text-[#111318]">
                      Export CSV
                    </button>
                  </li>
                  <li>
                    <button type="button" onClick={handleExportHtml} className="hover:text-[#111318]">
                      Export HTML Preview
                    </button>
                  </li>
                </ul>
              </div>
            </div>
            <div className="max-w-[1360px] mx-auto mt-10 pt-6 border-t border-[#E5E7EB] flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-[#6B7280]">
              <span>Meridian Workspace · Illustrative SaaS blueprint · No live billing connected</span>
              <span>Plan quotes only · Ready for buyer to connect STRIPE_SECRET_KEY</span>
            </div>
          </footer>
        )}

        {/* Global Command Palette (Cmd/Ctrl+K) */}
        <CommandPalette
          open={commandOpen}
          onClose={() => setCommandOpen(false)}
          onNavigate={navigate}
          onOpenVenture={(v) => {
            if (isVentureUnlocked(subscriptionTier, v.number, bonusUnlocked)) {
              setSelectedVenture(v);
            } else {
              handleTriggerPaywall('all-ventures', v.number);
            }
          }}
          onExportCsv={handleExportCsv}
          onExportHtml={handleExportHtml}
        />

        {/* Slide-over interactive Venture Drawer */}
        <VentureDrawer
          venture={selectedVenture}
          storedState={selectedVenture ? userStates[selectedVenture.number] : undefined}
          isAuthenticated={Boolean(user)}
          isShortlisted={selectedVenture ? watchlist.includes(selectedVenture.number) : false}
          onToggleWatchlist={handleToggleWatchlist}
          onTrackInCrm={handleTrackInCrm}
          onClose={() => setSelectedVenture(null)}
          onSelectVenture={(num) => {
            const next = VENTURE_BY_NUMBER.get(num);
            if (!next) return;
            if (isVentureUnlocked(subscriptionTier, next.number, bonusUnlocked)) {
              setSelectedVenture(next);
            } else {
              handleTriggerPaywall('all-ventures', next.number);
            }
          }}
          onSaveState={handleSaveVentureState}
          tier={subscriptionTier}
          onTriggerPaywall={handleTriggerPaywall}
        />

        {/* Contextual Upgrade Paywall Modal */}
        <PaywallModal
          feature={paywallFeature}
          onClose={() => setPaywallFeature(null)}
          onSelectPlan={(plan) => handleOpenCheckout(plan, 'annual', plan === 'growth' ? 5 : 3)}
          onShareReferral={async () => {
            await handleShareReferral(paywallVentureNum);
          }}
          referralCopied={referralCopied}
          bonusTrackAvailable={subscriptionTier === 'free' && bonusUnlocked.length === 0}
        />

        {/* Global Plan Configurator & Preview Checkout Modal */}
        <CheckoutModal
          open={checkoutOpen}
          initialPlan={checkoutConfig.plan}
          initialCycle={checkoutConfig.cycle}
          initialSeats={checkoutConfig.seats}
          userEmail={user?.email}
          isAuthenticated={Boolean(user)}
          currentTier={subscriptionTier}
          onClose={() => setCheckoutOpen(false)}
          onConfirmPlan={handleConfirmPlan}
          onRevertToFree={handleRevertToFree}
          onSignIn={async () => {
            setCheckoutOpen(false);
            await handleSignIn();
          }}
        />

        {/* Global Floating Interactive Kip Tour Guide */}
        {activeView !== 'pulse' && (
          <KipTourGuide
            activeView={activeView}
            tier={subscriptionTier}
            onNavigateView={(view, sectionId) => {
              if (sectionId && view === 'overview') {
                scrollToOverviewSection(sectionId);
              } else {
                navigate(view);
              }
            }}
            onOpenUpgrade={() => handleOpenCheckout('starter', 'annual', 3)}
          />
        )}
        </div>
      </div>
      </ErrorBoundary>
    </CelebrationProvider>
  );
}
