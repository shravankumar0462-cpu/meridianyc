import { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowUpRight,
  Bookmark,
  Check,
  RotateCcw,
  Search,
} from 'lucide-react';
import type { DivisionId, VentureIdea } from '../data/ventures';
import { isVentureUnlocked, type FeatureKey, type SubscriptionTier } from '../utils/entitlements';
import {
  CUSTOMER_TYPE_OPTIONS,
  EVIDENCE_STRENGTH_OPTIONS,
  EVIDENCE_STRENGTH_STYLES,
  GEOGRAPHY_OPTIONS,
  INDUSTRY_OPTIONS,
  PROBLEM_CATEGORY_OPTIONS,
  buildResearchOpportunityRecords,
  filterResearchOpportunities,
  isResearchStale,
  loadResearchCorrections,
  loadReviewedDateOverrides,
  removeResearchCorrection,
  saveResearchCorrection,
  saveReviewedDateOverride,
  type CorrectableBriefField,
  type CustomerType,
  type EvidenceStrength,
  type Geography,
  type ProblemCategory,
  type ResearchCorrection,
} from '../utils/researchLibrary';
import {
  EVIDENCE_STRENGTH_RUBRIC,
  SCORING_METHOD_LIMITATIONS,
} from '../utils/researchQuality';
import { EditorialFigure } from './EditorialFigure';
import { EDITORIAL_MEDIA, getOpportunityImage } from '../utils/editorialMedia';

interface Props {
  initialDivision?: DivisionId | 'all';
  watchlist: number[];
  onToggleWatchlist: (ventureNumber: number) => void;
  onOpenVenture: (venture: VentureIdea) => void;
  onOpenCommandPalette?: () => void;
  tier?: SubscriptionTier;
  bonusUnlocked?: number[];
  onTriggerPaywall?: (feature: FeatureKey, ventureNumber?: number) => void;
}

