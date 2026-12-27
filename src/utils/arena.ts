export type ArenaActionType = 'bid' | 'steal' | 'shield' | 'drop-upvote' | 'idea-submit';

export interface ArenaTrackLot {
  ventureNumber: number;
  title: string;
  division: string;
  currentBid: number;
  holderId?: string;
  holderName: string;
  holderHandle: string;
  isUserHolder: boolean;
  shieldUntilMs: number | null;
  bidsCount: number;
  stealsCount: number;
  watchers: number;
  closesInHours: number;
}

export interface ArenaCompetitor {
  id: string;
  name: string;
  handle: string;
  studio: string;
  tracksHeld: number;
  portfolioValue: number;
  stealsWon: number;
  ideasSubmitted: number;
  weeklyPoints: number;
  streakDays?: number;
  longestStreak?: number;
  lastCheckInDay?: string;
  tierLabel: 'Starter' | 'Growth' | 'Enterprise' | 'Free Preview';
  isCurrentUser?: boolean;
}

export interface WeeklyIdeaDrop {
  id: string;
  trackCode: string;
  weekLabel: string;
  title: string;
  division: string;
  summary: string;
  thesis: string;
  targetBuyer: string;
  revenueModel: string;
  validationSteps: string[];
  tamLabel: string;
  status: 'live' | 'upcoming' | 'archive';
  minTier: 'free' | 'starter' | 'growth';
  baseUpvotes: number;
  releaseDateLabel: string;
}

export interface RoadmapUpdate {
  id: string;
  version: string;
  windowLabel: string;
  title: string;
  summary: string;
  status: 'shipping' | 'next' | 'planned';
  baseUpvotes: number;
}

export interface ArenaActivityItem {
  id: string;
  actor: string;
  actorId?: string;
  verb: 'bid on' | 'stole' | 'shielded' | 'submitted' | 'upvoted' | 'checked in' | 'posted';
  target: string;
  amountFc?: number;
  timestampMs: number;
  isUser?: boolean;
}

export interface SubmittedCommunityIdea {
  id: string;
  authorId?: string;
  title: string;
  division: string;
  summary: string;
  tamLabel?: string;
  authorName: string;
  baseUpvotes: number;
  upvotesCount?: number;
  aiScore?: number;
  aiVerdict?: string;
  createdAtMs: number;
}

export interface CountdownParts {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  label: string;
}

export const OPENING_BID_FC = 100;
export const FREE_PREVIEW_CREDITS = 500;
export const STARTER_BONUS_CREDITS = 2500;
export const GROWTH_BONUS_CREDITS = 10000;
export const SHIELD_COST_FC = 250;
export const SHIELD_DURATION_MS = 24 * 60 * 60 * 1000;
export const FREE_BID_LIMIT = 1;

export function getTierStartingCredits(tier: 'free' | 'starter' | 'growth' | 'enterprise'): number {
  if (tier === 'enterprise') return 25000;
  if (tier === 'growth') return GROWTH_BONUS_CREDITS;
  if (tier === 'starter') return STARTER_BONUS_CREDITS;
  return FREE_PREVIEW_CREDITS;
}

export function computeNextMinBid(currentBid: number): number {
  const safeBid = Math.max(0, Math.round(currentBid));
  if (safeBid === 0) return OPENING_BID_FC;
  const bump = Math.max(50, Math.round((safeBid * 0.1) / 10) * 10);
  return safeBid + bump;
}

export function computeStealPrice(currentBid: number): number {
  const safeBid = Math.max(OPENING_BID_FC, Math.round(currentBid));
  return Math.round((safeBid * 1.35) / 10) * 10;
}

export function isLotShielded(shieldUntilMs: number | null, nowMs: number = Date.now()): boolean {
  return Boolean(shieldUntilMs && shieldUntilMs > nowMs);
}

export interface BidValidationResult {
  ok: boolean;
  reason?: string;
  cost: number;
}

