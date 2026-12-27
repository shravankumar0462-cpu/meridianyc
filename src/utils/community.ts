export type CommunityCategory = 'win' | 'feedback' | 'teammate' | 'launch';

export interface CommunityCategoryMeta {
  id: CommunityCategory;
  label: string;
  description: string;
}

export const COMMUNITY_CATEGORIES: CommunityCategoryMeta[] = [
  { id: 'win', label: 'Win', description: 'Customer signed, pilot booked, or revenue milestone' },
  { id: 'feedback', label: 'Feedback', description: 'Ask founders to tear down pricing, pitch, or thesis' },
  { id: 'teammate', label: 'Teammate', description: 'Find a technical or GTM co-builder for a track' },
  { id: 'launch', label: 'Launch', description: 'Share an MVP, waitlist, or intake form going live' },
];

export interface CommunityPost {
  id: string;
  authorId: string;
  authorName: string;
  authorHandle: string;
  tierLabel: 'Free Preview' | 'Starter' | 'Growth' | 'Enterprise';
  category: CommunityCategory;
  title: string;
  body: string;
  trackCode?: string;
  linkUrl?: string;
  likesCount: number;
  createdAtMs: number;
}

export function getTodayDayKey(nowMs: number = Date.now()): string {
  const d = new Date(nowMs);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function getYesterdayDayKey(nowMs: number = Date.now()): string {
  return getTodayDayKey(nowMs - 86_400_000);
}

export interface StreakUpdateResult {
  alreadyCheckedIn: boolean;
  nextStreakDays: number;
  nextLongestStreak: number;
  bonusCredits: number;
  streakBadge: string;
  lastCheckInDay: string;
}

export function getStreakBadgeLabel(days: number): string {
  const safe = Math.max(0, Math.floor(days));
  if (safe >= 30) return 'Unstoppable';
  if (safe >= 14) return 'Founding Operator';
  if (safe >= 7) return '7-Day Momentum';
  if (safe >= 3) return 'Consistent';
  if (safe >= 1) return 'Active Today';
  return 'Start Streak';
}

export function getDailyStreakBonus(nextStreakDays: number): number {
  if (nextStreakDays >= 7) return 200;
  if (nextStreakDays >= 3) return 100;
  return 50;
}

export function computeStreakUpdate(
  current: {
    streakDays: number;
    longestStreak: number;
    lastCheckInDay?: string | null;
  },
  nowMs: number = Date.now()
): StreakUpdateResult {
  const today = getTodayDayKey(nowMs);
  const yesterday = getYesterdayDayKey(nowMs);
  const prevDays = Math.max(0, Math.floor(current.streakDays || 0));
  const prevLongest = Math.max(prevDays, Math.floor(current.longestStreak || 0));

  if (current.lastCheckInDay === today) {
    return {
      alreadyCheckedIn: true,
      nextStreakDays: Math.max(1, prevDays),
      nextLongestStreak: Math.max(1, prevLongest),
      bonusCredits: 0,
      streakBadge: getStreakBadgeLabel(Math.max(1, prevDays)),
      lastCheckInDay: today,
    };
  }

  const nextStreakDays = current.lastCheckInDay === yesterday ? prevDays + 1 : 1;
  const nextLongestStreak = Math.max(prevLongest, nextStreakDays);
  const bonusCredits = getDailyStreakBonus(nextStreakDays);

  return {
    alreadyCheckedIn: false,
    nextStreakDays,
    nextLongestStreak,
    bonusCredits,
    streakBadge: getStreakBadgeLabel(nextStreakDays),
    lastCheckInDay: today,
  };
}

export function isValidHttpsUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return true;
  if (!trimmed.startsWith('https://')) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' && parsed.hostname.includes('.');
  } catch {
    return false;
  }
}

export function validateCommunityPostInput(input: {
  title: string;
  body: string;
  category: CommunityCategory;
  trackCode?: string;
  linkUrl?: string;
}): { ok: boolean; error?: string } {
  const title = input.title.trim();
  const body = input.body.trim();
  if (title.length < 4) return { ok: false, error: 'Add a short headline (at least 4 characters).' };
  if (title.length > 120) return { ok: false, error: 'Headline must be 120 characters or fewer.' };
  if (body.length < 12) return { ok: false, error: 'Share a bit more context (at least 12 characters).' };
  if (body.length > 1000) return { ok: false, error: 'Post body must be 1,000 characters or fewer.' };
  if (!COMMUNITY_CATEGORIES.some((c) => c.id === input.category)) {
    return { ok: false, error: 'Select a valid post category.' };
  }
  if (input.linkUrl && input.linkUrl.trim() && !isValidHttpsUrl(input.linkUrl)) {
    return { ok: false, error: 'Optional link must be a valid https:// URL.' };
  }
  return { ok: true };
}

export function buildArenaRankShareText(params: {
  rank: number | null;
  portfolioValueFc: number;
  stealsWon: number;
  streakDays: number;
  handle: string;
}): string {
  const rankPart = params.rank ? `Ranked #${params.rank}` : 'Building live';
  const streakPart = params.streakDays > 0 ? ` · ${params.streakDays}-day streak` : '';
  return `${rankPart} on Meridian Arena (${params.handle}) with ${params.portfolioValueFc.toLocaleString('en-US')} FC staked across YC startup tracks, ${params.stealsWon} steals won${streakPart}.`;
}

export function buildStreakShareText(streakDays: number, handle: string): string {
  return `Hit a ${streakDays}-day builder streak (${getStreakBadgeLabel(streakDays)}) on Meridian (${handle}) — validating YC startup ideas daily.`;
}

export function buildXShareHref(text: string, url: string): string {
  const params = new URLSearchParams({ text, url });
  return `https://twitter.com/intent/tweet?${params.toString()}`;
}

export function buildLinkedInShareHref(url: string): string {
  const params = new URLSearchParams({ url });
  return `https://www.linkedin.com/sharing/share-offsite/?${params.toString()}`;
}
