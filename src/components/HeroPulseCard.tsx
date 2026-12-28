import { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight, Flame, Gavel, MessageSquare, Sparkles } from 'lucide-react';
import { WEEKLY_DROPS } from '../data/arena';
import { ALL_VENTURES } from '../data/ventures';
import {
  computeNextMinBid,
  computeWeeklyDropCountdown,
  formatCredits,
  type ArenaTrackLot,
} from '../utils/arena';
import { getTodayDayKey, type CommunityPost } from '../utils/community';
import { computeStartupMatch, type FounderDomain } from '../utils/entitlements';

interface Props {
  lots: ArenaTrackLot[];
  streakDays: number;
  lastCheckInDay: string | null;
  communityPosts: CommunityPost[];
  onOpenArenaTab: (tab: 'auctions' | 'drops' | 'leaderboard' | 'community') => void;
  onJumpMatchmaker: () => void;
  onOpenTrack: (trackNumber: number) => void;
}

type PulseTab = 'drop' | 'streak' | 'fit';

const QUICK_EDGES: Array<{ id: FounderDomain; label: string }> = [
  { id: 'ai-infra', label: 'AI' },
  { id: 'space-hardware', label: 'Robotics' },
  { id: 'finance-saas', label: 'Fintech' },
  { id: 'science-bio', label: 'Bio' },
];

