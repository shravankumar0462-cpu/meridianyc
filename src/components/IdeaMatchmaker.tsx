import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowRight,
  Bookmark,
  Check,
  Download,
  FileText,
  RotateCcw,
  Share2,
  SlidersHorizontal,
} from 'lucide-react';
import { ALL_VENTURES, type DivisionId, type VentureIdea } from '../data/ventures';
import {
  computeStartupMatch,
  type FeatureKey,
  type SubscriptionTier,
  type TeamProfile,
} from '../utils/entitlements';
import {
  BUSINESS_TYPE_OPTIONS,
  CAPITAL_OPTIONS,
  DEFAULT_FOUNDER_FIT_WEIGHTS,
  FACTOR_META,
  HOURS_OPTIONS,
  SKILL_OPTIONS,
  cloneDefaultProfile,
  evaluateFounderFit,
  loadFounderFitProfile,
  saveFounderFitProfile,
  toLegacyMatchInput,
  type BusinessTypePref,
  type FounderFitFactorId,
  type FounderFitProfile,
  type FounderSkill,
} from '../utils/founderFit';
import {
  downloadFounderProgressReport,
  loadSavedPlaybookIds,
  saveLastMatchInput,
} from '../utils/founderReport';
import {
  EVIDENCE_STRENGTH_STYLES,
  INDUSTRY_OPTIONS,
  buildResearchOpportunityRecords,
  isResearchStale,
  loadReviewedDateOverrides,
} from '../utils/researchLibrary';
import { buildShareCardDataUrl } from '../utils/shareCard';

interface Props {
  tier: SubscriptionTier;
  onOpenVenture: (venture: VentureIdea) => void;
  onTriggerPaywall: (feature: FeatureKey, ventureNumber?: number) => void;
  onShareReferral: (ventureNumber?: number) => Promise<void>;
  referralCopied: boolean;
  savedIds?: number[];
  onToggleSaved?: (ventureNumber: number) => void;
  compactHeader?: boolean;
  onOpenValidationWorkspace?: (ventureNumber: number) => void;
}

const TEAM_OPTIONS: ReadonlyArray<{ id: TeamProfile; label: string }> = [
  { id: 'solo', label: 'Solo founder' },
  { id: 'small', label: '2–5 people' },
  { id: 'scaled', label: '6+ people' },
];

function toggleArrayItem<T extends string>(items: T[], target: T): T[] {
  return items.includes(target) ? items.filter((item) => item !== target) : [...items, target];
}

