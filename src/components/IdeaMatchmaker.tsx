import { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight, Check, ChevronDown, Download, FileText, Lock, Share2 } from 'lucide-react';
import { ALL_VENTURES, type VentureIdea } from '../data/ventures';
import {
  FOUNDER_FIT_FORMULA_SUMMARY,
  computeStartupMatch,
  hasTierAccess,
  type FeatureKey,
  type FounderDomain,
  type GoalProfile,
  type SubscriptionTier,
  type TeamProfile,
} from '../utils/entitlements';
import {
  downloadFounderProgressReport,
  loadSavedPlaybookIds,
  saveLastMatchInput,
} from '../utils/founderReport';
import { buildShareCardDataUrl } from '../utils/shareCard';

interface Props {
  tier: SubscriptionTier;
  onOpenVenture: (venture: VentureIdea) => void;
  onTriggerPaywall: (feature: FeatureKey, ventureNumber?: number) => void;
  onShareReferral: (ventureNumber?: number) => Promise<void>;
  referralCopied: boolean;
}

const DOMAIN_OPTIONS: Array<{ id: FounderDomain; label: string }> = [
  { id: 'ai-infra', label: 'AI & Agents' },
  { id: 'space-hardware', label: 'Space & Robotics' },
  { id: 'defense-civic', label: 'Defense & Civic' },
  { id: 'finance-saas', label: 'Fintech & SaaS' },
  { id: 'science-bio', label: 'Science & Bio' },
  { id: 'consumer-edu', label: 'Consumer & Edu' },
];

const TEAM_OPTIONS: Array<{ id: TeamProfile; label: string }> = [
  { id: 'solo', label: 'Solo founder' },
  { id: 'small', label: '2–5 people' },
  { id: 'scaled', label: '6+ team' },
];

const GOAL_OPTIONS: Array<{ id: GoalProfile; label: string }> = [
  { id: 'fast-revenue', label: 'Fast first revenue' },
  { id: 'deep-moat', label: 'Deep technical moat' },
  { id: 'enterprise', label: 'Enterprise contracts' },
];

