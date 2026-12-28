import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowUp,
  Clapperboard,
  Compass,
  Flame,
  Minimize2,
  Search,
} from 'lucide-react';
import type { ArenaTab } from './ArenaView';

interface JumpStop {
  id: string;
  label: string;
}

const EXPLORE_STOPS: JumpStop[] = [
  { id: 'matchmaker', label: 'Matchmaker' },
  { id: 'arena-teaser', label: 'Arena & Ranks' },
  { id: 'explorer', label: 'Explorer' },
  { id: 'playbook', label: 'Startup Guide' },
  { id: 'founder-stories', label: 'Founder Stories' },
  { id: 'yc-news', label: 'YC News' },
  { id: 'automations', label: 'Automations' },
  { id: 'plans', label: 'Plans & ROI' },
];

interface Props {
  streakDays: number;
  onOpenCommandPalette: () => void;
  onOpenArenaTab: (tab: ArenaTab) => void;
  onOpenPulse?: () => void;
}

export function FloatingExploreDock({
  streakDays,
  onOpenCommandPalette,
  onOpenArenaTab,
  onOpenPulse,
}: Props) {
  const [expanded, setExpanded] = useState(false);
  const [activeId, setActiveId] = useState<string>('matchmaker');
  const [pastHero, setPastHero] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setPastHero(window.scrollY > 360);
      let current = EXPLORE_STOPS[0].id;
      for (const stop of EXPLORE_STOPS) {
        const el = document.getElementById(stop.id);
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.top <= 240) {
          current = stop.id;
        }
      }
      setActiveId(current);
    };

    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  if (!pastHero) return null;

  const activeStop = EXPLORE_STOPS.find((s) => s.id === activeId) ?? EXPLORE_STOPS[0];

  return (
    <div className="hidden 2xl:flex fixed bottom-4 left-4 z-30 pointer-events-none">
      <AnimatePresence mode="wait">
        {!expanded ? (
          <motion.div
            key="dock-pill"
            aria-label="Floating section navigator"
            initial={{ opacity: 0, y: 8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.96 }}
            transition={{ duration: 0.18 }}
            className="pointer-events-auto h-10 p-1 rounded-full border border-[#E5E7EB] bg-white/95 backdrop-blur-md shadow-[0_8px_24px_rgba(17,19,24,0.12)] inline-flex items-center gap-1"
          >
            <button
              type="button"
              onClick={() => setExpanded(true)}
              className="h-8 px-3 rounded-full hover:bg-[#FFF4EE] text-xs font-semibold text-[#111318] inline-flex items-center gap-1.5 transition-colors"
              title="Open quick section map"
            >
              <Compass className="w-3.5 h-3.5 text-[#F26522]" />
              <span>{activeStop.label}</span>
            </button>
            <span className="h-4 w-px bg-[#E5E7EB]" aria-hidden="true" />
            <button
              type="button"
              onClick={onOpenCommandPalette}
              title="Quick Jump (⌘K)"
              className="h-8 px-2.5 rounded-full hover:bg-[#F3F4F6] text-[11px] font-mono text-[#4B5563] hover:text-[#111318] inline-flex items-center gap-1 transition-colors"
            >
              <Search className="w-3 h-3" />
              <span>⌘K</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenArenaTab('leaderboard')}
              title="Daily Streak & Leaderboard"
              className="h-8 px-2.5 rounded-full hover:bg-[#FFF4EE] text-[11px] font-mono text-[#4B5563] hover:text-[#F26522] inline-flex items-center gap-1 transition-colors"
            >
              <Flame className="w-3 h-3 text-[#F26522]" />
              <span>{streakDays}d</span>
            </button>
            <button
              type="button"
              onClick={() => (onOpenPulse ? onOpenPulse() : onOpenArenaTab('community'))}
              title="Open Founder Pulse vertical feed"
              className="h-8 px-3 rounded-full bg-[#111318] hover:bg-[#252932] text-white text-[11px] font-semibold inline-flex items-center gap-1 transition-colors"
            >
              <Clapperboard className="w-3 h-3" />
              <span>Pulse</span>
            </button>
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              aria-label="Scroll to top"
              title="Back to top"
              className="w-8 h-8 rounded-full hover:bg-[#F3F4F6] text-[#4B5563] hover:text-[#111318] inline-flex items-center justify-center transition-colors"
            >
              <ArrowUp className="w-3.5 h-3.5" />
            </button>
          </motion.div>
        ) : (
          <motion.aside
            key="dock-rail"
            aria-label="Floating section navigator"
            initial={{ opacity: 0, y: 12, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.97 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="pointer-events-auto rounded-2xl border border-[#E5E7EB] bg-white/95 backdrop-blur-md shadow-[0_12px_36px_rgba(17,19,24,0.14)] p-2.5 w-[200px] space-y-2"
          >
            <div className="flex items-center justify-between px-2 pt-0.5">
              <span className="text-[10px] font-mono uppercase tracking-wider text-[#6B7280]">
                Quick Explore
              </span>
              <button
                type="button"
                onClick={() => setExpanded(false)}
                aria-label="Minimize quick explore bar"
                className="p-1 rounded-md text-[#6B7280] hover:text-[#111318] hover:bg-[#F3F4F6] transition-colors"
              >
                <Minimize2 className="w-3 h-3" />
              </button>
            </div>

            <nav className="space-y-0.5" aria-label="Homepage sections">
              {EXPLORE_STOPS.map((stop) => {
                const isActive = activeId === stop.id;
                return (
                  <button
                    key={stop.id}
                    type="button"
                    onClick={() => {
                      setExpanded(false);
                      document
                        .getElementById(stop.id)
                        ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    }}
                    className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs transition-colors flex items-center justify-between gap-2 ${
                      isActive
                        ? 'bg-[#FFF4EE] text-[#F26522] font-semibold'
                        : 'text-[#4B5563] hover:text-[#111318] hover:bg-[#F6F7F9]'
                    }`}
                  >
                    <span className="truncate">{stop.label}</span>
                    {isActive && (
                      <span className="w-1.5 h-1.5 rounded-full bg-[#F26522] shrink-0" />
                    )}
                  </button>
                );
              })}
            </nav>

            <div className="pt-2 border-t border-[#E5E7EB] grid grid-cols-3 gap-1">
              <button
                type="button"
                onClick={() => {
                  setExpanded(false);
                  onOpenCommandPalette();
                }}
                title="Quick Jump (⌘K)"
                className="h-8 rounded-lg border border-[#E5E7EB] hover:border-[#D1D5DB] text-[#4B5563] hover:text-[#111318] inline-flex items-center justify-center gap-1 text-[11px] font-mono"
              >
                <Search className="w-3 h-3" />
                <span>⌘K</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenArenaTab('leaderboard')}
                title="Daily Streak & Leaderboard"
                className="h-8 rounded-lg border border-[#E5E7EB] hover:border-[#F26522]/60 text-[#4B5563] hover:text-[#F26522] inline-flex items-center justify-center gap-1 text-[11px] font-mono"
              >
                <Flame className="w-3 h-3 text-[#F26522]" />
                <span>{streakDays}d</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setExpanded(false);
                  if (onOpenPulse) onOpenPulse();
                  else onOpenArenaTab('community');
                }}
                title="Open Founder Pulse vertical feed"
                className="h-8 rounded-lg bg-[#111318] hover:bg-[#252932] text-white inline-flex items-center justify-center gap-1 text-[11px] font-semibold"
              >
                <Clapperboard className="w-3 h-3" />
                <span>Pulse</span>
              </button>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>
    </div>
  );
}