export function IdeaMatchmaker({
  onOpenVenture,
  onShareReferral,
  referralCopied,
  savedIds = [],
  onToggleSaved,
  compactHeader = false,
  onOpenValidationWorkspace,
}: Props) {
  const [profile, setProfile] = useState<FounderFitProfile>(() => loadFounderFitProfile());
  const [selectedRank, setSelectedRank] = useState<number>(0);
  const [downloadedCard, setDownloadedCard] = useState(false);
  const [downloadedReport, setDownloadedReport] = useState(false);

  const records = useMemo(
    () => buildResearchOpportunityRecords(ALL_VENTURES, loadReviewedDateOverrides()),
    []
  );

  const evaluation = useMemo(
    () => evaluateFounderFit(profile, records),
    [profile, records]
  );

  const topThree = evaluation.matches.slice(0, 3);
  const activeIndex = Math.min(selectedRank, Math.max(0, topThree.length - 1));
  const selected = topThree[activeIndex] ?? evaluation.matches[0];

  useEffect(() => {
    saveFounderFitProfile(profile);
    saveLastMatchInput(toLegacyMatchInput(profile));
  }, [profile]);

  const legacyMatch = useMemo(
    () => computeStartupMatch(ALL_VENTURES, toLegacyMatchInput(profile)),
    [profile]
  );

  const isSaved = selected ? savedIds.includes(selected.record.id) : false;
  const isStale = selected ? isResearchStale(selected.record.lastReviewed) : false;

  const updateInterest = (id: DivisionId) => {
    setSelectedRank(0);
    setProfile((prev) => ({ ...prev, interests: toggleArrayItem(prev.interests, id) }));
  };

  const updateSkill = (id: FounderSkill) => {
    setSelectedRank(0);
    setProfile((prev) => ({ ...prev, skills: toggleArrayItem(prev.skills, id) }));
  };

  const updateBusinessType = (id: BusinessTypePref) => {
    setSelectedRank(0);
    setProfile((prev) => ({ ...prev, businessTypes: toggleArrayItem(prev.businessTypes, id) }));
  };

  const updateWeight = (id: FounderFitFactorId, value: number) => {
    setSelectedRank(0);
    setProfile((prev) => ({
      ...prev,
      weights: { ...prev.weights, [id]: value },
    }));
  };

  const resetWeights = () => {
    setSelectedRank(0);
    setProfile((prev) => ({
      ...prev,
      weights: { ...DEFAULT_FOUNDER_FIT_WEIGHTS },
    }));
  };

  const resetAll = () => {
    setSelectedRank(0);
    setProfile(cloneDefaultProfile());
  };

  const handleDownloadCard = () => {
    if (!selected) return;
    const dataUrl = buildShareCardDataUrl({
      venture: selected.record.venture,
      fitScore: selected.weightedScore,
      timeToFirstRevenue: legacyMatch.topMatch.timeToFirstRevenue,
    });
    if (!dataUrl) return;
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `meridian-alignment-${String(selected.record.id).padStart(2, '0')}.png`;
    a.click();
    setDownloadedCard(true);
    window.setTimeout(() => setDownloadedCard(false), 2400);
  };

  const handleDownloadReport = () => {
    downloadFounderProgressReport({
      match: legacyMatch,
      matchInput: toLegacyMatchInput(profile),
      completedTaskIds: loadSavedPlaybookIds(),
    });
    setDownloadedReport(true);
    window.setTimeout(() => setDownloadedReport(false), 2400);
  };

  if (!selected) return null;

  const exactSum = selected.factors.reduce((sum, f) => sum + f.weightedContribution, 0);

  return (
    <section
      id="matchmaker"
      className={compactHeader ? 'scroll-mt-20' : 'scroll-mt-20 max-w-[1360px] mx-auto px-4 sm:px-6'}
    >
      <div className={compactHeader ? 'space-y-5' : 'rounded-2xl border border-[#DCE2DC] bg-[#F2F3ED] p-4 sm:p-8 space-y-6'}>
        {compactHeader ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs font-mono text-[#68736F]">
              Evaluating {records.length} research records live · weights sum to 100%
            </p>
            <button
              type="button"
              onClick={resetAll}
              className="h-8 px-3 rounded-lg border border-[#C6CFC7] bg-white hover:bg-[#EAECE5] text-xs font-medium text-[#364440] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset profile
            </button>
          </div>
        ) : (
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#DCE2DC] pb-5">
            <div className="max-w-2xl space-y-1.5">
              <p className="text-xs font-medium text-[#24786A]">
                Transparent Founder Fit Engine
              </p>
              <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#172321]">
                Compare opportunities against your real constraints
              </h2>
              <p className="text-sm text-[#43504C] leading-relaxed">
                Enter your interests, skills, available resources, and preferred business types. Meridian scores all {records.length} research records transparently, explains every factor, flags uncertainties, and lets you re-weight priorities live.
              </p>
            </div>
            <button
              type="button"
              onClick={resetAll}
              className="self-start md:self-auto h-9 px-3 rounded-lg border border-[#C6CFC7] bg-white hover:bg-[#EAECE5] text-xs font-medium text-[#364440] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset profile
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left column: Inputs & Priority Sliders */}
          <div className="lg:col-span-5 rounded-xl border border-[#DCE2DC] bg-white p-5 sm:p-6 space-y-6">
            {/* 1. Interests */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#172321]">1. Interests</span>
                <span className="text-[11px] font-mono text-[#68736F]">
                  {profile.interests.length === 0 ? 'None (neutral)' : `${profile.interests.length} selected`}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {INDUSTRY_OPTIONS.map((opt) => {
                  const active = profile.interests.includes(opt.id);
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => updateInterest(opt.id)}
                      className={`min-h-9 py-1.5 px-3 rounded-lg border text-xs font-medium text-left flex items-center justify-between gap-2 transition-colors ${
                        active
                          ? 'border-[#24786A] bg-[#EAF3F0] text-[#172321]'
                          : 'border-[#DCE2DC] bg-[#F2F3ED] text-[#43504C] hover:border-[#9CA3AF]'
                      }`}
                    >
                      <span className="truncate">{opt.label}</span>
                      {active && <Check className="w-3.5 h-3.5 text-[#24786A] shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 2. Skills */}
            <div className="space-y-2.5 border-t border-[#EAECE5] pt-5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#172321]">2. Skills</span>
                <span className="text-[11px] font-mono text-[#68736F]">
                  {profile.skills.length === 0 ? 'None (neutral)' : `${profile.skills.length} selected`}
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {SKILL_OPTIONS.map((opt) => {
                  const active = profile.skills.includes(opt.id);
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => updateSkill(opt.id)}
                      className={`min-h-8 py-1 px-2.5 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
                        active
                          ? 'border-[#172321] bg-[#172321] text-white'
                          : 'border-[#DCE2DC] bg-[#F2F3ED] text-[#43504C] hover:border-[#9CA3AF]'
                      }`}
                    >
                      {active && <Check className="w-3 h-3 shrink-0" />}
                      <span>{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 3. Available resources */}
            <div className="space-y-3 border-t border-[#EAECE5] pt-5">
              <span className="block text-xs font-semibold text-[#172321]">
                3. Available resources
              </span>

              <div className="space-y-1.5">
                <div className="text-[11px] text-[#68736F]">Team size</div>
                <div className="grid grid-cols-3 gap-2">
                  {TEAM_OPTIONS.map((opt) => {
                    const active = profile.resources.teamSize === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => {
                          setSelectedRank(0);
                          setProfile((prev) => ({
                            ...prev,
                            resources: { ...prev.resources, teamSize: opt.id },
                          }));
                        }}
                        className={`h-9 px-2 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap ${
                          active
                            ? 'border-[#172321] bg-[#172321] text-white'
                            : 'border-[#DCE2DC] bg-[#F2F3ED] text-[#43504C] hover:border-[#9CA3AF]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="text-[11px] text-[#68736F]">Capital / runway</div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {CAPITAL_OPTIONS.map((opt) => {
                    const active = profile.resources.capital === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => {
                          setSelectedRank(0);
                          setProfile((prev) => ({
                            ...prev,
                            resources: { ...prev.resources, capital: opt.id },
                          }));
                        }}
                        className={`py-2 px-2.5 rounded-lg border text-left transition-colors ${
                          active
                            ? 'border-[#24786A] bg-[#EAF3F0] text-[#172321]'
                            : 'border-[#DCE2DC] bg-[#F2F3ED] text-[#43504C] hover:border-[#9CA3AF]'
                        }`}
                      >
                        <div className="text-xs font-medium leading-tight">{opt.label}</div>
                        <div className="text-[10px] text-[#68736F] mt-0.5 leading-tight">{opt.hint}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="text-[11px] text-[#68736F]">Weekly availability</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {HOURS_OPTIONS.map((opt) => {
                    const active = profile.resources.weeklyHours === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => {
                          setSelectedRank(0);
                          setProfile((prev) => ({
                            ...prev,
                            resources: { ...prev.resources, weeklyHours: opt.id },
                          }));
                        }}
                        className={`h-9 px-3 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap ${
                          active
                            ? 'border-[#172321] bg-[#172321] text-white'
                            : 'border-[#DCE2DC] bg-[#F2F3ED] text-[#43504C] hover:border-[#9CA3AF]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* 4. Preferred business types */}
            <div className="space-y-2.5 border-t border-[#EAECE5] pt-5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#172321]">
                  4. Preferred business types
                </span>
                <span className="text-[11px] font-mono text-[#68736F]">
                  {profile.businessTypes.length === 0 ? 'None (neutral)' : `${profile.businessTypes.length} selected`}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {BUSINESS_TYPE_OPTIONS.map((opt) => {
                  const active = profile.businessTypes.includes(opt.id);
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => updateBusinessType(opt.id)}
                      className={`min-h-9 py-1.5 px-3 rounded-lg border text-xs font-medium text-left flex items-center justify-between gap-2 transition-colors ${
                        active
                          ? 'border-[#24786A] bg-[#EAF3F0] text-[#172321]'
                          : 'border-[#DCE2DC] bg-[#F2F3ED] text-[#43504C] hover:border-[#9CA3AF]'
                      }`}
                    >
                      <span className="truncate">{opt.label}</span>
                      {active && <Check className="w-3.5 h-3.5 text-[#24786A] shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 5. Adjust priorities */}
            <div className="space-y-3 border-t border-[#EAECE5] pt-5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#172321]">
                  <SlidersHorizontal className="w-3.5 h-3.5 text-[#24786A]" />
                  5. Adjust your priorities
                </span>
                <button
                  type="button"
                  onClick={resetWeights}
                  className="text-[11px] font-medium text-[#68736F] hover:text-[#172321] transition-colors"
                >
                  Default weights
                </button>
              </div>
              <p className="text-[11px] text-[#68736F] leading-relaxed">
                Slide each factor from 0 (ignore) to 5 (highest priority). Weights normalize automatically to 100%.
              </p>

              <div className="space-y-3">
                {FACTOR_META.map((factor) => {
                  const priority = profile.weights[factor.id];
                  const weightPct = evaluation.weightPercents[factor.id];
                  return (
                    <div key={factor.id} className="space-y-1">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <label
                          htmlFor={`fit-weight-${factor.id}`}
                          className="font-medium text-[#172321]"
                        >
                          {factor.label}
                        </label>
                        <span className="font-mono tabular-nums text-[11px] text-[#364440]">
                          {priority}/5 · <strong>{weightPct}%</strong>
                        </span>
                      </div>
                      <input
                        id={`fit-weight-${factor.id}`}
                        type="range"
                        min={0}
                        max={5}
                        step={1}
                        value={priority}
                        onChange={(e) => updateWeight(factor.id, Number(e.target.value))}
                        className="w-full h-1.5 bg-[#DCE2DC] rounded-lg appearance-none cursor-pointer accent-[#24786A]"
                      />
                    </div>
                  );
                })}
              </div>

              <div className="rounded-lg bg-[#F2F3ED] border border-[#DCE2DC] p-3 text-[11px] font-mono text-[#364440] leading-relaxed break-words">
                {evaluation.formulaText}
                {evaluation.allWeightsZeroFallback && (
                  <div className="mt-1 text-[#8A562B]">
                    All sliders are 0 — equal 20% weights are active until you raise a priority.
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Right column: Ranked comparison + Factor breakdown + Uncertainties */}
          <div className="lg:col-span-7 flex flex-col gap-4">
            <motion.div
              key={`${selected.record.id}-${selected.weightedScore}-${evaluation.formulaText}`}
              initial={{ opacity: 0.72, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
              className="rounded-xl border border-[#DCE2DC] bg-white p-5 sm:p-6 space-y-5"
            >
              {/* Match Header */}
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#DCE2DC] pb-4">
                <div className="space-y-1 min-w-0 flex-1">
                  <div className="text-xs font-mono text-[#68736F] flex flex-wrap items-center gap-x-2 gap-y-0.5">
                    <span>#{activeIndex + 1} ranked candidate</span>
                    <span>·</span>
                    <span>Record #{String(selected.record.id).padStart(2, '0')}</span>
                    <span>·</span>
                    <span>{selected.record.industry}</span>
                  </div>
                  <h3 className="text-xl sm:text-2xl font-semibold tracking-tight text-[#172321] leading-snug">
                    {selected.record.title}
                  </h3>
                  <p className="text-xs text-[#68736F]">
                    {selected.record.customerType} · {selected.record.problemCategory} · {selected.record.geography} · Reviewed {selected.record.lastReviewed}
                    {isStale ? ' (stale)' : ''}
                  </p>
                </div>

                <div className="text-left sm:text-right font-mono tabular-nums shrink-0">
                  <div className="text-[11px] font-sans text-[#68736F]">Weighted alignment</div>
                  <div className="text-3xl font-semibold text-[#172321] leading-none mt-0.5">
                    {selected.weightedScore}
                    <span className="text-sm font-medium text-[#68736F]">/100</span>
                  </div>
                  <div className="text-[10px] font-sans text-[#68736F] mt-1">
                    Editable heuristic · not a forecast
                  </div>
                </div>
              </div>

              {/* Problem & Evidence snapshot */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div className="sm:col-span-2 rounded-lg bg-[#F2F3ED] border border-[#DCE2DC] p-3 space-y-1">
                  <div className="text-[11px] font-medium text-[#68736F]">Problem being addressed</div>
                  <div className="text-[#172321] leading-relaxed">{selected.record.problem}</div>
                </div>
                <div className="rounded-lg bg-[#F2F3ED] border border-[#DCE2DC] p-3 space-y-1">
                  <div className="text-[11px] font-medium text-[#68736F]">Evidence strength</div>
                  <div
                    className={`text-sm font-semibold ${EVIDENCE_STRENGTH_STYLES[selected.record.evidenceStrength]}`}
                  >
                    {selected.record.evidenceStrength}
                  </div>
                  <div className="text-[11px] text-[#68736F] leading-snug">
                    {isStale ? 'Over 60 days since review' : 'Reviewed within 60 days'}
                  </div>
                </div>
              </div>

              {/* Factor-by-factor transparent explanation */}
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="text-xs font-semibold text-[#172321]">
                    How this score was calculated (5 factors)
                  </h4>
                  <span className="text-[11px] font-mono tabular-nums text-[#68736F]">
                    Total: {exactSum.toFixed(1)} → {selected.weightedScore}/100
                  </span>
                </div>

                <div className="divide-y divide-[#EAECE5] rounded-lg border border-[#DCE2DC] overflow-hidden">
                  {selected.factors.map((factor) => (
                    <div key={factor.id} className="p-3.5 bg-white space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div className="font-semibold text-[#172321]">{factor.label}</div>
                        <div className="font-mono tabular-nums text-[11px] text-[#364440] flex items-center gap-2">
                          <span>{factor.rawScore}/100</span>
                          <span className="text-[#9CA3AF]">×</span>
                          <span>{factor.weightPercent}%</span>
                          <span className="text-[#9CA3AF]">=</span>
                          <strong className="text-[#172321] min-w-[2.75rem] text-right">
                            +{factor.weightedContribution.toFixed(1)}
                          </strong>
                        </div>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-[#EAECE5] overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-200"
                          style={{
                            width: `${factor.rawScore}%`,
                            backgroundColor:
                              factor.rawScore >= 75
                                ? '#059669'
                                : factor.rawScore >= 50
                                  ? '#24786A'
                                  : '#9CA3AF',
                          }}
                        />
                      </div>
                      <p className="text-[11px] text-[#43504C] leading-relaxed">
                        {factor.explanation}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Explicit Uncertainties panel */}
              <div className="rounded-lg border border-[#F5D0A9] bg-[#FFFBEB] p-4 space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#92400E]">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  <span>What is uncertain before committing</span>
                </div>
                <ul className="space-y-1.5 text-xs text-[#78350F] leading-relaxed list-disc pl-4">
                  {selected.uncertainties.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>

              {/* Suggested 30-day validation steps */}
              <div className="space-y-2">
                <h4 className="text-xs font-semibold text-[#172321]">
                  Next 30-day validation steps
                </h4>
                <ol className="space-y-1.5">
                  {selected.thirtyDayPlan.map((step, i) => (
                    <li
                      key={step}
                      className="flex items-start gap-2.5 text-xs text-[#364440] leading-relaxed"
                    >
                      <span className="font-mono text-[#24786A] font-semibold tabular-nums shrink-0">
                        0{i + 1}
                      </span>
                      <span>{step}</span>
                    </li>
                  ))}
                </ol>
              </div>

              {/* Action buttons */}
              <div className="flex flex-wrap items-center gap-2.5 pt-3 border-t border-[#EAECE5]">
                <button
                  type="button"
                  onClick={() => onOpenVenture(selected.record.venture)}
                  className="h-9 px-4 rounded-lg bg-[#24786A] hover:bg-[#1C6055] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
                >
                  Open opportunity brief
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>

                {onOpenValidationWorkspace && (
                  <button
                    type="button"
                    onClick={() => onOpenValidationWorkspace(selected.record.id)}
                    className="h-9 px-3.5 rounded-lg border border-[#172321] bg-[#172321] hover:bg-[#172321] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
                  >
                    Open validation workspace
                  </button>
                )}

                {onToggleSaved && (
                  <button
                    type="button"
                    onClick={() => onToggleSaved(selected.record.id)}
                    className={`h-9 px-3.5 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
                      isSaved
                        ? 'border-[#172321] bg-[#172321] text-white'
                        : 'border-[#C6CFC7] bg-white hover:bg-[#EAECE5] text-[#172321]'
                    }`}
                  >
                    <Bookmark className="w-3.5 h-3.5" />
                    {isSaved ? 'Saved' : 'Save to dashboard'}
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleDownloadCard}
                  className="h-9 px-3.5 rounded-lg border border-[#C6CFC7] bg-white hover:bg-[#EAECE5] text-xs font-medium text-[#172321] inline-flex items-center gap-1.5 transition-colors"
                >
                  {downloadedCard ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-700" />
                      Card saved
                    </>
                  ) : (
                    <>
                      <Download className="w-3.5 h-3.5" />
                      Share card
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => void onShareReferral(selected.record.id)}
                  className="h-9 px-3.5 rounded-lg border border-[#C6CFC7] bg-white hover:bg-[#EAECE5] text-xs font-medium text-[#172321] inline-flex items-center gap-1.5 transition-colors"
                >
                  {referralCopied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-700" />
                      Link copied
                    </>
                  ) : (
                    <>
                      <Share2 className="w-3.5 h-3.5" />
                      Copy link
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleDownloadReport}
                  className="h-9 px-3.5 rounded-lg border border-[#C6CFC7] bg-white hover:bg-[#EAECE5] text-xs font-medium text-[#172321] inline-flex items-center gap-1.5 transition-colors"
                >
                  {downloadedReport ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-700" />
                      Report saved
                    </>
                  ) : (
                    <>
                      <FileText className="w-3.5 h-3.5" />
                      Export report
                    </>
                  )}
                </button>
              </div>
            </motion.div>

            {/* Top 3 comparison switcher */}
            <div className="rounded-xl border border-[#DCE2DC] bg-white overflow-hidden">
              <div className="px-5 py-3 border-b border-[#EAECE5] flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-[#172321]">
                  Top 3 ranked candidates — click to inspect tradeoffs
                </span>
                <span className="font-mono text-[#68736F]">
                  {records.length} records evaluated
                </span>
              </div>
              <div className="divide-y divide-[#EAECE5]">
                {topThree.map((candidate, idx) => {
                  const isActive = idx === activeIndex;
                  const weakest = [...candidate.factors].sort((a, b) => a.rawScore - b.rawScore)[0];
                  return (
                    <button
                      key={candidate.record.id}
                      type="button"
                      onClick={() => setSelectedRank(idx)}
                      className={`w-full px-5 py-3.5 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 text-left transition-colors ${
                        isActive ? 'bg-[#FFF8F4]' : 'hover:bg-[#F2F3ED]'
                      }`}
                    >
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="text-[11px] font-mono text-[#68736F] flex flex-wrap items-center gap-x-2">
                          <span className={isActive ? 'text-[#24786A] font-semibold' : ''}>
                            #{idx + 1}
                          </span>
                          <span>·</span>
                          <span>{candidate.record.industry}</span>
                          <span>·</span>
                          <span className={EVIDENCE_STRENGTH_STYLES[candidate.record.evidenceStrength]}>
                            {candidate.record.evidenceStrength} evidence
                          </span>
                        </div>
                        <div className="text-sm font-medium text-[#172321] truncate">
                          {candidate.record.title}
                        </div>
                        <div className="text-[11px] text-[#68736F]">
                          Lowest factor: {weakest.label} ({weakest.rawScore}/100) · {candidate.uncertainties.length} uncertainty flags
                        </div>
                      </div>
                      <div className="text-right font-mono tabular-nums shrink-0">
                        <div className="text-sm font-semibold text-[#172321]">
                          {candidate.weightedScore}/100
                        </div>
                        <div className="text-[10px] font-sans text-[#68736F]">
                          {isActive ? 'Inspecting' : 'Compare'}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
