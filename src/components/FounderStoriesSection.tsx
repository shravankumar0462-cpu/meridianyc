import { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookOpen,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  MessageSquare,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import {
  FOUNDER_STORIES,
  computeDecisionStats,
  filterFounderStories,
  type StoryFilter,
} from '../utils/founderStories';

const SAVED_STORIES_KEY = 'meridian_saved_stories_v1';
const DECISION_ANSWERS_KEY = 'meridian_story_decisions_v1';

function loadStringArray(key: string): string[] {
  try {
    const raw = window.localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function loadStringRecord(key: string): Record<string, string> {
  try {
    const raw = window.localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : {};
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const out: Record<string, string> = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (typeof v === 'string') out[k] = v;
    }
    return out;
  } catch {
    return {};
  }
}

interface Props {
  onOpenTrack: (trackNumber: number) => void;
  onDiscussInCommunity: () => void;
}

const FILTER_TABS: Array<{ id: StoryFilter; label: string }> = [
  { id: 'all', label: 'All Stories' },
  { id: 'success', label: 'Successes' },
  { id: 'failure', label: 'Failures & Post-Mortems' },
  { id: 'yc', label: 'YC Alumni' },
  { id: 'saved', label: 'Saved' },
];

export function FounderStoriesSection({ onOpenTrack, onDiscussInCommunity }: Props) {
  const [filter, setFilter] = useState<StoryFilter>('all');
  const [selectedId, setSelectedId] = useState<string>(FOUNDER_STORIES[0].id);
  const [savedIds, setSavedIds] = useState<string[]>(() =>
    typeof window === 'undefined' ? [] : loadStringArray(SAVED_STORIES_KEY)
  );
  const [answers, setAnswers] = useState<Record<string, string>>(() =>
    typeof window === 'undefined' ? {} : loadStringRecord(DECISION_ANSWERS_KEY)
  );
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const visibleStories = useMemo(
    () => filterFounderStories(FOUNDER_STORIES, filter, savedIds),
    [filter, savedIds]
  );

  const activeIdx = Math.max(
    0,
    visibleStories.findIndex((s) => s.id === selectedId)
  );
  const activeStory = visibleStories[activeIdx] ?? FOUNDER_STORIES[0];

  const stats = useMemo(() => computeDecisionStats(FOUNDER_STORIES, answers), [answers]);
  const selectedAnswer = answers[activeStory.id];
  const isSaved = savedIds.includes(activeStory.id);

  const stepStory = (delta: number) => {
    if (visibleStories.length === 0) return;
    const nextIdx = (activeIdx + delta + visibleStories.length) % visibleStories.length;
    setSelectedId(visibleStories[nextIdx].id);
  };

  const toggleSave = (storyId: string) => {
    setSavedIds((prev) => {
      const next = prev.includes(storyId)
        ? prev.filter((id) => id !== storyId)
        : [...prev, storyId];
      try {
        window.localStorage.setItem(SAVED_STORIES_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  const selectDecision = (storyId: string, optionId: string) => {
    setAnswers((prev) => {
      const next = { ...prev, [storyId]: optionId };
      try {
        window.localStorage.setItem(DECISION_ANSWERS_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  const shareLesson = async () => {
    const shareText = `${activeStory.company} (${activeStory.outcome === 'success' ? 'Success' : 'Failure Lesson'}): ${activeStory.oneLineLesson} — ${window.location.origin}/#founder-stories`;
    try {
      await navigator.clipboard.writeText(shareText);
      setCopiedId(activeStory.id);
      window.setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // Clipboard blocked in restricted context
    }
  };

  return (
    <section id="founder-stories" className="scroll-mt-24 max-w-[1360px] mx-auto px-6 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 text-xs font-mono text-[#24786A]">
            <BookOpen className="w-3.5 h-3.5" />
            Verified Case Studies · Successes & Failures
          </div>
          <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#172321]">
            Real founder stories: what won & what broke
          </h2>
          <p className="text-sm text-[#43504C] max-w-2xl">
            Study documented wins and cautionary shutdowns with primary source links. Test your decision instinct on the real turning point before revealing what actually happened.
          </p>
        </div>

        <div className="flex items-center gap-5 shrink-0 font-mono">
          <div className="text-right">
            <div className="text-[11px] text-[#68736F]">Decisions Tested</div>
            <div className="text-base font-semibold text-[#172321] tabular-nums">
              {stats.answered}/{stats.total}
            </div>
          </div>
          <div className="h-8 w-px bg-[#DCE2DC]" />
          <div className="text-right">
            <div className="text-[11px] text-[#68736F]">Saved Lessons</div>
            <div className="text-base font-semibold text-[#24786A] tabular-nums">
              {savedIds.length}
            </div>
          </div>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Filter founder case studies">
        {FILTER_TABS.map((tab) => {
          const active = filter === tab.id;
          const count = filterFounderStories(FOUNDER_STORIES, tab.id, savedIds).length;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setFilter(tab.id)}
              className={`h-9 px-3.5 rounded-lg border text-xs font-semibold transition-colors inline-flex items-center gap-1.5 whitespace-nowrap ${
                active
                  ? 'border-[#172321] bg-[#172321] text-white dark:border-[#24786A] dark:bg-[#24786A] dark:text-white'
                  : 'border-[#DCE2DC] bg-white hover:border-[#C6CFC7] text-[#43504C] hover:text-[#172321]'
              }`}
            >
              <span>{tab.label}</span>
              <span className={`font-mono text-[11px] tabular-nums ${active ? 'opacity-80' : 'text-[#68736F]'}`}>
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {visibleStories.length === 0 ? (
        <div className="rounded-2xl border border-[#DCE2DC] bg-white p-10 text-center space-y-2">
          <p className="text-sm font-semibold text-[#172321]">No saved lessons yet</p>
          <p className="text-xs text-[#68736F]">
            Open any story and select Save Lesson to build your personal founder study list.
          </p>
          <button
            type="button"
            onClick={() => setFilter('all')}
            className="mt-2 h-9 px-4 rounded-lg bg-[#172321] text-white text-xs font-semibold"
          >
            Browse All Stories
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Balanced Scrollable Story Selector List */}
          <div className="lg:col-span-5 space-y-2.5 lg:max-h-[640px] lg:overflow-y-auto lg:pr-1">
            {visibleStories.map((story) => {
              const active = story.id === activeStory.id;
              const isSuccess = story.outcome === 'success';
              const answered = Boolean(answers[story.id]);
              const saved = savedIds.includes(story.id);
              return (
                <button
                  key={story.id}
                  type="button"
                  onClick={() => setSelectedId(story.id)}
                  className={`w-full rounded-xl border p-4 text-left transition-colors space-y-1.5 ${
                    active
                      ? 'border-[#24786A] bg-[#EAF3F0]'
                      : 'border-[#DCE2DC] bg-white hover:border-[#C6CFC7]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      {isSuccess ? (
                        <TrendingUp className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      ) : (
                        <TrendingDown className="w-3.5 h-3.5 text-red-600 shrink-0" />
                      )}
                      <span className="text-sm font-semibold text-[#172321] truncate">
                        {story.company}
                      </span>
                      {story.ycBatch && (
                        <span className="text-[11px] font-mono text-[#24786A] whitespace-nowrap">
                          {story.ycBatch}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {answered && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />}
                      {saved && <Bookmark className="w-3.5 h-3.5 text-[#24786A] fill-[#24786A]" />}
                    </div>
                  </div>
                  <p className="text-xs text-[#43504C] line-clamp-2 leading-snug">
                    {story.oneLineLesson}
                  </p>
                  <div className="text-[11px] font-mono text-[#68736F] flex items-center justify-between gap-2 pt-0.5">
                    <span className="truncate">{story.backingLabel}</span>
                    <span className="shrink-0">{story.yearSpan}</span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right: Interactive Story Detail & Decision Simulator */}
          <div className="lg:col-span-7">
            <AnimatePresence mode="wait">
              <motion.article
                key={activeStory.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                className="rounded-2xl border border-[#DCE2DC] bg-white p-6 sm:p-8 space-y-6"
              >
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#DCE2DC] pb-5">
                  <div className="space-y-1.5 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
                      <span
                        className={`font-semibold ${
                          activeStory.outcome === 'success'
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-red-700 dark:text-red-400'
                        }`}
                      >
                        {activeStory.outcome === 'success' ? 'SUCCESS STORY' : 'FAILURE POST-MORTEM'}
                      </span>
                      <span className="text-[#68736F]">·</span>
                      <span className="text-[#68736F]">{activeStory.backingLabel}</span>
                    </div>
                    <h3 className="text-2xl font-semibold tracking-tight text-[#172321]">
                      {activeStory.company}
                    </h3>
                    <p className="text-sm font-medium text-[#43504C]">{activeStory.headline}</p>
                    <p className="text-xs font-mono text-[#68736F]">
                      Founders: {activeStory.founders} · {activeStory.yearSpan}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {visibleStories.length > 1 && (
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => stepStory(-1)}
                          aria-label="Previous founder story"
                          className="h-9 w-9 rounded-lg border border-[#DCE2DC] bg-white hover:border-[#C6CFC7] text-[#172321] inline-flex items-center justify-center"
                        >
                          <ArrowLeft className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => stepStory(1)}
                          aria-label="Next founder story"
                          className="h-9 w-9 rounded-lg border border-[#DCE2DC] bg-white hover:border-[#C6CFC7] text-[#172321] inline-flex items-center justify-center"
                        >
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={() => toggleSave(activeStory.id)}
                      className={`h-9 px-3 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors shrink-0 ${
                        isSaved
                          ? 'border-[#24786A] bg-[#EAF3F0] text-[#24786A]'
                          : 'border-[#DCE2DC] bg-white hover:border-[#C6CFC7] text-[#172321]'
                      }`}
                    >
                      <Bookmark className={`w-3.5 h-3.5 ${isSaved ? 'fill-[#24786A]' : ''}`} />
                      {isSaved ? 'Saved' : 'Save Lesson'}
                    </button>
                  </div>
                </div>

                {/* Narrative 3-part breakdown */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs leading-relaxed">
                  <div className="rounded-xl border border-[#DCE2DC] bg-[#F2F3ED] p-4 space-y-1.5">
                    <div className="font-mono font-semibold text-[#172321]">Original Thesis</div>
                    <p className="text-[#43504C]">{activeStory.originalThesis}</p>
                  </div>
                  <div className="rounded-xl border border-[#DCE2DC] bg-[#F2F3ED] p-4 space-y-1.5">
                    <div className="font-mono font-semibold text-[#172321]">Turning Point</div>
                    <p className="text-[#43504C]">{activeStory.turningPoint}</p>
                  </div>
                  <div className="rounded-xl border border-[#DCE2DC] bg-[#F2F3ED] p-4 space-y-1.5">
                    <div className="font-mono font-semibold text-[#172321]">Real Outcome</div>
                    <p className="text-[#43504C]">{activeStory.outcomeSummary}</p>
                  </div>
                </div>

                {/* Interactive Founder Decision Check */}
                <div className="rounded-xl border border-[#DCE2DC] bg-[#F2F3ED] p-5 space-y-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-mono font-semibold text-[#24786A]">
                      Interactive Check · What would you do?
                    </span>
                    {selectedAnswer && (
                      <span className="text-[11px] font-mono text-[#68736F]">
                        Recorded locally
                      </span>
                    )}
                  </div>
                  <p className="text-sm font-semibold text-[#172321]">
                    {activeStory.decisionPrompt}
                  </p>
                  <div className="space-y-2">
                    {activeStory.decisionOptions.map((opt) => {
                      const picked = selectedAnswer === opt.id;
                      const showResult = Boolean(selectedAnswer);
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => selectDecision(activeStory.id, opt.id)}
                          className={`w-full rounded-lg border px-3.5 py-2.5 text-left text-xs transition-colors space-y-1 ${
                            showResult && opt.isActualOutcome
                              ? activeStory.outcome === 'success'
                                ? 'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-700/60 dark:bg-emerald-950/60 dark:text-emerald-200'
                                : 'border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-700/60 dark:bg-amber-950/60 dark:text-amber-200'
                              : picked
                              ? 'border-[#24786A] bg-[#EAF3F0] text-[#172321] dark:bg-[#2A1912] dark:text-[#F4F6FA]'
                              : 'border-[#DCE2DC] bg-white hover:border-[#C6CFC7] text-[#172321] dark:border-[#2A3140] dark:bg-[#171B24] dark:hover:border-[#3A4356] dark:text-[#F4F6FA]'
                          }`}
                        >
                          <div className="font-semibold flex items-center justify-between gap-2">
                            <span>{opt.label}</span>
                            {showResult && opt.isActualOutcome && (
                              <span className="font-mono text-[11px] shrink-0">
                                ACTUAL CHOICE
                              </span>
                            )}
                          </div>
                          {showResult && (picked || opt.isActualOutcome) && (
                            <p className="opacity-90 leading-snug pt-0.5">{opt.feedback}</p>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 3 Actionable Takeaways */}
                <div className="space-y-2.5">
                  <div className="text-xs font-mono font-semibold text-[#172321]">
                    Apply this lesson to your startup
                  </div>
                  <ul className="space-y-2">
                    {activeStory.takeaways.map((tip, idx) => (
                      <li key={idx} className="flex items-start gap-2.5 text-xs text-[#43504C]">
                        <span className="font-mono text-[11px] font-semibold text-[#24786A] mt-0.5 shrink-0">
                          0{idx + 1}
                        </span>
                        <span className="leading-relaxed">{tip}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Sources & Action Footer */}
                <div className="pt-4 border-t border-[#DCE2DC] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="text-[11px] font-mono text-[#68736F]">Sources:</span>
                    {activeStory.sources.map((src) => (
                      <a
                        key={src.url}
                        href={src.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs font-medium text-[#172321] hover:text-[#24786A] inline-flex items-center gap-1"
                      >
                        {src.label}
                        <ExternalLink className="w-3 h-3 opacity-60" />
                      </a>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => void shareLesson()}
                      className="h-9 px-3 rounded-lg border border-[#DCE2DC] bg-white hover:border-[#C6CFC7] text-xs font-semibold text-[#172321] inline-flex items-center gap-1.5"
                    >
                      {copiedId === activeStory.id ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          Share Lesson
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={onDiscussInCommunity}
                      className="h-9 px-3 rounded-lg border border-[#DCE2DC] bg-white hover:border-[#C6CFC7] text-xs font-semibold text-[#172321] inline-flex items-center gap-1.5"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      Discuss
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenTrack(activeStory.relatedTrackNumber)}
                      className="h-9 px-3.5 rounded-lg bg-[#24786A] hover:bg-[#1C6055] text-white text-xs font-semibold inline-flex items-center gap-1.5"
                    >
                      Track #{String(activeStory.relatedTrackNumber).padStart(2, '0')}
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </motion.article>
            </AnimatePresence>
          </div>
        </div>
      )}
    </section>
  );
}