export function ResearchLibraryView({
  initialDivision = 'all',
  watchlist,
  onToggleWatchlist,
  onOpenVenture,
  tier = 'free',
  bonusUnlocked = [],
  onTriggerPaywall,
}: Props) {
  const [query, setQuery] = useState('');
  const [industry, setIndustry] = useState<string>(initialDivision);
  const [customerType, setCustomerType] = useState<CustomerType | 'all'>('all');
  const [problemCategory, setProblemCategory] = useState<ProblemCategory | 'all'>('all');
  const [geography, setGeography] = useState<Geography | 'all'>('all');
  const [evidenceStrength, setEvidenceStrength] = useState<EvidenceStrength | 'all'>('all');
  const [savedOnly, setSavedOnly] = useState(false);
  const [needsReviewOnly, setNeedsReviewOnly] = useState(false);
  const [reviewedOverrides, setReviewedOverrides] = useState<Record<number, string>>(() =>
    loadReviewedDateOverrides()
  );
  const [corrections, setCorrections] = useState<Record<number, ResearchCorrection>>(() =>
    loadResearchCorrections()
  );
  const [showScoringGuide, setShowScoringGuide] = useState(false);
  const [correctingId, setCorrectingId] = useState<number | null>(null);
  const [corrField, setCorrField] = useState<CorrectableBriefField>('evidence');
  const [corrText, setCorrText] = useState('');
  const [corrNote, setCorrNote] = useState('');

  const allRecords = useMemo(
    () => buildResearchOpportunityRecords(undefined, reviewedOverrides),
    [reviewedOverrides]
  );

  const filtered = useMemo(
    () =>
      filterResearchOpportunities(allRecords, {
        query,
        industry,
        customerType,
        problemCategory,
        geography,
        evidenceStrength,
        savedOnly,
        needsReviewOnly,
        savedIds: watchlist,
      }),
    [
      allRecords,
      query,
      industry,
      customerType,
      problemCategory,
      geography,
      evidenceStrength,
      savedOnly,
      needsReviewOnly,
      watchlist,
    ]
  );

  const staleCount = useMemo(
    () => allRecords.filter((rec) => isResearchStale(rec.lastReviewed)).length,
    [allRecords]
  );

  const activeFilterCount =
    (industry !== 'all' ? 1 : 0) +
    (customerType !== 'all' ? 1 : 0) +
    (problemCategory !== 'all' ? 1 : 0) +
    (geography !== 'all' ? 1 : 0) +
    (evidenceStrength !== 'all' ? 1 : 0) +
    (savedOnly ? 1 : 0) +
    (needsReviewOnly ? 1 : 0) +
    (query.trim() ? 1 : 0);

  const resetFilters = () => {
    setQuery('');
    setIndustry('all');
    setCustomerType('all');
    setProblemCategory('all');
    setGeography('all');
    setEvidenceStrength('all');
    setSavedOnly(false);
    setNeedsReviewOnly(false);
  };

  const handleMarkReviewed = (id: number) => {
    setReviewedOverrides(saveReviewedDateOverride(id));
  };

  const handleOpenRecord = (venture: VentureIdea) => {
    if (isVentureUnlocked(tier, venture.number, bonusUnlocked)) {
      onOpenVenture(venture);
    } else if (onTriggerPaywall) {
      onTriggerPaywall('all-ventures', venture.number);
    } else {
      onOpenVenture(venture);
    }
  };

  return (
    <div className="max-w-[1200px] mx-auto w-full px-5 sm:px-6 py-8 sm:py-10 space-y-6 min-w-0">
      {/* Header */}
      <div className="rounded-2xl border border-[#DCE2DC] bg-white overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <p className="text-xs font-medium text-[#8A562B]">Research library</p>
              <h1 className="text-3xl sm:text-4xl text-[#172321]">
                Structured opportunity briefs
              </h1>
              <p className="text-sm text-[#43504C] leading-relaxed max-w-xl">
                Every entry documents the problem, buyer, existing solutions, supporting evidence, known competition, open unknowns, and last review date. No inflated forecasts or success probabilities.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[#68736F] font-mono tabular-nums">
              <span>
                {filtered.length} of {allRecords.length} shown · {staleCount} due for review
              </span>
              <button
                type="button"
                onClick={() => setShowScoringGuide((v) => !v)}
                className="font-sans text-xs font-medium text-[#24786A] hover:underline"
              >
                {showScoringGuide ? 'Hide scoring method' : 'How evidence scoring works'}
              </button>
            </div>
          </div>
          <div className="lg:col-span-5 relative min-h-[180px] border-t lg:border-t-0 lg:border-l border-[#DCE2DC] bg-[#EAECE5]">
            <img
              src={EDITORIAL_MEDIA.evidenceArchive.src}
              alt={EDITORIAL_MEDIA.evidenceArchive.alt}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
        {showScoringGuide && (
          <div className="border-t border-[#DCE2DC] bg-[#F7F6F1] px-6 sm:px-8 py-4 space-y-2.5 text-xs text-[#364440]">
            <div className="font-semibold text-[#172321]">How evidence strength is assigned</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {EVIDENCE_STRENGTH_RUBRIC.map((row) => (
                <div key={row.level} className="rounded-lg border border-[#DCE2DC] bg-white p-3 space-y-1">
                  <div className={`font-mono font-semibold ${EVIDENCE_STRENGTH_STYLES[row.level]}`}>
                    {row.level}
                  </div>
                  <p className="text-[11px] leading-relaxed text-[#43504C]">{row.criteria}</p>
                </div>
              ))}
            </div>
            <p className="text-[11px] text-[#68736F]">
              Records older than 60 days are flagged for review. {SCORING_METHOD_LIMITATIONS}
            </p>
          </div>
        )}
      </div>

      {/* Filter Bar: Search + 5 Required Filter Dimensions */}
      <div className="border border-[#DCE2DC] rounded-xl bg-white p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1 min-w-0">
            <Search className="w-4 h-4 text-[#68736F] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search problem, customer, competition, or unknown..."
              aria-label="Search research library"
              className="w-full h-10 pl-9 pr-3 rounded-lg border border-[#C6CFC7] bg-white text-sm text-[#172321] placeholder:text-[#68736F] focus:outline-none focus:ring-2 focus:ring-[#24786A]/30 focus:border-[#24786A]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setSavedOnly((v) => !v)}
              className={`h-10 px-3 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                savedOnly
                  ? 'border-[#24786A] bg-[#EAF3F0] text-[#172321]'
                  : 'border-[#C6CFC7] bg-white text-[#43504C] hover:text-[#172321]'
              }`}
            >
              <Bookmark className="w-3.5 h-3.5" />
              Saved ({watchlist.length})
            </button>
            <button
              type="button"
              onClick={() => setNeedsReviewOnly((v) => !v)}
              className={`h-10 px-3 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                needsReviewOnly
                  ? 'border-[#24786A] bg-[#EAF3F0] text-[#172321]'
                  : 'border-[#C6CFC7] bg-white text-[#43504C] hover:text-[#172321]'
              }`}
            >
              <AlertCircle className="w-3.5 h-3.5" />
              Needs review
            </button>
            {activeFilterCount > 0 && (
              <button
                type="button"
                onClick={resetFilters}
                className="h-10 px-3 rounded-lg text-xs font-medium text-[#43504C] hover:text-[#172321] inline-flex items-center gap-1 whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <label className="flex flex-col gap-1 text-[11px] font-medium text-[#68736F]">
            Industry
            <select
              value={industry}
              onChange={(e) => setIndustry(e.target.value)}
              className="h-9 px-2.5 rounded-lg border border-[#C6CFC7] bg-white text-xs text-[#172321] focus:outline-none focus:ring-2 focus:ring-[#24786A]/30"
            >
              <option value="all">All industries</option>
              {INDUSTRY_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1 text-[11px] font-medium text-[#68736F]">
            Customer type
            <select
              value={customerType}
              onChange={(e) => setCustomerType(e.target.value as CustomerType | 'all')}
              className="h-9 px-2.5 rounded-lg border border-[#C6CFC7] bg-white text-xs text-[#172321] focus:outline-none focus:ring-2 focus:ring-[#24786A]/30"
            >
              <option value="all">All customers</option>
              {CUSTOMER_TYPE_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1 text-[11px] font-medium text-[#68736F]">
            Problem category
            <select
              value={problemCategory}
              onChange={(e) => setProblemCategory(e.target.value as ProblemCategory | 'all')}
              className="h-9 px-2.5 rounded-lg border border-[#C6CFC7] bg-white text-xs text-[#172321] focus:outline-none focus:ring-2 focus:ring-[#24786A]/30"
            >
              <option value="all">All problems</option>
              {PROBLEM_CATEGORY_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1 text-[11px] font-medium text-[#68736F]">
            Geography
            <select
              value={geography}
              onChange={(e) => setGeography(e.target.value as Geography | 'all')}
              className="h-9 px-2.5 rounded-lg border border-[#C6CFC7] bg-white text-xs text-[#172321] focus:outline-none focus:ring-2 focus:ring-[#24786A]/30"
            >
              <option value="all">All geographies</option>
              {GEOGRAPHY_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1 text-[11px] font-medium text-[#68736F]">
            Evidence strength
            <select
              value={evidenceStrength}
              onChange={(e) => setEvidenceStrength(e.target.value as EvidenceStrength | 'all')}
              className="h-9 px-2.5 rounded-lg border border-[#C6CFC7] bg-white text-xs text-[#172321] focus:outline-none focus:ring-2 focus:ring-[#24786A]/30"
            >
              <option value="all">All levels</option>
              {EVIDENCE_STRENGTH_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      {/* Results */}
      {filtered.length === 0 ? (
        <div className="border border-[#DCE2DC] rounded-xl bg-white p-10 text-center space-y-3">
          <div className="text-sm font-semibold text-[#172321]">
            No opportunities match your current filters
          </div>
          <p className="text-xs text-[#68736F]">
            Try broadening one of the filter dimensions or clearing your search query.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="h-9 px-4 rounded-lg border border-[#C6CFC7] bg-white hover:bg-[#EAECE5] text-xs font-semibold text-[#172321]"
          >
            Reset all filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-5 items-stretch">
          {filtered.map((rec) => {
            const isSaved = watchlist.includes(rec.id);
            const stale = isResearchStale(rec.lastReviewed);
            const unlocked = isVentureUnlocked(tier, rec.id, bonusUnlocked);
            const photo = getOpportunityImage(rec.venture.divisionId, rec.id);
            const userCorr = corrections[rec.id];
            const isCorrecting = correctingId === rec.id;
            const displayProblem = userCorr?.field === 'problem' ? userCorr.correctedText : rec.problem;
            const displayCustomer = userCorr?.field === 'customer' ? userCorr.correctedText : rec.customer;
            const displayEvidence = userCorr?.field === 'evidence' ? userCorr.correctedText : rec.evidence;
            const displayCompetition = userCorr?.field === 'competition' ? userCorr.correctedText : rec.competition;
            const displayUnknowns = userCorr?.field === 'unknowns' ? userCorr.correctedText : rec.unknowns;

            return (
              <article
                key={rec.id}
                className="border border-[#DCE2DC] rounded-2xl bg-white overflow-hidden flex flex-col justify-between min-w-0 hover:border-[#C6CFC7] transition-colors card-lift"
              >
                <div className="flex flex-col min-w-0">
                  <EditorialFigure
                    src={photo.src}
                    alt={photo.alt}
                    aspectClass="aspect-[16/7]"
                    roundedClass="rounded-none"
                    className="[&>div]:border-0 [&>div]:border-b [&>div]:border-[#DCE2DC]"
                  />
                  <div className="p-5 sm:p-6 space-y-4 min-w-0">
                  {/* Card Header */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-mono text-[#68736F]">
                        <span>#{String(rec.id).padStart(2, '0')}</span>
                        <span aria-hidden="true">·</span>
                        <span>{rec.industry}</span>
                        <span aria-hidden="true">·</span>
                        <span>{rec.geography}</span>
                      </div>
                      <h2 className="text-xl text-[#172321] leading-snug">
                        {rec.title}
                      </h2>
                    </div>

                    <div className="text-right shrink-0">
                      <div className="text-[10px] font-mono text-[#68736F]">Evidence</div>
                      <div className={`text-xs font-mono font-semibold ${EVIDENCE_STRENGTH_STYLES[rec.evidenceStrength]}`}>
                        {rec.evidenceStrength}
                      </div>
                    </div>
                  </div>

                  {/* All 7 Exact Required Fields */}
                  <dl className="divide-y divide-[#EAECE5] border-y border-[#EAECE5] text-xs">
                    <div className="py-2.5 grid grid-cols-1 sm:grid-cols-12 gap-1 sm:gap-3">
                      <dt className="sm:col-span-4 font-semibold text-[#172321]">Problem</dt>
                      <dd className="sm:col-span-8 text-[#364440] leading-relaxed">{displayProblem}</dd>
                    </div>
                    <div className="py-2.5 grid grid-cols-1 sm:grid-cols-12 gap-1 sm:gap-3">
                      <dt className="sm:col-span-4 font-semibold text-[#172321]">Customer</dt>
                      <dd className="sm:col-span-8 text-[#364440] leading-relaxed">
                        {displayCustomer} <span className="text-[#68736F]">({rec.customerType})</span>
                      </dd>
                    </div>
                    <div className="py-2.5 grid grid-cols-1 sm:grid-cols-12 gap-1 sm:gap-3">
                      <dt className="sm:col-span-4 font-semibold text-[#172321]">Existing solutions</dt>
                      <dd className="sm:col-span-8 text-[#364440] leading-relaxed">{rec.existingSolutions}</dd>
                    </div>
                    <div className="py-2.5 grid grid-cols-1 sm:grid-cols-12 gap-1 sm:gap-3">
                      <dt className="sm:col-span-4 font-semibold text-[#172321]">Evidence</dt>
                      <dd className="sm:col-span-8 text-[#364440] leading-relaxed">{displayEvidence}</dd>
                    </div>
                    <div className="py-2.5 grid grid-cols-1 sm:grid-cols-12 gap-1 sm:gap-3">
                      <dt className="sm:col-span-4 font-semibold text-[#172321]">Competition</dt>
                      <dd className="sm:col-span-8 text-[#364440] leading-relaxed">{displayCompetition}</dd>
                    </div>
                    <div className="py-2.5 grid grid-cols-1 sm:grid-cols-12 gap-1 sm:gap-3">
                      <dt className="sm:col-span-4 font-semibold text-[#172321]">Unknowns</dt>
                      <dd className="sm:col-span-8 text-[#364440] leading-relaxed">{displayUnknowns}</dd>
                    </div>
                    <div className="py-2.5 grid grid-cols-1 sm:grid-cols-12 gap-1 sm:gap-3">
                      <dt className="sm:col-span-4 font-semibold text-[#172321]">Last reviewed</dt>
                      <dd className="sm:col-span-8 flex flex-wrap items-center justify-between gap-2 font-mono tabular-nums text-[#364440]">
                        <span className={stale ? 'text-[#8A562B] dark:text-[#FBBF24] font-medium' : ''}>
                          {rec.lastReviewed}
                          {stale ? ' · Review due (>60d)' : ''}
                        </span>
                        {stale && (
                          <button
                            type="button"
                            onClick={() => handleMarkReviewed(rec.id)}
                            className="font-sans text-[11px] font-medium text-[#172321] hover:text-[#24786A] underline underline-offset-2"
                          >
                            Mark reviewed
                          </button>
                        )}
                      </dd>
                    </div>
                  </dl>

                  {userCorr && !isCorrecting && (
                    <div className="rounded-lg border border-[#C5DDD7] bg-[#E6F1EE]/60 px-3 py-2 text-[11px] text-[#1C6055] flex flex-wrap items-center justify-between gap-2">
                      <span>
                        <strong>Local correction ({userCorr.field}, {userCorr.updatedDate}):</strong>{' '}
                        {userCorr.note || 'Updated by you.'}
                      </span>
                      <button
                        type="button"
                        onClick={() => setCorrections(removeResearchCorrection(rec.id))}
                        className="font-medium underline underline-offset-2 hover:text-[#172321]"
                      >
                        Reset
                      </button>
                    </div>
                  )}

                  {isCorrecting && (
                    <div className="rounded-xl border border-[#DCE2DC] bg-[#F7F6F1] p-3.5 space-y-2.5 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-[#172321]">Correct an inaccurate detail</span>
                        <select
                          aria-label="Field to correct"
                          value={corrField}
                          onChange={(e) => {
                            const nextField = e.target.value as CorrectableBriefField;
                            setCorrField(nextField);
                            setCorrText(rec[nextField]);
                          }}
                          className="h-7 px-2 rounded-md border border-[#C6CFC7] bg-white text-[11px] text-[#172321]"
                        >
                          <option value="problem">Problem</option>
                          <option value="customer">Customer</option>
                          <option value="evidence">Evidence</option>
                          <option value="competition">Competition</option>
                          <option value="unknowns">Unknowns</option>
                        </select>
                      </div>
                      <textarea
                        rows={2}
                        aria-label="Corrected text"
                        value={corrText}
                        onChange={(e) => setCorrText(e.target.value)}
                        className="w-full px-2.5 py-2 rounded-lg border border-[#C6CFC7] bg-white text-xs text-[#172321] focus:outline-none focus:border-[#24786A]"
                      />
                      <input
                        type="text"
                        aria-label="Correction source or reason"
                        value={corrNote}
                        onChange={(e) => setCorrNote(e.target.value)}
                        placeholder="Source or reason (e.g. Updated after Q4 earnings or interview)"
                        className="w-full h-8 px-2.5 rounded-lg border border-[#C6CFC7] bg-white text-xs text-[#172321] focus:outline-none focus:border-[#24786A]"
                      />
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            if (!corrText.trim()) return;
                            setCorrections(
                              saveResearchCorrection(rec.id, {
                                field: corrField,
                                correctedText: corrText,
                                note: corrNote,
                              })
                            );
                            setCorrectingId(null);
                          }}
                          className="h-7 px-3 rounded-md bg-[#24786A] hover:bg-[#1C6055] text-white text-[11px] font-semibold"
                        >
                          Save correction
                        </button>
                        <button
                          type="button"
                          onClick={() => setCorrectingId(null)}
                          className="h-7 px-2.5 rounded-md border border-[#C6CFC7] bg-white text-[11px] text-[#43504C]"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}
                  </div>
                </div>

                {/* Card Actions */}
                <div className="px-5 sm:px-6 pb-5 sm:pb-6 flex flex-wrap items-center justify-between gap-2 pt-1">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onToggleWatchlist(rec.id)}
                      className={`h-9 px-3 rounded-xl border text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                        isSaved
                          ? 'border-[#24786A] bg-[#EAF3F0] text-[#172321]'
                          : 'border-[#C6CFC7] bg-white hover:bg-[#EAECE5] text-[#43504C]'
                      }`}
                    >
                      {isSaved ? <Check className="w-3.5 h-3.5 text-[#24786A]" /> : <Bookmark className="w-3.5 h-3.5" />}
                      {isSaved ? 'Saved' : 'Save'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setCorrectingId(rec.id);
                        setCorrField(userCorr?.field ?? 'evidence');
                        setCorrText(userCorr?.correctedText ?? rec[userCorr?.field ?? 'evidence']);
                        setCorrNote(userCorr?.note ?? '');
                      }}
                      className="h-9 px-3 rounded-xl border border-[#C6CFC7] bg-white hover:bg-[#EAECE5] text-xs font-medium text-[#43504C] hover:text-[#172321] transition-colors whitespace-nowrap"
                    >
                      Correct / flag
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleOpenRecord(rec.venture)}
                    className="h-9 px-3.5 rounded-xl bg-[#24786A] hover:bg-[#1C6055] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                  >
                    {unlocked ? 'Open brief' : 'Preview brief'}
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
