import { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowRight,
  ArrowUp,
  Bell,
  Check,
  Clock,
  Flame,
  Gavel,
  Gauge,
  Loader2,
  Lock,
  Plus,
  Share2,
  Shield,
  Trash2,
  Trophy,
  Users,
  Zap,
} from 'lucide-react';
import {
  ARENA_BANNER_URL,
  KIP_MASCOT_URL,
  ROADMAP_UPDATES,
  WEEKLY_DROPS,
  WEEKLY_DROP_URL,
} from '../data/arena';
import {
  FREE_BID_LIMIT,
  SHIELD_COST_FC,
  SHIELD_DURATION_MS,
  computeLeaderboard,
  computeNextMinBid,
  computeStealPrice,
  computeWeeklyDropCountdown,
  formatCredits,
  formatRelativeTime,
  isLotShielded,
  validateBidAction,
  type ArenaActivityItem,
  type ArenaCompetitor,
  type ArenaTrackLot,
  type LeaderboardSort,
  type SubmittedCommunityIdea,
  type WeeklyIdeaDrop,
} from '../utils/arena';
import {
  canAccessFeature,
  getTierDisplayLabel,
  hasTierAccess,
  type FeatureKey,
  type SubscriptionTier,
} from '../utils/entitlements';
import { DropDossierDrawer } from './DropDossierDrawer';
import { CommunityTab } from './CommunityTab';
import { ShareRankModal } from './ShareRankModal';
import { ParticleField, useCelebration } from './ParticleField';
import { CardGridSkeleton } from './PageSkeleton';
import { SPRING_TACTILE } from './MotionPrimitives';
import type { CommunityCategory, CommunityPost } from '../utils/community';

export type ArenaTab = 'auctions' | 'drops' | 'leaderboard' | 'community';

interface Props {
  initialTab?: ArenaTab;
  tier: SubscriptionTier;
  isAuthenticated: boolean;
  currentUserId?: string | null;
  userEmail?: string | null;
  userName?: string | null;
  lots: ArenaTrackLot[];
  profiles: ArenaCompetitor[];
  credits: number;
  freeBidsUsed: number;
  stealsWon: number;
  activity: ArenaActivityItem[];
  voteCounts: Record<string, number>;
  votedArenaIds: string[];
  votedIdeaIds: string[];
  dropAlerts: Record<string, string>;
  communityIdeas: SubmittedCommunityIdea[];
  streakDays: number;
  longestStreak: number;
  lastCheckInDay: string | null;
  communityPosts: CommunityPost[];
  likedPostIds: string[];
  onSignIn: () => Promise<void> | void;
  onClaimDailyStreak: () => Promise<{ bonusCredits: number; nextStreakDays: number } | null>;
  onCreatePost: (post: {
    category: CommunityCategory;
    title: string;
    body: string;
    trackCode?: string;
    linkUrl?: string;
  }) => Promise<void>;
  onToggleLikePost: (postId: string, currentlyLiked: boolean) => Promise<void>;
  onDeletePost: (postId: string) => Promise<void>;
  onPlaceBid: (ventureNumber: number, amount: number) => Promise<void>;
  onStealTrack: (ventureNumber: number, amount: number) => Promise<void>;
  onShieldTrack: (ventureNumber: number) => Promise<void>;
  onToggleArenaUpvote: (id: string, title: string) => Promise<void>;
  onToggleIdeaUpvote: (id: string) => Promise<void>;
  onSaveDropAlert: (dropId: string, email: string) => Promise<void>;
  onRemoveDropAlert: (dropId: string) => Promise<void>;
  onSubmitIdea: (idea: {
    title: string;
    division: string;
    summary: string;
    tamLabel?: string;
  }) => Promise<void>;
  onScoreIdea: (idea: SubmittedCommunityIdea) => Promise<{ score: number; verdict: string }>;
  onDeleteIdea: (ideaId: string) => Promise<void>;
  onOpenVentureByNumber: (num: number) => void;
  onOpenAdvisor: () => void;
  onTriggerPaywall: (feature: FeatureKey, ventureNumber?: number) => void;
  onOpenUpgrade: () => void;
}

const DIVISION_CHOICES = [
  'Core AI Infrastructure & Agents',
  'Space, Compute & Hardware',
  'Defense, Civic & Industrial OS',
  'Finance, Capital & SaaS',
  'Science, Medicine & Agriculture',
  'Consumer, Education & Comms',
];

