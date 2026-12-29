import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Compass,
  HelpCircle,
  MessageSquare,
  RotateCcw,
  X,
} from 'lucide-react';
import { KIP_MASCOT_URL } from '../data/arena';
import {
  KIP_QUICK_ANSWERS,
  TOUR_STOPS,
  VIEW_GUIDE_HINTS,
  type GuideViewId,
} from '../utils/engagement';
import { getTierDisplayLabel, type SubscriptionTier } from '../utils/entitlements';

const TOUR_STORAGE_KEY = 'meridian_kip_tour_v1';

interface Props {
  activeView: GuideViewId;
  tier: SubscriptionTier;
  onNavigateView: (view: GuideViewId, sectionId?: string) => void;
  onOpenUpgrade: () => void;
}

export function KipTourGuide({ activeView, tier, onNavigateView, onOpenUpgrade }: Props) {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<'tour' | 'guide'>('guide');
  const [stepIdx, setStepIdx] = useState(0);
  const [completed, setCompleted] = useState(() => {
    try {
      return localStorage.getItem(TOUR_STORAGE_KEY) === 'done';
    } catch {
      return false;
    }
  });
  const [activeAnswerId, setActiveAnswerId] = useState<string | null>(null);
  const [showGreetingBubble, setShowGreetingBubble] = useState(false);

  // Subtle one-time greeting bubble on desktop only after user scrolls past the hero
  useEffect(() => {
    if (completed) return;
    let shown = false;
    let hideTimer: number | undefined;
    const onScroll = () => {
      if (shown || window.scrollY < 280) return;
      shown = true;
      setShowGreetingBubble(true);
      hideTimer = window.setTimeout(() => setShowGreetingBubble(false), 5000);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (hideTimer) window.clearTimeout(hideTimer);
    };
  }, [completed]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const stop = TOUR_STOPS[stepIdx] ?? TOUR_STOPS[0];
  const viewHint = VIEW_GUIDE_HINTS[activeView] ?? VIEW_GUIDE_HINTS.overview;
  const activeAnswer = KIP_QUICK_ANSWERS.find((q) => q.id === activeAnswerId) ?? null;

  const goToStep = (idx: number) => {
    const clamped = Math.max(0, Math.min(TOUR_STOPS.length - 1, idx));
    setStepIdx(clamped);
    const next = TOUR_STOPS[clamped];
    onNavigateView(next.view, next.sectionId);
  };

  const handleStartTour = () => {
    setMode('tour');
    setOpen(true);
    setShowGreetingBubble(false);
    goToStep(0);
  };

  const handleFinishTour = () => {
    setCompleted(true);
    try {
      localStorage.setItem(TOUR_STORAGE_KEY, 'done');
    } catch {
      // Ignore storage error
    }
    setMode('guide');
    setOpen(false);
  };

  const handleToggleOpen = () => {
    setShowGreetingBubble(false);
    setOpen((prev) => !prev);
  };

  const progressPct = ((stepIdx + 1) / TOUR_STOPS.length) * 100;

  return (
    <div className="fixed bottom-4 right-4 sm:bottom-5 sm:right-5 z-40 flex flex-col items-end gap-2.5 pointer-events-none">
      {/* Interactive Guided Tour / Context Panel */}
      <AnimatePresence>
        {open && (
          <motion.section
            role="dialog"
            aria-label="Kip interactive tour guide"
            initial={{ opacity: 0, y: 14, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.96 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="pointer-events-auto w-[min(350px,calc(100vw-2rem))] rounded-2xl border border-[#DCE2DC] bg-white shadow-[0_18px_50px_rgba(17,19,24,0.16)] overflow-hidden"
          >
            {/* Header */}
            <div className="px-4 py-3.5 bg-[#F2F3ED] border-b border-[#DCE2DC] flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl overflow-hidden border border-[#DCE2DC] bg-white shrink-0">
                  <img
                    src={KIP_MASCOT_URL}
                    alt="Kip"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-[#172321] leading-tight truncate">
                    Kip · Site Guide
                  </div>
                  <div className="text-[11px] font-mono text-[#68736F] leading-tight">
                    {getTierDisplayLabel(tier)}
                    {completed ? ' · Tour done' : ''}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Minimize Kip guide"
                className="w-7 h-7 rounded-lg hover:bg-[#DCE2DC] text-[#43504C] inline-flex items-center justify-center shrink-0 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Mode Switch */}
            <div className="px-4 pt-3">
              <div className="grid grid-cols-2 p-1 rounded-lg bg-[#EAECE5] border border-[#DCE2DC] gap-1">
                <button
                  type="button"
                  onClick={() => setMode('tour')}
                  className={`h-8 rounded-md text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors ${
                    mode === 'tour'
                      ? 'bg-white text-[#172321] shadow-xs'
                      : 'text-[#43504C] hover:text-[#172321]'
                  }`}
                >
                  <Compass className="w-3.5 h-3.5" />
                  Site Tour
                </button>
                <button
                  type="button"
                  onClick={() => setMode('guide')}
                  className={`h-8 rounded-md text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors ${
                    mode === 'guide'
                      ? 'bg-white text-[#172321] shadow-xs'
                      : 'text-[#43504C] hover:text-[#172321]'
                  }`}
                >
                  <HelpCircle className="w-3.5 h-3.5" />
                  Quick Help
                </button>
              </div>
            </div>

            {/* Content Area */}
            {mode === 'tour' ? (
              <div className="p-4 space-y-4">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] font-mono text-[#68736F]">
                    <span>
                      Stop {stepIdx + 1} of {TOUR_STOPS.length} · {stop.label}
                    </span>
                    <button
                      type="button"
                      onClick={() => goToStep(0)}
                      className="inline-flex items-center gap-1 hover:text-[#172321]"
                    >
                      <RotateCcw className="w-3 h-3" />
                      Restart
                    </button>
                  </div>
                  <div className="h-1.5 rounded-full bg-[#E4E7DF] overflow-hidden">
                    <motion.div
                      className="h-full bg-[#24786A] rounded-full"
                      initial={false}
                      animate={{ width: `${progressPct}%` }}
                      transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                    />
                  </div>
                </div>

                <AnimatePresence mode="wait">
                  <motion.div
                    key={stop.id}
                    initial={{ opacity: 0, x: 8 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -8 }}
                    transition={{ duration: 0.16 }}
                    className="space-y-2"
                  >
                    <h3 className="text-sm font-semibold text-[#172321] leading-snug">
                      {stop.title}
                    </h3>
                    <p className="text-xs text-[#43504C] leading-relaxed">{stop.body}</p>
                    {stop.tierHint && (
                      <div className="text-[11px] font-mono text-[#C2410C] bg-[#EAF3F0] border border-[#24786A]/25 rounded-lg px-2.5 py-1.5">
                        {stop.tierHint}
                      </div>
                    )}
                  </motion.div>
                </AnimatePresence>

                {/* Step Jump Dots */}
                <div className="flex items-center justify-center gap-1.5">
                  {TOUR_STOPS.map((s, idx) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => goToStep(idx)}
                      aria-label={`Jump to tour stop ${idx + 1}: ${s.label}`}
                      className={`h-1.5 rounded-full transition-all ${
                        idx === stepIdx ? 'w-5 bg-[#24786A]' : 'w-1.5 bg-[#C6CFC7] hover:bg-[#9CA3AF]'
                      }`}
                    />
                  ))}
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    disabled={stepIdx === 0}
                    onClick={() => goToStep(stepIdx - 1)}
                    className="h-9 px-3 rounded-lg border border-[#C6CFC7] bg-white hover:bg-[#EAECE5] disabled:opacity-40 text-xs font-medium text-[#172321] inline-flex items-center gap-1 transition-colors"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    Back
                  </button>
                  {stepIdx < TOUR_STOPS.length - 1 ? (
                    <button
                      type="button"
                      onClick={() => goToStep(stepIdx + 1)}
                      className="flex-1 h-9 px-3 rounded-lg bg-[#24786A] hover:bg-[#1C6055] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
                    >
                      {stop.actionLabel}
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleFinishTour}
                      className="flex-1 h-9 px-3 rounded-lg bg-[#172321] hover:bg-[#172321] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Finish Tour
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div className="p-4 space-y-3.5">
                {/* Context Tip for Active Page */}
                <div className="rounded-xl bg-[#F2F3ED] border border-[#DCE2DC] p-3 space-y-1.5">
                  <div className="text-[11px] font-mono text-[#24786A]">{viewHint.heading}</div>
                  <p className="text-xs text-[#364440] leading-relaxed">{viewHint.tip}</p>
                  <button
                    type="button"
                    onClick={() => {
                      onNavigateView(viewHint.ctaView ?? activeView, viewHint.ctaSection);
                      setOpen(false);
                    }}
                    className="text-[11px] font-semibold text-[#172321] hover:text-[#24786A] inline-flex items-center gap-1 pt-0.5"
                  >
                    {viewHint.ctaLabel}
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>

                {/* Quick Q&A */}
                <div className="space-y-1.5">
                  <div className="text-[11px] font-medium text-[#68736F]">Quick questions</div>
                  <div className="grid grid-cols-1 gap-1.5">
                    {KIP_QUICK_ANSWERS.map((qa) => {
                      const selected = activeAnswerId === qa.id;
                      return (
                        <button
                          key={qa.id}
                          type="button"
                          onClick={() => setActiveAnswerId(selected ? null : qa.id)}
                          className={`text-left px-3 py-2 rounded-lg border text-xs transition-colors ${
                            selected
                              ? 'border-[#24786A] bg-[#EAF3F0] text-[#172321] font-medium'
                              : 'border-[#DCE2DC] bg-white hover:border-[#C6CFC7] text-[#364440]'
                          }`}
                        >
                          {qa.question}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <AnimatePresence>
                  {activeAnswer && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="overflow-hidden"
                    >
                      <div className="rounded-lg border border-[#24786A]/30 bg-[#FFF9F6] p-3 text-xs text-[#364440] leading-relaxed space-y-2">
                        <p>{activeAnswer.answer}</p>
                        {activeAnswer.ctaLabel && (
                          <button
                            type="button"
                            onClick={() => {
                              if (activeAnswer.ctaView) {
                                onNavigateView(activeAnswer.ctaView, activeAnswer.ctaSection);
                              }
                              setOpen(false);
                            }}
                            className="font-semibold text-[#C2410C] hover:underline inline-flex items-center gap-1"
                          >
                            {activeAnswer.ctaLabel}
                            <ArrowRight className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                <div className="grid grid-cols-2 gap-2 pt-1 border-t border-[#EAECE5]">
                  <button
                    type="button"
                    onClick={handleStartTour}
                    className="h-9 px-3 rounded-lg bg-[#172321] hover:bg-[#172321] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                  >
                    <Compass className="w-3.5 h-3.5" />
                    {completed ? 'Replay Tour' : 'Start Tour'}
                  </button>
                  {tier === 'free' ? (
                    <button
                      type="button"
                      onClick={() => {
                        setOpen(false);
                        onOpenUpgrade();
                      }}
                      className="h-9 px-3 rounded-lg bg-[#24786A] hover:bg-[#1C6055] text-white text-xs font-semibold"
                    >
                      Unlock Plans
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        onNavigateView('ai');
                        setOpen(false);
                      }}
                      className="h-9 px-3 rounded-lg border border-[#C6CFC7] bg-white hover:bg-[#EAECE5] text-[#172321] text-xs font-medium inline-flex items-center justify-center gap-1"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      Ask Advisor
                    </button>
                  )}
                </div>
              </div>
            )}
          </motion.section>
        )}
      </AnimatePresence>

      {/* Subtle Floating Greeting Prompt (desktop only, auto-hides, dismissible) */}
      <AnimatePresence>
        {!open && showGreetingBubble && (
          <motion.div
            initial={{ opacity: 0, y: 6, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.95 }}
            transition={{ duration: 0.22 }}
            className="pointer-events-auto hidden xl:flex items-center gap-1.5 pl-3 pr-1.5 py-1.5 rounded-full border border-[#DCE2DC] bg-white/95 backdrop-blur-sm shadow-lg text-xs text-[#172321]"
          >
            <button
              type="button"
              onClick={handleStartTour}
              className="inline-flex items-center gap-1.5 hover:text-[#24786A] transition-colors"
            >
              <span className="font-medium">60s site tour?</span>
              <span className="text-[#24786A] font-semibold">Start</span>
            </button>
            <button
              type="button"
              onClick={() => setShowGreetingBubble(false)}
              aria-label="Dismiss tour prompt"
              className="w-5 h-5 rounded-full text-[#68736F] hover:text-[#172321] hover:bg-[#EAECE5] inline-flex items-center justify-center transition-colors"
            >
              <X className="w-3 h-3" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Animated Kip Mascot Button */}
      <motion.button
        type="button"
        onClick={handleToggleOpen}
        aria-label={open ? 'Close Kip tour guide' : 'Open Kip interactive tour guide'}
        aria-expanded={open}
        animate={open ? { y: 0 } : { y: [0, -5, 0] }}
        transition={
          open
            ? { duration: 0.2 }
            : { duration: 3.6, repeat: Infinity, ease: 'easeInOut' }
        }
        whileHover={{ scale: 1.05, rotate: -2 }}
        whileTap={{ scale: 0.96 }}
        className="pointer-events-auto group flex items-center gap-2.5 pl-1.5 pr-1.5 sm:pr-4 py-1.5 rounded-full bg-white border border-[#DCE2DC] hover:border-[#24786A]/70 shadow-[0_10px_30px_rgba(17,19,24,0.14)] transition-colors"
      >
        <div className="w-11 h-11 rounded-full overflow-hidden border border-[#24786A]/30 bg-[#EAF3F0] shrink-0">
          <img
            src={KIP_MASCOT_URL}
            alt="Kip floating tour guide"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>
        <div className="hidden sm:block text-left pr-0.5">
          <div className="text-xs font-semibold text-[#172321] leading-tight">
            {open ? 'Hide Guide' : 'Tour with Kip'}
          </div>
          <div className="text-[11px] font-mono text-[#68736F] leading-tight">
            {open ? 'Esc to close' : completed ? 'Quick help' : '6 stops · 60s'}
          </div>
        </div>
      </motion.button>
    </div>
  );
}