export function validateBidAction(params: {
  action: 'bid' | 'steal' | 'shield';
  lot: Pick<ArenaTrackLot, 'currentBid' | 'shieldUntilMs' | 'isUserHolder'>;
  creditsAvailable: number;
  nowMs?: number;
  customAmount?: number;
}): BidValidationResult {
  const now = params.nowMs ?? Date.now();

  if (params.action === 'shield') {
    if (!params.lot.isUserHolder) {
      return { ok: false, reason: 'Claim or win this track before adding a shield.', cost: SHIELD_COST_FC };
    }
    if (isLotShielded(params.lot.shieldUntilMs, now)) {
      return { ok: false, reason: 'This track already has an active 24h shield.', cost: SHIELD_COST_FC };
    }
    if (params.creditsAvailable < SHIELD_COST_FC) {
      return { ok: false, reason: `Need ${SHIELD_COST_FC.toLocaleString('en-US')} FC to activate a shield.`, cost: SHIELD_COST_FC };
    }
    return { ok: true, cost: SHIELD_COST_FC };
  }

  if (params.action === 'steal') {
    const cost = computeStealPrice(params.lot.currentBid);
    if (params.lot.currentBid <= 0) {
      return { ok: false, reason: 'This track is unclaimed — place an opening bid instead.', cost: OPENING_BID_FC };
    }
    if (params.lot.isUserHolder) {
      return { ok: false, reason: 'You already hold this track.', cost };
    }
    if (isLotShielded(params.lot.shieldUntilMs, now)) {
      return { ok: false, reason: 'Shielded by current holder — wait for expiry or bid on another track.', cost };
    }
    if (params.creditsAvailable < cost) {
      return { ok: false, reason: `Need ${cost.toLocaleString('en-US')} FC to steal this track.`, cost };
    }
    return { ok: true, cost };
  }

  // Standard bid (or opening claim)
  const minBid = computeNextMinBid(params.lot.currentBid);
  const cost = params.customAmount !== undefined ? Math.round(params.customAmount) : minBid;
  if (cost < minBid) {
    return { ok: false, reason: `Minimum bid is ${minBid.toLocaleString('en-US')} FC.`, cost };
  }
  if (params.creditsAvailable < cost) {
    return { ok: false, reason: `Insufficient credits. Need ${cost.toLocaleString('en-US')} FC.`, cost };
  }
  return { ok: true, cost };
}

/**
 * Computes live countdown to the next Monday 09:00 UTC weekly drop.
 */
export function computeWeeklyDropCountdown(nowMs: number = Date.now()): CountdownParts {
  const now = new Date(nowMs);
  const next = new Date(nowMs);
  const day = now.getUTCDay(); // 0=Sun, 1=Mon...
  let daysUntilMon = (8 - day) % 7;
  if (daysUntilMon === 0 && now.getUTCHours() >= 9) {
    daysUntilMon = 7;
  }
  next.setUTCDate(now.getUTCDate() + daysUntilMon);
  next.setUTCHours(9, 0, 0, 0);

  const diffSec = Math.max(0, Math.floor((next.getTime() - nowMs) / 1000));
  const days = Math.floor(diffSec / 86400);
  const hours = Math.floor((diffSec % 86400) / 3600);
  const minutes = Math.floor((diffSec % 3600) / 60);
  const seconds = diffSec % 60;

  const pad = (n: number) => String(n).padStart(2, '0');
  const label = `${days}d ${pad(hours)}h ${pad(minutes)}m ${pad(seconds)}s`;
  return { days, hours, minutes, seconds, label };
}

export type LeaderboardSort = 'portfolio' | 'steals' | 'contributors';

export function computeLeaderboard(
  rivals: readonly ArenaCompetitor[],
  currentUser: {
    id?: string;
    name: string;
    handle: string;
    studio: string;
    tracksHeld: number;
    portfolioValue: number;
    stealsWon: number;
    ideasSubmitted: number;
    weeklyPoints: number;
    tierLabel: ArenaCompetitor['tierLabel'];
  } | null,
  sortBy: LeaderboardSort
): Array<ArenaCompetitor & { rank: number }> {
  const currentUserId = currentUser?.id || 'current-user';
  const filteredRivals = currentUser?.id
    ? rivals.filter((r) => r.id !== currentUser.id)
    : [...rivals];

  const merged: ArenaCompetitor[] = [...filteredRivals];

  if (currentUser) {
    const hasActivity =
      currentUser.tracksHeld > 0 ||
      currentUser.stealsWon > 0 ||
      currentUser.ideasSubmitted > 0 ||
      currentUser.weeklyPoints > 0 ||
      Boolean(currentUser.id);
    if (hasActivity) {
      merged.push({
        id: currentUserId,
        name: currentUser.name,
        handle: currentUser.handle,
        studio: currentUser.studio,
        tracksHeld: currentUser.tracksHeld,
        portfolioValue: currentUser.portfolioValue,
        stealsWon: currentUser.stealsWon,
        ideasSubmitted: currentUser.ideasSubmitted,
        weeklyPoints: currentUser.weeklyPoints,
        tierLabel: currentUser.tierLabel,
        isCurrentUser: true,
      });
    }
  }

  merged.sort((a, b) => {
    if (sortBy === 'steals') {
      return b.stealsWon - a.stealsWon || b.portfolioValue - a.portfolioValue;
    }
    if (sortBy === 'contributors') {
      return b.weeklyPoints - a.weeklyPoints || b.ideasSubmitted - a.ideasSubmitted;
    }
    return b.portfolioValue - a.portfolioValue || b.tracksHeld - a.tracksHeld;
  });

  return merged.map((entry, idx) => ({ ...entry, rank: idx + 1 }));
}

export function formatCredits(amount: number): string {
  return `${Math.round(amount).toLocaleString('en-US')} FC`;
}

export function formatRelativeTime(timestampMs: number, nowMs: number = Date.now()): string {
  const diffSec = Math.max(0, Math.floor((nowMs - timestampMs) / 1000));
  if (diffSec < 60) return 'just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  return `${Math.floor(diffSec / 86400)}d ago`;
}