export function ArenaView({
  initialTab,
  tier,
  isAuthenticated,
  currentUserId,
  userEmail,
  userName,
  lots,
  profiles,
  credits,
  freeBidsUsed,
  stealsWon,
  activity,
  voteCounts,
  votedArenaIds,
  votedIdeaIds,
  dropAlerts,
  communityIdeas,
  streakDays,
  longestStreak,
  lastCheckInDay,
  communityPosts,
  likedPostIds,
  onSignIn,
  onClaimDailyStreak,
  onCreatePost,
  onToggleLikePost,
  onDeletePost,
  onPlaceBid,
  onStealTrack,
  onShieldTrack,
  onToggleArenaUpvote,
  onToggleIdeaUpvote,
  onSaveDropAlert,
  onRemoveDropAlert,
  onSubmitIdea,
  onScoreIdea,
  onDeleteIdea,
  onOpenVentureByNumber,
  onOpenAdvisor,
  onTriggerPaywall,
  onOpenUpgrade,
}: Props) {
  const { burst } = useCelebration();
  const [activeTab, setActiveTab] = useState<ArenaTab>(initialTab ?? 'auctions');
  useEffect(() => {
    if (initialTab) setActiveTab(initialTab);
  }, [initialTab]);
  const [shareOpen, setShareOpen] = useState(false);
  const [lotFilter, setLotFilter] = useState<'all' | 'open' | 'mine' | 'unshielded'>('all');
  const [leaderSort, setLeaderSort] = useState<LeaderboardSort>('portfolio');
  const [feedback, setFeedback] = useState<{ tone: 'success' | 'error'; message: string } | null>(null);
  const [countdown, setCountdown] = useState(() => computeWeeklyDropCountdown());
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [activeDrop, setActiveDrop] = useState<WeeklyIdeaDrop | null>(null);
  const [dropEmail, setDropEmail] = useState(userEmail ?? '');
  const [ideaScoresLocal, setIdeaScoresLocal] = useState<Record<string, { score: number; verdict: string }>>({});

  // Submit new startup idea form state
  const [showSubmitForm, setShowSubmitForm] = useState(false);
  const [ideaTitle, setIdeaTitle] = useState('');
  const [ideaDivision, setIdeaDivision] = useState(DIVISION_CHOICES[0]);
  const [ideaTam, setIdeaTam] = useState('');
  const [ideaSummary, setIdeaSummary] = useState('');
  const [ideaError, setIdeaError] = useState<string | null>(null);

  useEffect(() => {
    if (userEmail && !dropEmail) setDropEmail(userEmail);
  }, [userEmail, dropEmail]);

  useEffect(() => {
    const id = window.setInterval(() => {
      setCountdown(computeWeeklyDropCountdown());
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  const flashFeedback = (tone: 'success' | 'error', message: string) => {
    setFeedback({ tone, message });
    window.setTimeout(() => {
      setFeedback((prev) => (prev?.message === message ? null : prev));
    }, 4200);
  };

  const canSteal = canAccessFeature(tier, 'arena-steals');
  const canShield = canAccessFeature(tier, 'arena-shields');
  const canSubmitIdea = canAccessFeature(tier, 'arena-submit-idea');
  const canViewFullLeaderboard = canAccessFeature(tier, 'arena-leaderboard');
  const canViewArchive = canAccessFeature(tier, 'weekly-archive');

  const userHeldLots = useMemo(() => lots.filter((l) => l.isUserHolder), [lots]);
  const userPortfolioValue = useMemo(
    () => userHeldLots.reduce((sum, l) => sum + l.currentBid, 0),
    [userHeldLots]
  );

  const userIdeasCount = useMemo(
    () =>
      currentUserId
        ? communityIdeas.filter((idea) => idea.authorId === currentUserId).length
        : 0,
    [communityIdeas, currentUserId]
  );

  const userWeeklyPoints = useMemo(
    () =>
      userHeldLots.length * 140 +
      stealsWon * 220 +
      userIdeasCount * 150 +
      votedArenaIds.length * 20,
    [userHeldLots.length, stealsWon, userIdeasCount, votedArenaIds.length]
  );

  const leaderboard = useMemo(
    () =>
      computeLeaderboard(
        profiles,
        isAuthenticated && currentUserId
          ? {
              id: currentUserId,
              name: userName?.trim() || 'Founder',
              handle: `@${(userName?.trim() || 'founder').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 14) || 'founder'}`,
              studio: 'Your Workspace',
              tracksHeld: userHeldLots.length,
              portfolioValue: userPortfolioValue,
              stealsWon,
              ideasSubmitted: userIdeasCount,
              weeklyPoints: userWeeklyPoints,
              tierLabel: getTierDisplayLabel(tier) as
                | 'Starter'
                | 'Growth'
                | 'Enterprise'
                | 'Free Preview',
            }
          : null,
        leaderSort
      ),
    [
      profiles,
      isAuthenticated,
      currentUserId,
      userName,
      userHeldLots.length,
      userPortfolioValue,
      stealsWon,
      userIdeasCount,
      userWeeklyPoints,
      tier,
      leaderSort,
    ]
  );

  const currentUserEntry = leaderboard.find((e) => e.isCurrentUser);

  const visibleLots = useMemo(() => {
    return lots.filter((l) => {
      if (lotFilter === 'open') return l.ventureNumber <= 6;
      if (lotFilter === 'mine') return l.isUserHolder;
      if (lotFilter === 'unshielded') {
        return l.currentBid > 0 && !isLotShielded(l.shieldUntilMs) && !l.isUserHolder;
      }
      return true;
    });
  }, [lots, lotFilter]);

  const requireAuth = () => {
    flashFeedback('error', 'Sign in with Google to make live Arena bids, votes, and pitches.');
    void onSignIn();
  };

  const handleBidClick = async (lot: ArenaTrackLot) => {
    if (!isAuthenticated) {
      requireAuth();
      return;
    }
    const isStarterOnlyLot = lot.ventureNumber > 6;
    if (tier === 'free') {
      if (isStarterOnlyLot || freeBidsUsed >= FREE_BID_LIMIT) {
        onTriggerPaywall('arena-steals', lot.ventureNumber);
        return;
      }
    }
    const check = validateBidAction({ action: 'bid', lot, creditsAvailable: credits });
    if (!check.ok) {
      flashFeedback('error', check.reason ?? 'Could not place bid.');
      return;
    }
    setBusyKey(`bid-${lot.ventureNumber}`);
    try {
      await onPlaceBid(lot.ventureNumber, check.cost);
      burst({ count: 26 });
      flashFeedback(
        'success',
        `${lot.currentBid <= 0 ? 'Claimed' : 'Bid placed on'} #${String(lot.ventureNumber).padStart(2, '0')} ${lot.title} for ${formatCredits(check.cost)}.`
      );
    } catch (err) {
      flashFeedback('error', err instanceof Error ? err.message : 'Bid failed. Please try again.');
    } finally {
      setBusyKey(null);
    }
  };

  const handleStealClick = async (lot: ArenaTrackLot) => {
    if (!isAuthenticated) {
      requireAuth();
      return;
    }
    if (!canSteal) {
      onTriggerPaywall('arena-steals', lot.ventureNumber);
      return;
    }
    const check = validateBidAction({ action: 'steal', lot, creditsAvailable: credits });
    if (!check.ok) {
      flashFeedback('error', check.reason ?? 'Could not steal track.');
      return;
    }
    setBusyKey(`steal-${lot.ventureNumber}`);
    try {
      await onStealTrack(lot.ventureNumber, check.cost);
      burst({ count: 34 });
      flashFeedback(
        'success',
        `Stole #${String(lot.ventureNumber).padStart(2, '0')} ${lot.title} from ${lot.holderName} for ${formatCredits(check.cost)}.`
      );
    } catch (err) {
      flashFeedback('error', err instanceof Error ? err.message : 'Steal failed. Please try again.');
    } finally {
      setBusyKey(null);
    }
  };

  const handleShieldClick = async (lot: ArenaTrackLot) => {
    if (!isAuthenticated) {
      requireAuth();
      return;
    }
    if (!canShield) {
      onTriggerPaywall('arena-shields', lot.ventureNumber);
      return;
    }
    const check = validateBidAction({ action: 'shield', lot, creditsAvailable: credits });
    if (!check.ok) {
      flashFeedback('error', check.reason ?? 'Could not activate shield.');
      return;
    }
    setBusyKey(`shield-${lot.ventureNumber}`);
    try {
      await onShieldTrack(lot.ventureNumber);
      burst({ count: 20, palette: ['#38BDF8', '#0EA5E9', '#E0F2FE', '#FFFFFF'] });
      flashFeedback(
        'success',
        `Protected #${String(lot.ventureNumber).padStart(2, '0')} ${lot.title} for 24 hours (${SHIELD_COST_FC} FC).`
      );
    } catch (err) {
      flashFeedback('error', err instanceof Error ? err.message : 'Shield failed. Please try again.');
    } finally {
      setBusyKey(null);
    }
  };

  const handleUpvoteArenaItem = async (id: string, title: string) => {
    if (!isAuthenticated) {
      requireAuth();
      return;
    }
    setBusyKey(`vote-${id}`);
    try {
      await onToggleArenaUpvote(id, title);
    } catch (err) {
      flashFeedback('error', err instanceof Error ? err.message : 'Could not update vote.');
    } finally {
      setBusyKey(null);
    }
  };

  const handleUpvoteCommunityIdea = async (id: string) => {
    if (!isAuthenticated) {
      requireAuth();
      return;
    }
    setBusyKey(`ivote-${id}`);
    try {
      await onToggleIdeaUpvote(id);
    } catch (err) {
      flashFeedback('error', err instanceof Error ? err.message : 'Could not update vote.');
    } finally {
      setBusyKey(null);
    }
  };

  const handleScoreIdeaClick = async (idea: SubmittedCommunityIdea) => {
    setBusyKey(`score-${idea.id}`);
    try {
      const res = await onScoreIdea(idea);
      setIdeaScoresLocal((prev) => ({ ...prev, [idea.id]: res }));
      flashFeedback('success', `Scored "${idea.title}": ${res.score}/100.`);
    } catch (err) {
      flashFeedback('error', err instanceof Error ? err.message : 'Live AI scoring failed.');
    } finally {
      setBusyKey(null);
    }
  };

  const handleDeleteIdeaClick = async (idea: SubmittedCommunityIdea) => {
    setBusyKey(`del-${idea.id}`);
    try {
      await onDeleteIdea(idea.id);
      flashFeedback('success', `Removed "${idea.title}" from the live board.`);
    } catch (err) {
      flashFeedback('error', err instanceof Error ? err.message : 'Could not remove idea.');
    } finally {
      setBusyKey(null);
    }
  };

  const handleIdeaFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAuthenticated) {
      requireAuth();
      return;
    }
    if (!canSubmitIdea) {
      onTriggerPaywall('arena-submit-idea');
      return;
    }
    const title = ideaTitle.trim();
    const summary = ideaSummary.trim();
    if (title.length < 4) {
      setIdeaError('Give your startup idea a short clear title (at least 4 characters).');
      return;
    }
    if (summary.length < 18) {
      setIdeaError('Add a one-sentence problem and solution summary.');
      return;
    }
    setIdeaError(null);
    setBusyKey('submit-idea');
    try {
      await onSubmitIdea({
        title,
        division: ideaDivision,
        summary,
        tamLabel: ideaTam.trim() || undefined,
      });
      setIdeaTitle('');
      setIdeaTam('');
      setIdeaSummary('');
      setShowSubmitForm(false);
      burst({ count: 28 });
      flashFeedback('success', `Published "${title}" live to the community board (+150 contributor pts).`);
    } catch (err) {
      setIdeaError(err instanceof Error ? err.message : 'Could not publish pitch.');
    } finally {
      setBusyKey(null);
    }
  };

  const handleToggleDropAlert = async (drop: WeeklyIdeaDrop) => {
    if (!isAuthenticated) {
      requireAuth();
      return;
    }
    const active = Boolean(dropAlerts[drop.id]);
    setBusyKey(`alert-${drop.id}`);
    try {
      if (active) {
        await onRemoveDropAlert(drop.id);
        flashFeedback('success', `Removed alert for ${drop.trackCode}.`);
      } else {
        const targetEmail = (userEmail || dropEmail).trim();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(targetEmail)) {
          flashFeedback('error', 'Enter a valid email address above to save a drop alert.');
          return;
        }
        await onSaveDropAlert(drop.id, targetEmail);
        flashFeedback('success', `Saved private alert for ${drop.trackCode} (${targetEmail}).`);
      }
    } catch (err) {
      flashFeedback('error', err instanceof Error ? err.message : 'Could not save drop alert.');
    } finally {
      setBusyKey(null);
    }
  };

  const handleWeeklyDigestAlertSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAuthenticated) {
      requireAuth();
      return;
    }
    const cleaned = dropEmail.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleaned)) {
      flashFeedback('error', 'Enter a valid email address for Monday drop reminders.');
      return;
    }
    setBusyKey('weekly-alert');
    try {
      await onSaveDropAlert('weekly-digest', cleaned);
      flashFeedback('success', `Saved your private Monday 09:00 UTC reminder (${cleaned}).`);
    } catch (err) {
      flashFeedback('error', err instanceof Error ? err.message : 'Could not save reminder.');
    } finally {
      setBusyKey(null);
    }
  };

  const freeBidsLeft = Math.max(0, FREE_BID_LIMIT - freeBidsUsed);
  const weeklySubscribed = Boolean(dropAlerts['weekly-digest']);

  return (
    <div className="max-w-[1360px] mx-auto px-5 sm:px-6 py-8 sm:py-10 space-y-8">
      {/* Editorial Auction Hall Hero Banner */}
      <section className="relative overflow-hidden rounded-2xl border border-[#E5E7EB] bg-[#16191F]">
        <div className="absolute inset-0">
          <img
            src={ARENA_BANNER_URL}
            alt="Sunlit San Francisco studio auction hall where founders inspect startup blueprints"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-center opacity-55"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0F1115]/92 via-[#0F1115]/78 to-[#0F1115]/48" />
          <ParticleField variant="cosmic" isDark density={26} className="absolute inset-0 w-full h-full opacity-80" />
        </div>

        <div className="relative p-6 sm:p-10 flex flex-col lg:flex-row lg:items-end justify-between gap-8">
          <div className="flex flex-col sm:flex-row sm:items-start gap-5 max-w-2xl">
            <div className="w-20 h-20 rounded-full overflow-hidden ring-2 ring-[#F26522]/65 ring-offset-2 ring-offset-[#16191F] bg-white/95 shadow-[0_10px_28px_rgba(0,0,0,0.4)] shrink-0">
              <img
                src={KIP_MASCOT_URL}
                alt="Kip hosting the Meridian Arena"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="space-y-2.5">
              <div className="text-xs font-mono text-[#FFA072]">
                Meridian Arena · Firestore Sync · Hosted by Kip
              </div>
              <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-white leading-tight">
                Bid, steal, and defend the best startup ideas every week.
              </h1>
              <p className="text-sm text-[#D1D5DB] leading-relaxed">
                Shared standings with zero seeded bots. Stake Founder Credits (no real money wagered), steal unshielded claims, open Weekly Drop dossiers, and run VC idea scoring.
              </p>
              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                {!isAuthenticated ? (
                  <button
                    type="button"
                    onClick={() => void onSignIn()}
                    className="btn-shimmer h-9 px-4 rounded-lg bg-[#F26522] hover:bg-[#DC5416] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                  >
                    Sign in to Bid &amp; Vote
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                ) : tier === 'free' ? (
                  <button
                    type="button"
                    onClick={onOpenUpgrade}
                    className="btn-shimmer h-9 px-4 rounded-lg bg-[#F26522] hover:bg-[#DC5416] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                  >
                    Unlock Steals &amp; 2,500 FC
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={onOpenAdvisor}
                  className="h-9 px-3.5 rounded-lg border border-white/30 bg-white/10 hover:bg-white/20 text-white text-xs font-medium transition-colors whitespace-nowrap"
                >
                  Open Strategy Advisor
                </button>
              </div>
            </div>
          </div>

          {/* Right Live Stats Cluster */}
          <div className="grid grid-cols-2 gap-2.5 sm:gap-3 sm:min-w-[330px] shrink-0">
            <div className="rounded-xl bg-[#0F1115]/75 border border-white/15 p-3 sm:p-4">
              <div className="text-[11px] font-mono text-[#D1D5DB] whitespace-nowrap">Next Weekly Drop</div>
              <div className="text-[13px] sm:text-lg font-mono font-semibold tabular-nums text-[#FFA072] mt-1 whitespace-nowrap">
                {countdown.label}
              </div>
            </div>
            <div className="rounded-xl bg-[#0F1115]/75 border border-white/15 p-3 sm:p-4">
              <div className="text-[11px] font-mono text-[#D1D5DB] whitespace-nowrap">Your Credits</div>
              <div className="text-base sm:text-lg font-mono font-semibold tabular-nums text-white mt-1 whitespace-nowrap">
                {formatCredits(credits)}
              </div>
            </div>
            <div className="rounded-xl bg-[#0F1115]/75 border border-white/15 p-3 sm:p-4">
              <div className="text-[11px] font-mono text-[#D1D5DB] whitespace-nowrap">Current Rank</div>
              <div className="text-base sm:text-lg font-mono font-semibold tabular-nums text-white mt-1 whitespace-nowrap">
                {currentUserEntry ? `#${currentUserEntry.rank}` : '—'}
                <span className="text-xs font-normal text-[#D1D5DB] ml-1">/ {leaderboard.length}</span>
              </div>
            </div>
            <div className="rounded-xl bg-[#0F1115]/75 border border-white/15 p-3 sm:p-4">
              <div className="text-[11px] font-mono text-[#D1D5DB] whitespace-nowrap">
                {tier === 'free' ? 'Free Claims Left' : 'Tracks Held'}
              </div>
              <div className="text-base sm:text-lg font-mono font-semibold tabular-nums text-white mt-1 whitespace-nowrap">
                {tier === 'free' ? `${freeBidsLeft} of ${FREE_BID_LIMIT}` : userHeldLots.length}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Tabs + Live Status */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Arena sections"
          className="grid grid-cols-2 sm:inline-flex items-center p-1 rounded-lg border border-[#E5E7EB] bg-[#F6F7F9] w-full sm:w-auto sm:self-start gap-1 sm:gap-0"
        >
          {(
            [
              { id: 'auctions', label: 'Bidding & Steals', shortLabel: 'Bids & Steals', icon: Gavel },
              { id: 'drops', label: 'Weekly Drops & Updates', shortLabel: 'Drops', icon: Clock },
              { id: 'leaderboard', label: 'Leaderboards & Streaks', shortLabel: 'Leaders', icon: Trophy },
              { id: 'community', label: 'Community Hub', shortLabel: 'Community', icon: Users },
            ] as const
          ).map(({ id, label, shortLabel, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(id)}
                className={`relative z-10 h-9 px-2 sm:px-3.5 rounded-md text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                  active ? 'text-[#111318]' : 'text-[#4B5563] hover:text-[#111318]'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="arena-tab-pill"
                    transition={SPRING_TACTILE}
                    className="absolute inset-0 rounded-md bg-white shadow-xs -z-10"
                  />
                )}
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span className="sm:hidden">{shortLabel}</span>
                <span className="hidden sm:inline">{label}</span>
              </button>
            );
          })}
        </div>

        <div className="text-xs text-[#6B7280] font-mono">
          {getTierDisplayLabel(tier)} · Account-synced Firestore board (Founder Credits only)
        </div>
      </div>

      <AnimatePresence>
        {feedback && (
          <motion.div
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            role={feedback.tone === 'error' ? 'alert' : 'status'}
            className={`rounded-xl border px-4 py-3 text-xs font-medium flex items-center justify-between gap-4 ${
              feedback.tone === 'error'
                ? 'border-red-200 bg-red-50 text-red-900'
                : 'border-emerald-200 bg-emerald-50 text-emerald-900'
            }`}
          >
            <span>{feedback.message}</span>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              className="underline underline-offset-2 shrink-0"
            >
              Dismiss
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* TAB 1: LIVE BIDDING, STEALS & SHIELDS */}
      {activeTab === 'auctions' && (
        lots.length === 0 ? (
          <CardGridSkeleton count={6} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4" />
        ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { id: 'all', label: `All Tracks (${lots.length})` },
                    { id: 'open', label: 'Free Preview (#01–#06)' },
                    { id: 'unshielded', label: 'Open to Steal' },
                    { id: 'mine', label: `My Claims (${userHeldLots.length})` },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setLotFilter(f.id)}
                    className={`h-8 px-3 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                      lotFilter === f.id
                        ? 'bg-[#111318] text-white'
                        : 'bg-[#F3F4F6] text-[#4B5563] hover:text-[#111318]'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
              <span className="text-xs text-[#6B7280] font-mono">
                Shield: {Math.round(SHIELD_DURATION_MS / 3600000)}h · {SHIELD_COST_FC} FC
              </span>
            </div>

            {visibleLots.length === 0 ? (
              <div className="rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-10 text-center space-y-3">
                <p className="text-sm font-medium text-[#111318]">
                  {lotFilter === 'mine'
                    ? 'You have not claimed any tracks yet.'
                    : lotFilter === 'unshielded'
                    ? 'No claimed tracks are open to steal yet — claim an open track first.'
                    : 'No tracks match this filter.'}
                </p>
                <button
                  type="button"
                  onClick={() => setLotFilter('all')}
                  className="h-9 px-4 rounded-lg bg-[#111318] text-white text-xs font-semibold"
                >
                  Browse all tracks
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {visibleLots.map((lot) => {
                  const isUnclaimed = lot.currentBid <= 0;
                  const shielded = isLotShielded(lot.shieldUntilMs);
                  const nextMin = computeNextMinBid(lot.currentBid);
                  const stealPrice = computeStealPrice(lot.currentBid);
                  const lockedLot = tier === 'free' && lot.ventureNumber > 6;
                  const isBusy =
                    busyKey === `bid-${lot.ventureNumber}` ||
                    busyKey === `steal-${lot.ventureNumber}` ||
                    busyKey === `shield-${lot.ventureNumber}`;

                  return (
                    <div
                      key={lot.ventureNumber}
                      className={`rounded-xl border p-5 flex flex-col justify-between gap-4 bg-white transition-colors ${
                        lot.isUserHolder
                          ? 'border-[#F26522]/70'
                          : 'border-[#E5E7EB] hover:border-[#D1D5DB]'
                      }`}
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-[#6B7280]">
                          <span>
                            #{String(lot.ventureNumber).padStart(2, '0')} · {lot.division}
                          </span>
                          <span className="shrink-0">
                            {isUnclaimed
                              ? 'Open'
                              : shielded
                              ? 'Shielded'
                              : lot.isUserHolder
                              ? 'Held by you'
                              : 'Claimed'}
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() => onOpenVentureByNumber(lot.ventureNumber)}
                          className="text-left group"
                        >
                          <h3 className="text-base font-semibold text-[#111318] group-hover:text-[#F26522] transition-colors leading-snug">
                            {lot.title}
                          </h3>
                        </button>

                        <div className="flex items-center justify-between text-xs pt-1 border-t border-[#F0F1F4]">
                          <div className="text-[#4B5563]">
                            Holder:{' '}
                            <span className="font-medium text-[#111318]">
                              {isUnclaimed
                                ? 'Unclaimed'
                                : lot.isUserHolder
                                ? 'You'
                                : lot.holderName}
                            </span>
                          </div>
                          <div className="font-mono font-semibold tabular-nums text-[#111318]">
                            {isUnclaimed ? `Open · ${nextMin} FC` : formatCredits(lot.currentBid)}
                          </div>
                        </div>

                        <div className="flex items-center gap-3 text-[11px] text-[#6B7280] font-mono tabular-nums">
                          <span>{lot.bidsCount} {lot.bidsCount === 1 ? 'bid' : 'bids'}</span>
                          <span aria-hidden="true">·</span>
                          <span>{lot.stealsCount} {lot.stealsCount === 1 ? 'steal' : 'steals'}</span>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        {lot.isUserHolder ? (
                          <button
                            type="button"
                            onClick={() => void handleShieldClick(lot)}
                            disabled={shielded || isBusy}
                            className={`flex-1 h-9 px-3 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                              shielded
                                ? 'bg-[#F3F4F6] text-[#6B7280] cursor-not-allowed'
                                : canShield
                                ? 'bg-[#111318] hover:bg-[#1F2937] text-white disabled:opacity-60'
                                : 'border border-[#D1D5DB] bg-[#F9FAFB] hover:bg-[#F3F4F6] text-[#111318]'
                            }`}
                          >
                            {isBusy ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : canShield ? (
                              <Shield className="w-3.5 h-3.5" />
                            ) : (
                              <Lock className="w-3.5 h-3.5" />
                            )}
                            {shielded
                              ? '24h Shield Active'
                              : canShield
                              ? `Shield (${SHIELD_COST_FC} FC)`
                              : 'Shield · Growth'}
                          </button>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => void handleBidClick(lot)}
                              disabled={isBusy}
                              className={`flex-1 h-9 px-3 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap disabled:opacity-60 ${
                                lockedLot
                                  ? 'border border-[#D1D5DB] bg-[#F9FAFB] hover:bg-[#F3F4F6] text-[#111318]'
                                  : 'bg-[#111318] hover:bg-[#1F2937] text-white'
                              }`}
                            >
                              {isBusy ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : lockedLot ? (
                                <Lock className="w-3.5 h-3.5" />
                              ) : (
                                <Gavel className="w-3.5 h-3.5" />
                              )}
                              {lockedLot
                                ? 'Unlock · Starter'
                                : isUnclaimed
                                ? `Claim ${formatCredits(nextMin)}`
                                : `Bid ${formatCredits(nextMin)}`}
                            </button>

                            {!isUnclaimed && (
                              <button
                                type="button"
                                onClick={() => void handleStealClick(lot)}
                                disabled={shielded || isBusy}
                                title={
                                  shielded
                                    ? 'Track is shielded by current holder'
                                    : `Steal instantly for ${formatCredits(stealPrice)}`
                                }
                                className={`h-9 px-3 rounded-lg text-xs font-semibold inline-flex items-center gap-1 transition-colors whitespace-nowrap ${
                                  shielded
                                    ? 'border border-[#E5E7EB] bg-[#F9FAFB] text-[#6B7280] cursor-not-allowed'
                                    : canSteal
                                    ? 'bg-[#F26522] hover:bg-[#DC5416] text-white disabled:opacity-60'
                                    : 'border border-[#F26522]/40 bg-[#FFF4EE] hover:bg-[#FFE8DC] text-[#C2410C]'
                                }`}
                              >
                                {shielded ? (
                                  <Shield className="w-3.5 h-3.5" />
                                ) : canSteal ? (
                                  <Zap className="w-3.5 h-3.5" />
                                ) : (
                                  <Lock className="w-3.5 h-3.5" />
                                )}
                                {shielded ? 'Shielded' : `Steal ${stealPrice}`}
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right Rail: Live Activity Feed & Quick Rules */}
          <aside className="lg:col-span-4 space-y-4">
            <div className="rounded-xl border border-[#E5E7EB] bg-white p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-3">
                <h2 className="text-sm font-semibold text-[#111318]">Recent Arena Activity</h2>
                <span className="text-[11px] font-mono text-[#6B7280]">Firestore</span>
              </div>
              {activity.length === 0 ? (
                <p className="text-xs text-[#6B7280] py-4 leading-relaxed">
                  No Arena activity yet. Sign in and claim the first track to record the opening move.
                </p>
              ) : (
                <ul className="divide-y divide-[#F0F1F4]">
                  {activity.slice(0, 8).map((item) => {
                    const isMe = Boolean(currentUserId && item.actorId === currentUserId);
                    return (
                      <li key={item.id} className="py-3 text-xs space-y-0.5">
                        <div className="text-[#111318] leading-snug">
                          <span className="font-semibold">{isMe ? 'You' : item.actor}</span>{' '}
                          <span className="text-[#4B5563]">{item.verb}</span>{' '}
                          <span className="font-medium">{item.target}</span>
                        </div>
                        <div className="text-[11px] font-mono text-[#6B7280] flex items-center gap-2 tabular-nums">
                          <span>{formatRelativeTime(item.timestampMs)}</span>
                          {item.amountFc !== undefined && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-[#F26522]">{formatCredits(item.amountFc)}</span>
                            </>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            <div className="rounded-xl border border-[#E5E7EB] bg-[#F6F7F9] p-5 space-y-3">
              <h3 className="text-xs font-semibold text-[#111318]">Arena rules</h3>
              <ul className="space-y-2 text-xs text-[#4B5563] leading-relaxed">
                <li>1. Unclaimed tracks open at 100 FC; bids raise by at least +10% (min +50 FC).</li>
                <li>2. Stealing pays +35% to take any unshielded claimed track immediately.</li>
                <li>3. Growth shields lock your live claim against steals for 24 hours.</li>
                <li>4. Founder Credits are non-monetary — no credit card wagering occurs.</li>
              </ul>
              {tier === 'free' && (
                <button
                  type="button"
                  onClick={onOpenUpgrade}
                  className="w-full h-9 rounded-lg bg-[#F26522] hover:bg-[#DC5416] text-white text-xs font-semibold transition-colors"
                >
                  Upgrade for 2,500 FC & Steals
                </button>
              )}
            </div>
          </aside>
        </div>
        )
      )}

      {/* TAB 2: WEEKLY DROPS, PITCH SUBMISSION & ROADMAP */}
      {activeTab === 'drops' && (
        <div className="space-y-8">
          {/* Weekly Drop Header Split */}
          <div className="rounded-2xl border border-[#E5E7EB] bg-[#F6F7F9] overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
            <div className="lg:col-span-5 min-h-[220px] bg-[#ECEEF2]">
              <img
                src={WEEKLY_DROP_URL}
                alt="Architectural startup blueprint folders emerging from an orange letterpress slot"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-5">
              <div className="space-y-2">
                <div className="text-xs font-mono text-[#F26522]">
                  Weekly Idea Drops · Next release in {countdown.label}
                </div>
                <h2 className="text-2xl font-semibold tracking-tight text-[#111318]">
                  Fresh YC-style startup theses every Monday morning
                </h2>
                <p className="text-sm text-[#4B5563] leading-relaxed">
                  Click any unlocked drop to inspect its full buyer profile, revenue model, 30-day validation playbook, and generate a live strategy memo. Upvotes sync atomically across all members.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    if (!isAuthenticated) {
                      requireAuth();
                      return;
                    }
                    if (!canSubmitIdea) {
                      onTriggerPaywall('arena-submit-idea');
                      return;
                    }
                    setShowSubmitForm((prev) => !prev);
                  }}
                  className="h-10 px-4 rounded-lg bg-[#F26522] hover:bg-[#DC5416] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                >
                  {canSubmitIdea ? <Plus className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                  {canSubmitIdea ? 'Pitch a Startup Idea' : 'Submit Idea · Starter'}
                </button>

                {weeklySubscribed ? (
                  <span className="text-xs font-medium text-emerald-700 inline-flex items-center gap-1.5">
                    <Check className="w-4 h-4" />
                    Private alert saved ({dropAlerts['weekly-digest']})
                  </span>
                ) : (
                  <form onSubmit={(e) => void handleWeeklyDigestAlertSubmit(e)} className="flex items-center gap-2 flex-wrap">
                    <input
                      type="email"
                      value={dropEmail}
                      onChange={(e) => setDropEmail(e.target.value)}
                      placeholder="founder@company.com"
                      aria-label="Email for Monday drop alerts"
                      className="h-10 px-3 rounded-lg border border-[#D1D5DB] bg-white text-xs text-[#111318] w-52 focus:outline-none focus:border-[#F26522]"
                    />
                    <button
                      type="submit"
                      disabled={busyKey === 'weekly-alert'}
                      className="h-10 px-3.5 rounded-lg border border-[#D1D5DB] bg-white hover:bg-[#ECEEF2] disabled:opacity-60 text-xs font-medium text-[#111318] inline-flex items-center gap-1.5 whitespace-nowrap"
                    >
                      <Bell className="w-3.5 h-3.5" />
                      {isAuthenticated ? 'Save Alert' : 'Sign in to Alert'}
                    </button>
                  </form>
                )}
              </div>
            </div>
          </div>

          {/* Inline Pitch Form (Starter+) */}
          {showSubmitForm && canSubmitIdea && (
            <form
              onSubmit={(e) => void handleIdeaFormSubmit(e)}
              className="rounded-xl border border-[#F26522]/50 bg-white p-6 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-base font-semibold text-[#111318]">
                  Publish your idea to the live community board (+150 contributor pts)
                </h3>
                <button
                  type="button"
                  onClick={() => setShowSubmitForm(false)}
                  className="text-xs text-[#6B7280] hover:text-[#111318]"
                >
                  Cancel
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <label className="space-y-1.5 block text-xs font-medium text-[#374151] md:col-span-1">
                  <span>Startup idea title</span>
                  <input
                    type="text"
                    value={ideaTitle}
                    onChange={(e) => setIdeaTitle(e.target.value)}
                    placeholder="AI Freight Customs Brokers"
                    className="w-full h-10 px-3 rounded-lg border border-[#D1D5DB] text-sm font-normal focus:outline-none focus:border-[#F26522]"
                  />
                </label>
                <label className="space-y-1.5 block text-xs font-medium text-[#374151]">
                  <span>Category</span>
                  <select
                    value={ideaDivision}
                    onChange={(e) => setIdeaDivision(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-[#D1D5DB] bg-white text-sm font-normal focus:outline-none focus:border-[#F26522]"
                  >
                    {DIVISION_CHOICES.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="space-y-1.5 block text-xs font-medium text-[#374151]">
                  <span>Estimated TAM (optional)</span>
                  <input
                    type="text"
                    value={ideaTam}
                    onChange={(e) => setIdeaTam(e.target.value)}
                    placeholder="$85B"
                    className="w-full h-10 px-3 rounded-lg border border-[#D1D5DB] text-sm font-normal focus:outline-none focus:border-[#F26522]"
                  />
                </label>
              </div>
              <label className="space-y-1.5 block text-xs font-medium text-[#374151]">
                <span>Problem & solution summary</span>
                <textarea
                  value={ideaSummary}
                  onChange={(e) => setIdeaSummary(e.target.value)}
                  rows={2}
                  placeholder="One sentence describing the bottleneck you eliminate and who pays first."
                  className="w-full p-3 rounded-lg border border-[#D1D5DB] text-sm font-normal focus:outline-none focus:border-[#F26522]"
                />
              </label>
              {ideaError && <p className="text-xs text-red-700">{ideaError}</p>}
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={busyKey === 'submit-idea'}
                  className="h-10 px-5 rounded-lg bg-[#F26522] hover:bg-[#DC5416] disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  {busyKey === 'submit-idea' && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Publish Live
                </button>
              </div>
            </form>
          )}

          {/* Live Community Submitted Ideas */}
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-lg font-semibold text-[#111318]">
                Community pitches ({communityIdeas.length})
              </h3>
              <span className="text-xs font-mono text-[#6B7280]">Firestore board</span>
            </div>
            {communityIdeas.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#D1D5DB] bg-[#F9FAFB] p-6 text-xs text-[#4B5563]">
                No community pitches published yet. Starter and Growth members can publish the first pitch and run VC scoring on it.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {communityIdeas.map((idea) => {
                  const upvoted = votedIdeaIds.includes(idea.id);
                  const isAuthor = Boolean(currentUserId && idea.authorId === currentUserId);
                  const scoreData =
                    idea.aiScore !== undefined && idea.aiVerdict
                      ? { score: idea.aiScore, verdict: idea.aiVerdict }
                      : ideaScoresLocal[idea.id];
                  const voteNum = idea.upvotesCount ?? idea.baseUpvotes;

                  return (
                    <div
                      key={idea.id}
                      className="rounded-xl border border-[#E5E7EB] bg-white p-5 space-y-3 flex flex-col justify-between"
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-[#F26522]">
                          <span>
                            {idea.division}
                            {idea.tamLabel ? ` · TAM ${idea.tamLabel}` : ''}
                          </span>
                          {scoreData && (
                            <span className="font-semibold tabular-nums text-[#111318]">
                              AI {scoreData.score}/100
                            </span>
                          )}
                        </div>
                        <h4 className="text-base font-semibold text-[#111318]">{idea.title}</h4>
                        <p className="text-xs text-[#4B5563] leading-relaxed">{idea.summary}</p>
                        {scoreData && (
                          <div className="rounded-lg bg-[#F6F7F9] border border-[#E5E7EB] p-3 text-[11px] text-[#374151] leading-relaxed">
                            {scoreData.verdict}
                          </div>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#F0F1F4]">
                        <div className="text-[11px] font-mono text-[#6B7280]">
                          {idea.authorName} · {formatRelativeTime(idea.createdAtMs)}
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => void handleScoreIdeaClick(idea)}
                            disabled={busyKey === `score-${idea.id}`}
                            className="h-8 px-2.5 rounded-lg border border-[#D1D5DB] bg-white hover:bg-[#F3F4F6] disabled:opacity-60 text-[11px] font-medium text-[#111318] inline-flex items-center gap-1"
                          >
                            {busyKey === `score-${idea.id}` ? (
                              <Loader2 className="w-3 h-3 animate-spin" />
                            ) : (
                              <Gauge className="w-3 h-3" />
                            )}
                            Score with AI
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleUpvoteCommunityIdea(idea.id)}
                            disabled={busyKey === `ivote-${idea.id}`}
                            className={`h-8 px-2.5 rounded-lg border text-xs font-mono font-medium inline-flex items-center gap-1 tabular-nums transition-colors ${
                              upvoted
                                ? 'border-[#F26522] bg-[#FFF4EE] text-[#C2410C]'
                                : 'border-[#E5E7EB] bg-[#F9FAFB] text-[#111318] hover:border-[#9CA3AF]'
                            }`}
                          >
                            <ArrowUp className="w-3 h-3" />
                            {voteNum}
                          </button>
                          {isAuthor && (
                            <button
                              type="button"
                              aria-label={`Delete ${idea.title}`}
                              onClick={() => void handleDeleteIdeaClick(idea)}
                              disabled={busyKey === `del-${idea.id}`}
                              className="h-8 w-8 rounded-lg border border-[#E5E7EB] hover:bg-red-50 hover:border-red-200 hover:text-red-700 text-[#6B7280] inline-flex items-center justify-center transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Drops Grid */}
          <div className="space-y-4">
            <div className="flex items-baseline justify-between gap-3">
              <h3 className="text-xl font-semibold text-[#111318]">Live, upcoming & archive drops</h3>
              <span className="text-xs text-[#6B7280]">Click any card to open its full dossier</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {WEEKLY_DROPS.map((drop) => {
                const locked = !hasTierAccess(tier, drop.minTier);
                const upvoted = votedArenaIds.includes(drop.id);
                const notified = Boolean(dropAlerts[drop.id]);
                const totalVotes = voteCounts[drop.id] ?? 0;

                return (
                  <div
                    key={drop.id}
                    className="rounded-xl border border-[#E5E7EB] hover:border-[#D1D5DB] bg-white p-5 flex flex-col justify-between gap-4 transition-colors"
                  >
                    <button
                      type="button"
                      onClick={() => setActiveDrop(drop)}
                      className="text-left space-y-2 group"
                    >
                      <div className="flex items-center justify-between text-[11px] font-mono text-[#6B7280]">
                        <span>{drop.trackCode} · {drop.weekLabel}</span>
                        {locked && (
                          <span className="inline-flex items-center gap-1 text-[#F26522]">
                            <Lock className="w-3 h-3" />
                            {drop.minTier === 'growth' ? 'Growth' : 'Starter'}
                          </span>
                        )}
                      </div>
                      <h4 className="text-base font-semibold text-[#111318] group-hover:text-[#F26522] transition-colors leading-snug">
                        {drop.title}
                      </h4>
                      <p
                        className={`text-xs text-[#4B5563] leading-relaxed ${
                          locked ? 'blur-[4px] select-none' : ''
                        }`}
                      >
                        {drop.summary}
                      </p>
                      <div className="text-xs font-mono tabular-nums text-[#374151] pt-1">
                        TAM {locked ? '—' : drop.tamLabel} · {drop.releaseDateLabel}
                      </div>
                    </button>

                    <div className="flex items-center justify-between gap-2 pt-3 border-t border-[#F0F1F4]">
                      <button
                        type="button"
                        onClick={() => void handleUpvoteArenaItem(drop.id, drop.title)}
                        disabled={busyKey === `vote-${drop.id}`}
                        className={`h-8 px-3 rounded-lg border text-xs font-mono font-medium inline-flex items-center gap-1.5 transition-colors tabular-nums ${
                          upvoted
                            ? 'border-[#F26522] bg-[#FFF4EE] text-[#C2410C]'
                            : 'border-[#E5E7EB] bg-[#F9FAFB] text-[#111318] hover:border-[#9CA3AF]'
                        }`}
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                        {totalVotes}
                      </button>

                      {locked ? (
                        <button
                          type="button"
                          onClick={() => onTriggerPaywall('weekly-archive')}
                          className="h-8 px-3 rounded-lg bg-[#111318] text-white text-xs font-semibold"
                        >
                          Unlock Drop
                        </button>
                      ) : drop.status === 'upcoming' ? (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setActiveDrop(drop)}
                            className="h-8 px-2.5 rounded-lg border border-[#E5E7EB] hover:bg-[#F3F4F6] text-xs font-medium text-[#111318]"
                          >
                            Dossier
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleToggleDropAlert(drop)}
                            disabled={busyKey === `alert-${drop.id}`}
                            className={`h-8 px-2.5 rounded-lg border text-xs font-medium inline-flex items-center gap-1 ${
                              notified
                                ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                                : 'border-[#D1D5DB] bg-white text-[#111318] hover:bg-[#F3F4F6]'
                            }`}
                          >
                            {notified ? <Check className="w-3.5 h-3.5" /> : <Bell className="w-3.5 h-3.5" />}
                            {notified ? 'Alert On' : 'Notify'}
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setActiveDrop(drop)}
                          className="h-8 px-3 rounded-lg bg-[#111318] hover:bg-[#1F2937] text-white text-xs font-semibold inline-flex items-center gap-1"
                        >
                          {canViewArchive || drop.minTier === 'free' ? 'Open Dossier' : 'Preview'}
                          <ArrowRight className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Upcoming Platform Updates Roadmap */}
          <div className="space-y-4">
            <h3 className="text-xl font-semibold text-[#111318]">Upcoming platform updates</h3>
            <div className="rounded-xl border border-[#E5E7EB] bg-white divide-y divide-[#E5E7EB]">
              {ROADMAP_UPDATES.map((item) => {
                const upvoted = votedArenaIds.includes(item.id);
                const votes = voteCounts[item.id] ?? 0;
                return (
                  <div
                    key={item.id}
                    className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-1 max-w-2xl">
                      <div className="text-xs font-mono text-[#6B7280]">
                        {item.version} · {item.windowLabel}
                      </div>
                      <h4 className="text-base font-semibold text-[#111318]">{item.title}</h4>
                      <p className="text-xs text-[#4B5563] leading-relaxed">{item.summary}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleUpvoteArenaItem(item.id, item.title)}
                      disabled={busyKey === `vote-${item.id}`}
                      className={`h-9 px-3.5 rounded-lg border text-xs font-mono font-medium inline-flex items-center gap-1.5 shrink-0 self-start sm:self-center tabular-nums transition-colors ${
                        upvoted
                          ? 'border-[#F26522] bg-[#FFF4EE] text-[#C2410C]'
                          : 'border-[#D1D5DB] bg-white text-[#111318] hover:bg-[#F3F4F6]'
                      }`}
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                      {votes}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: LEADERBOARDS */}
      {activeTab === 'leaderboard' && (
        <div className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-semibold text-[#111318]">Global Studio Leaderboard</h2>
              <p className="text-xs text-[#6B7280] mt-0.5">
                {canViewFullLeaderboard
                  ? 'Live multi-user standings synced from Firestore — zero bots or seeded accounts.'
                  : 'Free Preview shows Top 3 + your own row. Subscribe to inspect every studio and jump straight into steals.'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
              <button
                type="button"
                onClick={() => setActiveTab('community')}
                className="h-9 px-3 rounded-lg border border-[#E5E7EB] bg-white hover:border-[#D1D5DB] text-xs font-mono font-medium text-[#F26522] inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <Flame className="w-3.5 h-3.5" />
                {streakDays}d Streak
              </button>
              <button
                type="button"
                onClick={() => setShareOpen(true)}
                className="h-9 px-3 rounded-lg bg-[#111318] hover:bg-[#252932] text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <Share2 className="w-3.5 h-3.5" />
                Share Standings
              </button>
              <div className="inline-flex items-center p-1 rounded-lg border border-[#E5E7EB] bg-[#F6F7F9]">
                {(
                  [
                    { id: 'portfolio', label: 'Value' },
                    { id: 'steals', label: 'Steals' },
                    { id: 'contributors', label: 'Weekly Pts' },
                  ] as const
                ).map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setLeaderSort(s.id)}
                    className={`h-7 px-2.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                      leaderSort === s.id
                        ? 'bg-white text-[#111318] shadow-xs'
                        : 'text-[#4B5563] hover:text-[#111318]'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="overflow-x-auto rounded-xl border border-[#E5E7EB] bg-white">
            {leaderboard.length === 0 ? (
              <div className="p-10 text-center space-y-3">
                <h3 className="text-base font-semibold text-[#111318]">
                  No studios ranked yet — claim #01 right now
                </h3>
                <p className="text-xs text-[#6B7280] max-w-md mx-auto leading-relaxed">
                  We removed every fake competitor and dummy score. Sign in with Google and claim any open track to appear live on the global leaderboard.
                </p>
                {!isAuthenticated && (
                  <button
                    type="button"
                    onClick={() => void onSignIn()}
                    className="h-9 px-4 rounded-lg bg-[#F26522] hover:bg-[#DC5416] text-white text-xs font-semibold"
                  >
                    Sign in with Google
                  </button>
                )}
              </div>
            ) : (
              <table className="w-full text-left border-collapse min-w-[660px]">
                <thead>
                  <tr className="border-b border-[#E5E7EB] bg-[#F9FAFB] text-xs font-medium text-[#6B7280]">
                    <th className="py-3.5 px-5 w-16">Rank</th>
                    <th className="py-3.5 px-5">Founder / Studio</th>
                    <th className="py-3.5 px-5">Plan</th>
                    <th className="py-3.5 px-5 text-right">Tracks</th>
                    <th className="py-3.5 px-5 text-right">Steals</th>
                    <th className="py-3.5 px-5 text-right">Weekly Pts</th>
                    <th className="py-3.5 px-5 text-right">Claim Value</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0F1F4] text-xs">
                  {leaderboard.map((row) => {
                    const isBlurred = !canViewFullLeaderboard && row.rank > 3 && !row.isCurrentUser;
                    return (
                      <tr
                        key={row.id}
                        className={`${
                          row.isCurrentUser ? 'bg-[#FFF4EE]/70 font-medium' : 'hover:bg-[#F9FAFB]'
                        } ${isBlurred ? 'blur-[5px] select-none' : ''}`}
                      >
                        <td className="py-3.5 px-5 font-mono tabular-nums text-[#6B7280]">
                          #{String(row.rank).padStart(2, '0')}
                        </td>
                        <td className="py-3.5 px-5">
                          <div className="text-[#111318] font-semibold">
                            {row.isCurrentUser && row.name !== 'You' ? `${row.name} (You)` : row.name}
                          </div>
                          <div className="text-[11px] text-[#6B7280]">
                            {row.handle} · {row.studio}
                          </div>
                        </td>
                        <td className="py-3.5 px-5 text-[#4B5563] font-mono text-[11px]">
                          {row.tierLabel}
                        </td>
                        <td className="py-3.5 px-5 text-right font-mono tabular-nums text-[#111318]">
                          {row.tracksHeld}
                        </td>
                        <td className="py-3.5 px-5 text-right font-mono tabular-nums text-[#111318]">
                          {row.stealsWon}
                        </td>
                        <td className="py-3.5 px-5 text-right font-mono tabular-nums text-[#111318]">
                          {row.weeklyPoints.toLocaleString('en-US')}
                        </td>
                        <td className="py-3.5 px-5 text-right font-mono font-semibold tabular-nums text-[#F26522]">
                          {formatCredits(row.portfolioValue)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}

            {!canViewFullLeaderboard && leaderboard.length > 3 && (
              <div className="border-t border-[#E5E7EB] bg-[#F9FAFB] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-0.5">
                  <div className="text-sm font-semibold text-[#111318]">
                    Unlock full studio standings
                  </div>
                  <div className="text-xs text-[#6B7280]">
                    See who holds every track, inspect competing studios, and jump straight into steals.
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onTriggerPaywall('arena-leaderboard')}
                  className="h-9 px-4 rounded-lg bg-[#F26522] hover:bg-[#DC5416] text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap self-start sm:self-auto"
                >
                  <Lock className="w-3.5 h-3.5" />
                  Unlock Leaderboard · Starter
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: COMMUNITY HUB & DAILY STREAKS */}
      {activeTab === 'community' && (
        <CommunityTab
          isAuthenticated={isAuthenticated}
          currentUserId={currentUserId}
          userHandle={`@${(userName?.trim() || 'founder').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 14) || 'founder'}`}
          streakDays={streakDays}
          longestStreak={longestStreak}
          lastCheckInDay={lastCheckInDay}
          posts={communityPosts}
          likedPostIds={likedPostIds}
          onSignIn={onSignIn}
          onClaimDailyStreak={onClaimDailyStreak}
          onCreatePost={onCreatePost}
          onToggleLikePost={onToggleLikePost}
          onDeletePost={onDeletePost}
        />
      )}

      {/* Share Live Arena Standings Scorecard Modal */}
      <ShareRankModal
        open={shareOpen}
        payload={{
          displayName: userName?.trim() || 'Founder',
          handle: `@${(userName?.trim() || 'founder').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 14) || 'founder'}`,
          studio: 'Meridian Workspace',
          tierLabel: getTierDisplayLabel(tier),
          rank: currentUserEntry?.rank ?? null,
          portfolioValueFc: userPortfolioValue,
          stealsWon,
          tracksHeld: userHeldLots.length,
          streakDays,
        }}
        onClose={() => setShareOpen(false)}
      />

      {/* Weekly Drop Full Dossier Slide-Over Drawer */}
      <DropDossierDrawer
        drop={activeDrop}
        tier={tier}
        isAuthenticated={isAuthenticated}
        voteCount={activeDrop ? (voteCounts[activeDrop.id] ?? 0) : 0}
        isUpvoted={activeDrop ? votedArenaIds.includes(activeDrop.id) : false}
        isNotified={activeDrop ? Boolean(dropAlerts[activeDrop.id]) : false}
        onClose={() => setActiveDrop(null)}
        onToggleUpvote={(id, title) => void handleUpvoteArenaItem(id, title)}
        onToggleNotify={(drop) => void handleToggleDropAlert(drop)}
        onTriggerUpgrade={() => onTriggerPaywall('weekly-archive')}
        onSignIn={() => void onSignIn()}
      />
    </div>
  );
}
