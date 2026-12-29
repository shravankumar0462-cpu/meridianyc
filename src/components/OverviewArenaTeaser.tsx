import { useEffect, useState } from 'react';
import { ArrowRight, Flame, Gavel, Lock, MessageSquare, Trophy, Zap } from 'lucide-react';
import { WEEKLY_DROPS } from '../data/arena';
import {
  computeNextMinBid,
  computeWeeklyDropCountdown,
  formatCredits,
  type ArenaCompetitor,
  type ArenaTrackLot,
} from '../utils/arena';
import { getTodayDayKey, type CommunityPost } from '../utils/community';
import { hasTierAccess, type SubscriptionTier } from '../utils/entitlements';

interface Props {
  tier: SubscriptionTier;
  lots: ArenaTrackLot[];
  profiles: ArenaCompetitor[];
  streakDays?: number;
  lastCheckInDay?: string | null;
  communityPosts?: CommunityPost[];
  onOpenArena: () => void;
  onOpenArenaTab?: (tab: 'auctions' | 'drops' | 'leaderboard' | 'community') => void;
  onTriggerUpgrade: () => void;
}

export function OverviewArenaTeaser({
  tier,
  lots,
  profiles,
  streakDays = 0,
  lastCheckInDay = null,
  communityPosts = [],
  onOpenArena,
  onOpenArenaTab,
  onTriggerUpgrade,
}: Props) {
  const [countdown, setCountdown] = useState(() => computeWeeklyDropCountdown());

  useEffect(() => {
    const id = window.setInterval(() => setCountdown(computeWeeklyDropCountdown()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const topLots = [...lots]
    .sort((a, b) => b.currentBid - a.currentBid || a.ventureNumber - b.ventureNumber)
    .slice(0, 3);
  const topLeaders = [...profiles]
    .sort((a, b) => b.portfolioValue - a.portfolioValue || b.weeklyPoints - a.weeklyPoints)
    .slice(0, 3);
  const nextDrop = WEEKLY_DROPS.find((d) => d.status === 'upcoming');
  const unlocked = hasTierAccess(tier, 'starter');
  const latestPost = communityPosts[0] ?? null;
  const checkedInToday = lastCheckInDay === getTodayDayKey();

  return (
    <section id="arena-teaser" className="scroll-mt-24 max-w-[1360px] mx-auto px-6 space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <div className="text-xs font-mono text-[#F26522]">
            Arena · Next weekly drop in {countdown.label}
          </div>
          <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#111318]">
            Compete for the hottest startup tracks
          </h2>
          <p className="text-sm text-[#4B5563] max-w-2xl">
            Every bid, steal, shield, and upvote saves to Firestore for signed-in accounts. Claim an open track, open Monday drop dossiers, and climb the leaderboard.
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenArena}
          className="h-10 px-5 rounded-lg bg-[#111318] hover:bg-[#1F2937] text-white text-xs font-semibold inline-flex items-center gap-2 transition-colors self-start md:self-auto whitespace-nowrap"
        >
          Enter Arena
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Hot Auctions Preview */}
        <div className="lg:col-span-7 rounded-xl border border-[#E5E7EB] bg-white p-6 flex flex-col justify-between gap-5">
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-3">
              <div className="text-sm font-semibold text-[#111318] inline-flex items-center gap-2">
                <Gavel className="w-4 h-4 text-[#F26522]" />
                {topLots.some((l) => l.currentBid > 0)
                  ? 'Highest-value claims'
                  : 'Open tracks ready to claim'}
              </div>
              <span className="text-[11px] font-mono text-[#6B7280]">Firestore board</span>
            </div>

            <div className="divide-y divide-[#F0F1F4]">
              {topLots.map((lot) => {
                const isUnclaimed = lot.currentBid <= 0;
                const nextMin = computeNextMinBid(lot.currentBid);
                return (
                  <div
                    key={lot.ventureNumber}
                    className="py-3.5 flex items-center justify-between gap-4"
                  >
                    <div className="min-w-0">
                      <div className="text-[11px] font-mono text-[#6B7280]">
                        #{String(lot.ventureNumber).padStart(2, '0')} ·{' '}
                        {isUnclaimed
                          ? 'Unclaimed'
                          : `Held by ${lot.isUserHolder ? 'You' : lot.holderName}`}
                      </div>
                      <div className="text-sm font-semibold text-[#111318] truncate">
                        {lot.title}
                      </div>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <div className="text-right font-mono tabular-nums">
                        <div className="text-sm font-semibold text-[#111318]">
                          {isUnclaimed ? `${nextMin} FC` : formatCredits(lot.currentBid)}
                        </div>
                        <div className="text-[11px] text-[#6B7280]">
                          {isUnclaimed
                            ? 'Opening bid'
                            : `${lot.stealsCount} ${lot.stealsCount === 1 ? 'steal' : 'steals'}`}
                        </div>
                      </div>
                      {isUnclaimed ? (
                        <button
                          type="button"
                          onClick={onOpenArena}
                          className="h-8 px-3 rounded-lg bg-[#111318] hover:bg-[#1F2937] text-white text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap"
                        >
                          Claim
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => (unlocked ? onOpenArena() : onTriggerUpgrade())}
                          className="h-8 px-3 rounded-lg bg-[#FFF4EE] hover:bg-[#FFE8DC] border border-[#F26522]/30 text-[#C2410C] dark:text-[#FF8A4C] text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap"
                        >
                          {unlocked ? <Zap className="w-3 h-3" /> : <Lock className="w-3 h-3" />}
                          Steal
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {nextDrop && (
            <div className="rounded-lg bg-[#F6F7F9] border border-[#E5E7EB] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-[11px] font-mono text-[#F26522]">
                  {nextDrop.weekLabel} · {nextDrop.trackCode}
                </div>
                <div className="text-sm font-semibold text-[#111318] truncate">
                  {nextDrop.title}
                </div>
              </div>
              <button
                type="button"
                onClick={() => (onOpenArenaTab ? onOpenArenaTab('drops') : onOpenArena())}
                className="text-xs font-semibold text-[#111318] hover:text-[#F26522] inline-flex items-center gap-1 whitespace-nowrap shrink-0"
              >
                Inspect drop
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>

        {/* Real Leaderboard Top 3 Preview + Live Streak & Community Pulse */}
        <div className="lg:col-span-5 rounded-xl border border-[#E5E7EB] bg-white p-6 flex flex-col justify-between gap-5">
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-3">
              <div className="text-sm font-semibold text-[#111318] inline-flex items-center gap-2">
                <Trophy className="w-4 h-4 text-[#F26522]" />
                Top studios this week
              </div>
              <span className="text-[11px] font-mono text-[#6B7280]">Leaderboard</span>
            </div>

            {topLeaders.length === 0 ? (
              <div className="rounded-lg border border-dashed border-[#D1D5DB] bg-[#F9FAFB] px-4 py-5 space-y-2">
                <p className="text-sm font-semibold text-[#111318]">Claim the opening #01 spot</p>
                <p className="text-xs text-[#4B5563] leading-relaxed">
                  No seeded bots or placeholder studios. Sign in and place a 100 FC opening claim on any track to appear here.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-[#F0F1F4]">
                {topLeaders.map((leader, idx) => (
                  <div key={leader.id} className="py-3 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="text-xs font-mono font-semibold text-[#6B7280] tabular-nums w-6">
                        #0{idx + 1}
                      </span>
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-[#111318] truncate">
                          {leader.name}
                        </div>
                        <div className="text-[11px] text-[#6B7280] truncate">
                          {leader.studio} · {leader.stealsWon}{' '}
                          {leader.stealsWon === 1 ? 'steal' : 'steals'}
                        </div>
                      </div>
                    </div>
                    <div className="font-mono text-sm font-semibold tabular-nums text-[#F26522] shrink-0">
                      {formatCredits(leader.portfolioValue)}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Real Live Streak & Community Thread Snapshot */}
            <div className="rounded-lg border border-[#E5E7EB] bg-[#F6F7F9] p-3.5 space-y-2">
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="inline-flex items-center gap-1.5 font-mono font-semibold text-[#111318]">
                  <Flame className="w-3.5 h-3.5 text-[#F26522]" />
                  {streakDays}d streak
                  <span className="font-normal text-[#6B7280]">
                    · {checkedInToday ? 'Checked in today' : '+50 FC waiting'}
                  </span>
                </span>
                {communityPosts.length > 0 && (
                  <span className="inline-flex items-center gap-1 font-mono text-[#6B7280]">
                    <MessageSquare className="w-3 h-3 text-[#F26522]" />
                    {communityPosts.length} {communityPosts.length === 1 ? 'post' : 'posts'}
                  </span>
                )}
              </div>
              {latestPost ? (
                <p className="text-xs text-[#4B5563] truncate">
                  <span className="font-semibold text-[#111318]">{latestPost.authorName}:</span>{' '}
                  {latestPost.title}
                </p>
              ) : (
                <p className="text-xs text-[#4B5563]">
                  Start the first founder thread — share a milestone, feedback ask, or launch update.
                </p>
              )}
            </div>
          </div>

          <div className="space-y-2.5">
            <button
              type="button"
              onClick={() => (onOpenArenaTab ? onOpenArenaTab('leaderboard') : onOpenArena())}
              className="w-full h-10 rounded-lg border border-[#D1D5DB] hover:bg-[#F3F4F6] text-xs font-semibold text-[#111318] inline-flex items-center justify-center gap-1.5 transition-colors"
            >
              View Leaderboard & Daily Streak
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => (onOpenArenaTab ? onOpenArenaTab('community') : onOpenArena())}
              className="w-full h-9 rounded-lg bg-[#FFF4EE] hover:bg-[#FFE8DC] border border-[#F26522]/30 text-xs font-semibold text-[#C2410C] dark:text-[#FF8A4C] inline-flex items-center justify-center gap-1.5 transition-colors"
            >
              Join Founder Community Talk
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