export function HeroPulseCard({
  lots,
  streakDays,
  lastCheckInDay,
  communityPosts,
  onOpenArenaTab,
  onJumpMatchmaker,
  onOpenTrack,
}: Props) {
  const [tab, setTab] = useState<PulseTab>('drop');
  const [countdown, setCountdown] = useState(() => computeWeeklyDropCountdown());
  const [edge, setEdge] = useState<FounderDomain>('ai-infra');

  useEffect(() => {
    const id = window.setInterval(() => setCountdown(computeWeeklyDropCountdown()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const nextDrop = WEEKLY_DROPS.find((d) => d.status === 'upcoming') ?? WEEKLY_DROPS[0];
  const topLot = useMemo(
    () =>
      [...lots].sort(
        (a, b) => b.currentBid - a.currentBid || a.ventureNumber - b.ventureNumber
      )[0] ?? null,
    [lots]
  );
  const checkedInToday = lastCheckInDay === getTodayDayKey();
  const quickMatch = useMemo(
    () =>
      computeStartupMatch(ALL_VENTURES, {
        domain: edge,
        team: 'small',
        goal: 'fast-revenue',
      }).topMatch,
    [edge]
  );

  return (
    <motion.aside
      aria-label="Live workspace snapshot"
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: [0, -4, 0] }}
      transition={{
        opacity: { duration: 0.4, ease: [0.16, 1, 0.3, 1] },
        y: { duration: 5.5, repeat: Infinity, ease: 'easeInOut' },
      }}
      className="hidden lg:flex flex-col rounded-2xl border border-white/15 bg-[#0F1218]/78 backdrop-blur-xl shadow-[0_24px_60px_rgba(0,0,0,0.42)] p-5 text-white gap-4"
    >
      {/* Switcher */}
      <div
        role="tablist"
        aria-label="Live snapshot tabs"
        className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-white/8 border border-white/10"
      >
        {(
          [
            { id: 'drop', label: 'Live Drop', icon: Gavel },
            { id: 'streak', label: 'Streak', icon: Flame },
            { id: 'fit', label: 'Quick Fit', icon: Sparkles },
          ] as const
        ).map(({ id, label, icon: Icon }) => {
          const active = tab === id;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(id)}
              className={`h-8 px-2.5 rounded-lg text-[11px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                active
                  ? 'bg-[#F26522] text-white'
                  : 'text-white/70 hover:text-white hover:bg-white/8'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span>{label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab Panel */}
      <div className="min-h-[168px] flex flex-col justify-between">
        <AnimatePresence mode="wait">
          {tab === 'drop' && (
            <motion.div
              key="drop"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.16 }}
              className="flex flex-col justify-between h-full gap-4"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                  <span className="text-[#FFA072]">Next Monday drop</span>
                  <span className="text-white/85 tabular-nums">{countdown.label}</span>
                </div>
                <h2 className="text-base font-semibold leading-snug text-white">
                  {nextDrop?.title ?? 'Weekly YC Request-for-Startups Drop'}
                </h2>
                <p className="text-xs text-white/70 leading-relaxed">
                  {topLot
                    ? topLot.currentBid > 0
                      ? `Top live bid: ${topLot.title} at ${formatCredits(topLot.currentBid)}.`
                      : `Open track ready: ${topLot.title} starts at ${computeNextMinBid(0)} FC.`
                    : 'Fresh startup dossiers unlock every Monday.'}
                </p>
              </div>
              <div className="flex items-center justify-between gap-2 pt-3 border-t border-white/10">
                <span className="text-[11px] font-mono text-white/55 tabular-nums">
                  {nextDrop?.trackCode ?? 'Weekly edition'}
                </span>
                <button
                  type="button"
                  onClick={() => onOpenArenaTab('drops')}
                  className="text-xs font-semibold text-[#FFA072] hover:text-white inline-flex items-center gap-1 transition-colors whitespace-nowrap"
                >
                  Inspect drop
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </motion.div>
          )}

          {tab === 'streak' && (
            <motion.div
              key="streak"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.16 }}
              className="flex flex-col justify-between h-full gap-4"
            >
              <div className="space-y-3">
                <div className="flex items-baseline justify-between gap-3">
                  <div>
                    <div className="text-[11px] font-mono text-[#FFA072]">Daily Momentum</div>
                    <div className="text-2xl font-semibold font-mono tabular-nums text-white mt-0.5">
                      {streakDays}d streak
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-[11px] font-mono text-white/55">Today</div>
                    <div className="text-xs font-semibold text-white mt-0.5">
                      {checkedInToday ? 'Checked in' : '+50 FC ready'}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 text-xs text-white/75 pt-1">
                  <MessageSquare className="w-3.5 h-3.5 text-[#FFA072] shrink-0" />
                  <span className="truncate">
                    {communityPosts.length > 0
                      ? `${communityPosts.length} live founder ${
                          communityPosts.length === 1 ? 'post' : 'posts'
                        } in Community Hub`
                      : 'Community Hub is live — share your first launch update'}
                  </span>
                </div>
              </div>
              <div className="flex items-center justify-between gap-2 pt-3 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => onOpenArenaTab('community')}
                  className="text-xs font-medium text-white/75 hover:text-white transition-colors whitespace-nowrap"
                >
                  Open Community
                </button>
                <button
                  type="button"
                  onClick={() => onOpenArenaTab('leaderboard')}
                  className="text-xs font-semibold text-[#FFA072] hover:text-white inline-flex items-center gap-1 transition-colors whitespace-nowrap"
                >
                  Leaderboard
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </motion.div>
          )}

          {tab === 'fit' && (
            <motion.div
              key="fit"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.16 }}
              className="flex flex-col justify-between h-full gap-3.5"
            >
              <div className="space-y-2.5">
                <div className="grid grid-cols-4 gap-1">
                  {QUICK_EDGES.map((item) => {
                    const active = edge === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setEdge(item.id)}
                        className={`h-7 rounded-md text-[11px] font-medium transition-colors whitespace-nowrap ${
                          active
                            ? 'bg-white text-[#111318]'
                            : 'bg-white/8 text-white/75 hover:bg-white/16 hover:text-white'
                        }`}
                      >
                        {item.label}
                      </button>
                    );
                  })}
                </div>
                <div>
                  <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                    <span className="text-[#FFA072]">
                      Track #{String(quickMatch.venture.number).padStart(2, '0')}
                    </span>
                    <span className="text-white/75 tabular-nums">
                      ${quickMatch.venture.tamBillions}B TAM
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenTrack(quickMatch.venture.number)}
                    className="mt-1 text-left text-sm font-semibold text-white hover:text-[#FFA072] transition-colors leading-snug line-clamp-2"
                  >
                    {quickMatch.venture.title}
                  </button>
                </div>
              </div>
              <div className="flex items-center justify-between gap-2 pt-3 border-t border-white/10">
                <span className="text-[11px] font-mono text-white/60 tabular-nums">
                  First rev · {quickMatch.timeToFirstRevenue}
                </span>
                <button
                  type="button"
                  onClick={onJumpMatchmaker}
                  className="text-xs font-semibold text-[#FFA072] hover:text-white inline-flex items-center gap-1 transition-colors whitespace-nowrap"
                >
                  Full match
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.aside>
  );
}