export function IdeaMatchmaker({
  tier,
  onOpenVenture,
  onTriggerPaywall,
  onShareReferral,
  referralCopied,
}: Props) {
  const [domain, setDomain] = useState<FounderDomain>('ai-infra');
  const [team, setTeam] = useState<TeamProfile>('small');
  const [goal, setGoal] = useState<GoalProfile>('fast-revenue');
  const [downloadedCard, setDownloadedCard] = useState(false);
  const [downloadedReport, setDownloadedReport] = useState(false);
  const [showFormula, setShowFormula] = useState(false);

  const match = useMemo(
    () => computeStartupMatch(ALL_VENTURES, { domain, team, goal }),
    [domain, team, goal]
  );

  useEffect(() => {
    saveLastMatchInput({ domain, team, goal });
  }, [domain, team, goal]);

  const runnersUnlocked = hasTierAccess(tier, 'starter');

  const handleDownloadCard = () => {
    const dataUrl = buildShareCardDataUrl({
      venture: match.topMatch.venture,
      fitScore: match.topMatch.fitScore,
      timeToFirstRevenue: match.topMatch.timeToFirstRevenue,
    });
    if (!dataUrl) return;
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `meridian-thesis-${String(match.topMatch.venture.number).padStart(2, '0')}.png`;
    a.click();
    setDownloadedCard(true);
    window.setTimeout(() => setDownloadedCard(false), 2400);
  };

  const handleDownloadReport = () => {
    downloadFounderProgressReport({
      match,
      matchInput: { domain, team, goal },
      completedTaskIds: loadSavedPlaybookIds(),
    });
    setDownloadedReport(true);
    window.setTimeout(() => setDownloadedReport(false), 2400);
  };

  return (
    <section
      id="matchmaker"
      className="scroll-mt-20 max-w-[1360px] mx-auto px-6"
    >
      <div className="rounded-2xl border border-[#E5E7EB] bg-[#F6F7F9] p-6 sm:p-10 space-y-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="max-w-2xl">
            <p className="text-xs font-mono text-[#F26522]">
              60-Second Startup Fit Engine
            </p>
            <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#111318] mt-1.5">
              Find your highest-leverage YC startup track
            </h2>
            <p className="text-sm text-[#4B5563] mt-1.5 leading-relaxed">
              Stop guessing what to build. Pick your edge, team size, and goal to get a scored startup match, 30-day validation plan, and shareable thesis card.
            </p>
          </div>
          <div className="text-xs font-mono text-[#6B7280] whitespace-nowrap">
            {runnersUnlocked ? 'All 3 matches unlocked' : 'Free preview · Top 1 match unlocked'}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Left: 3-Step Selector */}
          <div className="lg:col-span-5 rounded-xl border border-[#E5E7EB] bg-white p-6 flex flex-col justify-between gap-6">
            <div className="space-y-6">
              <div className="space-y-2.5">
                <div className="text-xs font-medium text-[#374151]">
                  1. Where is your edge?
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {DOMAIN_OPTIONS.map((opt) => {
                    const active = domain === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setDomain(opt.id)}
                        className={`min-h-9 py-1.5 px-3 rounded-lg border text-xs font-medium text-left transition-colors ${
                          active
                            ? 'border-[#F26522] bg-[#FFF4EE] text-[#111318]'
                            : 'border-[#E5E7EB] bg-[#F9FAFB] text-[#4B5563] hover:border-[#9CA3AF]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2.5">
                <div className="text-xs font-medium text-[#374151]">
                  2. Team size today
                </div>
                <div className="flex flex-wrap sm:grid sm:grid-cols-3 gap-2">
                  {TEAM_OPTIONS.map((opt) => {
                    const active = team === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setTeam(opt.id)}
                        className={`h-9 px-3 sm:px-2.5 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap ${
                          active
                            ? 'border-[#111318] bg-[#111318] text-white'
                            : 'border-[#E5E7EB] bg-[#F9FAFB] text-[#4B5563] hover:border-[#9CA3AF]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2.5">
                <div className="text-xs font-medium text-[#374151]">
                  3. Primary 90-day goal
                </div>
                <div className="space-y-2">
                  {GOAL_OPTIONS.map((opt) => {
                    const active = goal === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setGoal(opt.id)}
                        className={`w-full h-9 px-3 rounded-lg border text-xs font-medium text-left flex items-center justify-between transition-colors ${
                          active
                            ? 'border-[#F26522] bg-[#FFF4EE] text-[#111318]'
                            : 'border-[#E5E7EB] bg-[#F9FAFB] text-[#4B5563] hover:border-[#9CA3AF]'
                        }`}
                      >
                        <span>{opt.label}</span>
                        {active && <Check className="w-3.5 h-3.5 text-[#F26522]" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <p className="text-[11px] leading-relaxed text-[#6B7280] border-t border-[#F0F1F4] pt-4">
              Scores the entire expanding YC startup library live using founder edge, team size, market size, and speed to first revenue.
            </p>
          </div>

          {/* Right: Live Result Card + Locked Runner-Ups */}
          <div className="lg:col-span-7 flex flex-col gap-4">
            <motion.div
              key={`${domain}-${team}-${goal}`}
              initial={{ opacity: 0.65, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className="rounded-xl border border-[#E5E7EB] bg-white p-6 flex flex-col justify-between gap-5 flex-1"
            >
              <div className="space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E5E7EB] pb-4">
                  <div className="space-y-1 min-w-0">
                    <div className="text-xs font-mono text-[#6B7280]">
                      #1 Match · Track #{String(match.topMatch.venture.number).padStart(2, '0')} · {match.topMatch.venture.division}
                    </div>
                    <h3 className="text-xl sm:text-2xl font-semibold tracking-tight text-[#111318] leading-snug">
                      {match.topMatch.venture.title}
                    </h3>
                  </div>
                  <div className="text-right font-mono tabular-nums shrink-0">
                    <div className="text-[11px] text-[#6B7280]">Fit Score</div>
                    <div className="text-3xl font-bold text-[#F26522] leading-none mt-0.5">
                      {match.topMatch.fitScore}
                      <span className="text-sm font-medium text-[#6B7280]">/100</span>
                    </div>
                  </div>
                </div>

                <p className="text-sm text-[#4B5563] leading-relaxed">
                  {match.topMatch.venture.summary}
                </p>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                  <div className="rounded-lg bg-[#F9FAFB] border border-[#E5E7EB] p-3">
                    <div className="text-[#6B7280]">Market TAM</div>
                    <div className="text-base font-semibold font-mono tabular-nums text-[#111318] mt-0.5">
                      ${match.topMatch.venture.tamBillions.toLocaleString('en-US')}B
                    </div>
                  </div>
                  <div className="rounded-lg bg-[#F9FAFB] border border-[#E5E7EB] p-3">
                    <div className="text-[#6B7280]">First revenue</div>
                    <div className="text-base font-semibold font-mono tabular-nums text-[#111318] mt-0.5">
                      {match.topMatch.timeToFirstRevenue}
                    </div>
                  </div>
                  <div className="col-span-2 sm:col-span-1 rounded-lg bg-[#F9FAFB] border border-[#E5E7EB] p-3">
                    <div className="text-[#6B7280]">Seed benchmark</div>
                    <div className="text-base font-semibold font-mono tabular-nums text-[#111318] mt-0.5">
                      ${match.topMatch.venture.allocatedMillions}M
                    </div>
                  </div>
                </div>

                <div className="space-y-2 pt-1">
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-xs font-semibold text-[#111318]">
                      First 30-day validation playbook
                    </div>
                    <button
                      type="button"
                      aria-expanded={showFormula}
                      onClick={() => setShowFormula((v) => !v)}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-[#F26522] hover:text-[#DC5416] transition-colors"
                    >
                      How {match.topMatch.fitScore}/100 is calculated
                      <ChevronDown
                        className={`w-3.5 h-3.5 transition-transform duration-150 ${
                          showFormula ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                  </div>
                  <ol className="space-y-1.5">
                    {match.topMatch.first30DayPlaybook.map((step, i) => (
                      <li key={step} className="flex items-start gap-2.5 text-xs text-[#374151] leading-relaxed">
                        <span className="font-mono text-[#F26522] font-semibold tabular-nums shrink-0">
                          0{i + 1}
                        </span>
                        <span>{step}</span>
                      </li>
                    ))}
                  </ol>

                  <AnimatePresence initial={false}>
                    {showFormula && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.2 }}
                        className="overflow-hidden"
                      >
                        <div className="mt-2 rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] p-3.5 space-y-2 text-[11px]">
                          <div className="font-mono text-[#111318] font-medium">
                            {FOUNDER_FIT_FORMULA_SUMMARY}
                          </div>
                          <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5 font-mono tabular-nums text-[#374151]">
                            <span>Base: {match.topMatch.breakdown.base}</span>
                            <span>Edge: {match.topMatch.breakdown.domainBonus >= 0 ? `+${match.topMatch.breakdown.domainBonus}` : match.topMatch.breakdown.domainBonus}</span>
                            <span>Conv: {match.topMatch.breakdown.convictionBonus >= 0 ? `+${match.topMatch.breakdown.convictionBonus}` : match.topMatch.breakdown.convictionBonus}</span>
                            <span>Goal: {match.topMatch.breakdown.goalBonus >= 0 ? `+${match.topMatch.breakdown.goalBonus}` : match.topMatch.breakdown.goalBonus}</span>
                            <span>Team: {match.topMatch.breakdown.teamBonus >= 0 ? `+${match.topMatch.breakdown.teamBonus}` : match.topMatch.breakdown.teamBonus}</span>
                          </div>
                          <ul className="space-y-0.5 text-[#4B5563] list-disc pl-4">
                            {match.topMatch.breakdown.reasons.map((r) => (
                              <li key={r}>{r}</li>
                            ))}
                          </ul>
                          <div className="text-[#6B7280] font-mono">
                            Raw total: {match.topMatch.breakdown.rawScore} → Clamped to [72, 97] = <strong>{match.topMatch.fitScore}/100</strong>. Deterministic rubric — not an ML prediction.
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-[#F0F1F4]">
                <button
                  type="button"
                  onClick={() => onOpenVenture(match.topMatch.venture)}
                  className="h-9 px-4 rounded-lg bg-[#F26522] hover:bg-[#DC5416] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
                >
                  Open Track
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={handleDownloadCard}
                  className="h-9 px-3.5 rounded-lg border border-[#D1D5DB] bg-white hover:bg-[#F3F4F6] text-xs font-medium text-[#111318] inline-flex items-center gap-1.5 transition-colors"
                >
                  {downloadedCard ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-700" />
                      Card Downloaded
                    </>
                  ) : (
                    <>
                      <Download className="w-3.5 h-3.5" />
                      Download Share Card
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => void onShareReferral(match.topMatch.venture.number)}
                  className="h-9 px-3.5 rounded-lg border border-[#D1D5DB] bg-white hover:bg-[#F3F4F6] text-xs font-medium text-[#111318] inline-flex items-center gap-1.5 transition-colors"
                >
                  {referralCopied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-700" />
                      Link Copied
                    </>
                  ) : (
                    <>
                      <Share2 className="w-3.5 h-3.5" />
                      Copy Share Link
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleDownloadReport}
                  className="h-9 px-3.5 rounded-lg border border-[#D1D5DB] bg-white hover:bg-[#F3F4F6] text-xs font-medium text-[#111318] inline-flex items-center gap-1.5 transition-colors"
                >
                  {downloadedReport ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-700" />
                      Report Exported
                    </>
                  ) : (
                    <>
                      <FileText className="w-3.5 h-3.5" />
                      Founder Report (HTML)
                    </>
                  )}
                </button>
              </div>
            </motion.div>

            {/* Runner-up Matches (Locked on Free tier) */}
            <div className="relative rounded-xl border border-[#E5E7EB] bg-white overflow-hidden">
              <div className="px-5 py-3 border-b border-[#F0F1F4] flex items-center justify-between text-xs">
                <span className="font-semibold text-[#111318]">Runner-up matches</span>
                <span className="font-mono text-[#6B7280] inline-flex items-center gap-1">
                  {runnersUnlocked ? (
                    'Starter active'
                  ) : (
                    <>
                      <Lock className="w-3 h-3" />
                      Starter · $39/mo
                    </>
                  )}
                </span>
              </div>

              <div
                className={`divide-y divide-[#F0F1F4] ${
                  runnersUnlocked ? '' : 'blur-[5px] select-none pointer-events-none'
                }`}
              >
                {match.runnersUp.map((r, idx) => (
                  <button
                    key={r.venture.number}
                    type="button"
                    onClick={() => onOpenVenture(r.venture)}
                    className="w-full px-5 py-3.5 flex items-center justify-between gap-4 text-left hover:bg-[#F9FAFB] transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="text-[11px] font-mono text-[#6B7280]">
                        #{idx + 2} · Track #{String(r.venture.number).padStart(2, '0')} · {r.venture.division}
                      </div>
                      <div className="text-sm font-medium text-[#111318] truncate">
                        {r.venture.title}
                      </div>
                    </div>
                    <div className="text-sm font-mono font-semibold tabular-nums text-[#F26522] shrink-0">
                      {r.fitScore}/100
                    </div>
                  </button>
                ))}
              </div>

              {!runnersUnlocked && (
                <div className="absolute inset-0 top-[41px] flex items-center justify-center bg-white/55 px-4">
                  <button
                    type="button"
                    onClick={() => onTriggerPaywall('all-ventures', match.runnersUp[0]?.venture.number)}
                    className="h-9 px-4 rounded-lg bg-[#111318] hover:bg-[#1F2937] text-white text-xs font-semibold inline-flex items-center gap-2 shadow-sm transition-colors"
                  >
                    <Lock className="w-3.5 h-3.5" />
                    Unlock full ranked matches
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
