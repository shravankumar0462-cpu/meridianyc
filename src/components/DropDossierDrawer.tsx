import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowUp,
  Bell,
  Check,
  Copy,
  FileText,
  Gauge,
  Loader2,
  Lock,
  X,
} from 'lucide-react';
import type { WeeklyIdeaDrop } from '../utils/arena';
import { hasTierAccess, type SubscriptionTier } from '../utils/entitlements';
import {
  EPISTEMIC_KIND_META,
  SCORING_METHOD_LIMITATIONS,
} from '../utils/researchQuality';

interface Props {
  drop: WeeklyIdeaDrop | null;
  tier: SubscriptionTier;
  isAuthenticated: boolean;
  voteCount: number;
  isUpvoted: boolean;
  isNotified: boolean;
  onClose: () => void;
  onToggleUpvote: (id: string, title: string) => void;
  onToggleNotify: (drop: WeeklyIdeaDrop) => void;
  onTriggerUpgrade: () => void;
  onSignIn: () => void;
}

export function DropDossierDrawer({
  drop,
  tier,
  isAuthenticated,
  voteCount,
  isUpvoted,
  isNotified,
  onClose,
  onToggleUpvote,
  onToggleNotify,
  onTriggerUpgrade,
  onSignIn,
}: Props) {
  const [aiScore, setAiScore] = useState<{
    score: number;
    verdict: string;
    model?: string;
    breakdown?: {
      buyerUrgency: number;
      problemSpecificity: number;
      distribution: number;
      riskRealism: number;
    } | null;
    limitations?: string;
  } | null>(null);
  const [scoring, setScoring] = useState(false);
  const [memo, setMemo] = useState<string | null>(null);
  const [memoLoading, setMemoLoading] = useState(false);
  const [copiedMemo, setCopiedMemo] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    setAiScore(null);
    setMemo(null);
    setActionError(null);
    setCopiedMemo(false);
  }, [drop?.id]);

  useEffect(() => {
    if (!drop) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [drop, onClose]);

  const handleScoreThesis = async () => {
    if (!drop) return;
    setScoring(true);
    setActionError(null);
    try {
      const res = await fetch('/api/gemini/score-idea', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: drop.title,
          division: drop.division,
          summary: `${drop.summary} ${drop.thesis}`,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'Could not score this thesis right now.');
      }
      if (typeof data?.score !== 'number' || !Number.isFinite(data.score)) {
        throw new Error('Scoring service returned an incomplete result. No fallback score was invented.');
      }
      setAiScore({
        score: data.score,
        verdict: String(data.verdict ?? ''),
        model: typeof data.model === 'string' ? data.model : undefined,
        breakdown: data.breakdown && typeof data.breakdown === 'object' ? data.breakdown : null,
        limitations:
          typeof data.limitations === 'string' ? data.limitations : SCORING_METHOD_LIMITATIONS,
      });
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Scoring request failed.');
    } finally {
      setScoring(false);
    }
  };

  const handleGenerateMemo = async () => {
    if (!drop) return;
    setMemoLoading(true);
    setActionError(null);
    try {
      const prompt = [
        `Draft a concise, actionable founder execution memo (under 240 words, clean plain text with short section headings) for this weekly startup drop:`,
        `Track: ${drop.trackCode} — ${drop.title} (${drop.division})`,
        `TAM: ${drop.tamLabel}`,
        `Thesis: ${drop.thesis}`,
        `Target Buyer: ${drop.targetBuyer}`,
        `Revenue Model: ${drop.revenueModel}`,
        `Cover: (1) Why now, (2) First wedge customer to close in 14 days, (3) Unit economics benchmark, and (4) Biggest risk to kill early.`,
      ].join('\n');

      const res = await fetch('/api/gemini/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: [{ role: 'user', text: prompt }],
          mode: 'fast',
          persona: 'strategist',
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'Could not generate memo right now.');
      }
      setMemo(String(data.text ?? '').trim());
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Memo request failed.');
    } finally {
      setMemoLoading(false);
    }
  };

  const handleCopyMemo = async () => {
    if (!memo) return;
    try {
      await navigator.clipboard.writeText(memo);
      setCopiedMemo(true);
      window.setTimeout(() => setCopiedMemo(false), 2000);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  return (
    <AnimatePresence>
      {drop && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label={`${drop.title} dossier`}
        >
          <motion.button
            type="button"
            aria-label="Close dossier"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#0E1513]/50"
          />

          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-full max-w-xl bg-white border-l border-[#DCE2DC] h-full overflow-y-auto flex flex-col shadow-2xl"
          >
            {/* Sticky Header */}
            <div className="sticky top-0 z-10 bg-white border-b border-[#DCE2DC] px-6 py-4 flex items-start justify-between gap-4">
              <div className="min-w-0">
                <div className="text-[11px] font-mono text-[#24786A]">
                  {drop.trackCode} · {drop.weekLabel}
                </div>
                <h2 className="text-xl font-semibold text-[#172321] mt-0.5 leading-snug">
                  {drop.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="w-8 h-8 rounded-lg border border-[#DCE2DC] hover:bg-[#EAECE5] inline-flex items-center justify-center text-[#43504C] shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {(() => {
              const locked = !hasTierAccess(tier, drop.minTier);
              if (locked) {
                return (
                  <div className="p-6 sm:p-8 space-y-5 flex-1 flex flex-col justify-center">
                    <div className="rounded-xl border border-[#DCE2DC] bg-[#F2F3ED] p-6 space-y-3 text-center">
                      <div className="w-10 h-10 rounded-full bg-[#EAF3F0] border border-[#24786A]/30 text-[#24786A] mx-auto inline-flex items-center justify-center">
                        <Lock className="w-4 h-4" />
                      </div>
                      <h3 className="text-lg font-semibold text-[#172321]">
                        {drop.minTier === 'growth' ? 'Growth' : 'Starter'} Dossier
                      </h3>
                      <p className="text-xs text-[#43504C] leading-relaxed max-w-sm mx-auto">
                        Unlock full investment theses, buyer personas, revenue models, 30-day validation playbooks, and live AI memo generation for every weekly drop.
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onTriggerUpgrade();
                        }}
                        className="h-10 px-5 rounded-lg bg-[#24786A] hover:bg-[#1C6055] text-white text-xs font-semibold transition-colors"
                      >
                        Unlock {drop.minTier === 'growth' ? 'Growth' : 'Starter'} Access
                      </button>
                    </div>
                  </div>
                );
              }

              return (
                <div className="p-6 space-y-6 flex-1">
                  {/* Meta Row + Live Actions */}
                  <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#EAECE5]">
                    <div className="text-xs font-mono text-[#364440]">
                      <span>{drop.division}</span>
                      <span className="mx-2 text-[#C6CFC7]">·</span>
                      <span className="font-semibold text-[#172321]">TAM {drop.tamLabel}</span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onToggleUpvote(drop.id, drop.title)}
                        className={`h-8 px-3 rounded-lg border text-xs font-mono font-medium inline-flex items-center gap-1.5 tabular-nums transition-colors ${
                          isUpvoted
                            ? 'border-[#24786A] bg-[#EAF3F0] text-[#C2410C]'
                            : 'border-[#DCE2DC] bg-[#F2F3ED] text-[#172321] hover:border-[#9CA3AF]'
                        }`}
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                        {voteCount}
                      </button>
                      <button
                        type="button"
                        onClick={() => (isAuthenticated ? onToggleNotify(drop) : onSignIn())}
                        className={`h-8 px-3 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
                          isNotified
                            ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                            : 'border-[#C6CFC7] bg-white text-[#172321] hover:bg-[#EAECE5]'
                        }`}
                      >
                        {isNotified ? <Check className="w-3.5 h-3.5" /> : <Bell className="w-3.5 h-3.5" />}
                        {isNotified ? 'Alert Saved' : isAuthenticated ? 'Save Alert' : 'Sign in for Alert'}
                      </button>
                    </div>
                  </div>

                  {/* Full Thesis */}
                  <section className="space-y-2">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-[#68736F]">
                      Core Thesis
                    </h3>
                    <p className="text-sm text-[#172321] leading-relaxed">{drop.thesis}</p>
                  </section>

                  {/* Buyer & Business Model Grid */}
                  <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="rounded-xl border border-[#DCE2DC] bg-[#F2F3ED] p-4 space-y-1.5">
                      <h4 className="text-xs font-semibold text-[#172321]">First Target Buyer</h4>
                      <p className="text-xs text-[#43504C] leading-relaxed">{drop.targetBuyer}</p>
                    </div>
                    <div className="rounded-xl border border-[#DCE2DC] bg-[#F2F3ED] p-4 space-y-1.5">
                      <h4 className="text-xs font-semibold text-[#172321]">Revenue Model</h4>
                      <p className="text-xs text-[#43504C] leading-relaxed">{drop.revenueModel}</p>
                    </div>
                  </section>

                  {/* 30-Day Validation Steps */}
                  <section className="space-y-2.5">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-[#68736F]">
                      30-Day Validation Playbook
                    </h3>
                    <ol className="space-y-2.5">
                      {drop.validationSteps.map((step, idx) => (
                        <li
                          key={idx}
                          className="rounded-lg border border-[#DCE2DC] bg-white px-4 py-3 text-xs text-[#364440] leading-relaxed flex items-start gap-3"
                        >
                          <span className="font-mono text-[#24786A] font-semibold shrink-0">
                            0{idx + 1}
                          </span>
                          <span>{step}</span>
                        </li>
                      ))}
                    </ol>
                  </section>

                  {/* Live AI Scoring & Strategy Memo Controls */}
                  <section className="rounded-xl border border-[#DCE2DC] bg-[#F2F3ED] p-4 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h3 className="text-xs font-semibold text-[#172321]">
                          Live Partner Evaluation
                        </h3>
                        <p className="text-[11px] text-[#68736F]">
                          Run real-time scoring or generate an execution memo from this thesis.
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => void handleScoreThesis()}
                          disabled={scoring}
                          className="h-8 px-3 rounded-lg border border-[#C6CFC7] bg-white hover:bg-[#E4E7DF] disabled:opacity-60 text-xs font-medium text-[#172321] inline-flex items-center gap-1.5"
                        >
                          {scoring ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Gauge className="w-3.5 h-3.5" />}
                          Score Thesis
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleGenerateMemo()}
                          disabled={memoLoading}
                          className="h-8 px-3 rounded-lg bg-[#172321] hover:bg-[#172321] disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center gap-1.5"
                        >
                          {memoLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <FileText className="w-3.5 h-3.5" />}
                          Generate Memo
                        </button>
                      </div>
                    </div>

                    {actionError && (
                      <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                        {actionError}
                      </p>
                    )}

                    {aiScore && (
                      <div className="rounded-lg border border-[#DCE2DC] bg-white p-4 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="space-y-0.5">
                            <span className="text-xs font-semibold text-[#172321]">
                              AI Thesis Rubric Score
                            </span>
                            <div>
                              <span
                                className={`inline-block px-2 py-0.5 rounded border text-[10px] font-medium ${EPISTEMIC_KIND_META['ai-suggestion'].badgeClass}`}
                              >
                                {EPISTEMIC_KIND_META['ai-suggestion'].label}
                              </span>
                            </div>
                          </div>
                          <span className="font-mono text-lg font-bold tabular-nums text-[#24786A]">
                            {aiScore.score}/100
                          </span>
                        </div>
                        {aiScore.breakdown && (
                          <div className="grid grid-cols-2 gap-2 text-[11px] pt-1 border-t border-[#EAECE5]">
                            {[
                              { label: 'Buyer urgency (30%)', val: aiScore.breakdown.buyerUrgency },
                              { label: 'Problem specificity (25%)', val: aiScore.breakdown.problemSpecificity },
                              { label: 'Distribution (25%)', val: aiScore.breakdown.distribution },
                              { label: 'Risk realism (20%)', val: aiScore.breakdown.riskRealism },
                            ].map((item) => (
                              <div key={item.label} className="space-y-1">
                                <div className="flex justify-between text-[#43504C]">
                                  <span>{item.label}</span>
                                  <span className="font-mono font-semibold text-[#172321]">{item.val}</span>
                                </div>
                                <div className="h-1.5 rounded-full bg-[#EAECE5] overflow-hidden">
                                  <div
                                    className="h-full rounded-full bg-[#24786A]"
                                    style={{ width: `${Math.max(4, Math.min(100, item.val))}%` }}
                                  />
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                        <p className="text-xs text-[#364440] leading-relaxed">{aiScore.verdict}</p>
                        <p className="text-[11px] text-[#68736F] leading-relaxed">
                          {aiScore.limitations || SCORING_METHOD_LIMITATIONS}
                        </p>
                      </div>
                    )}

                    {memo && (
                      <div className="rounded-lg border border-[#DCE2DC] bg-white p-4 space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-semibold text-[#172321]">Execution Memo</span>
                            <span
                              className={`px-2 py-0.5 rounded border text-[10px] font-medium ${EPISTEMIC_KIND_META['ai-suggestion'].badgeClass}`}
                            >
                              {EPISTEMIC_KIND_META['ai-suggestion'].shortLabel}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => void handleCopyMemo()}
                            className="text-[11px] font-medium text-[#43504C] hover:text-[#172321] inline-flex items-center gap-1"
                          >
                            {copiedMemo ? <Check className="w-3 h-3 text-emerald-700" /> : <Copy className="w-3 h-3" />}
                            {copiedMemo ? 'Copied' : 'Copy'}
                          </button>
                        </div>
                        <div className="text-xs text-[#364440] leading-relaxed whitespace-pre-wrap">
                          {memo}
                        </div>
                        <p className="text-[11px] text-[#68736F] border-t border-[#EAECE5] pt-2">
                          Verify any factual claim, market figure, or pricing detail against primary sources before acting on this draft.
                        </p>
                      </div>
                    )}
                  </section>
                </div>
              );
            })()}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
