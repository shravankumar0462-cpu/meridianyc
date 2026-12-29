import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, ArrowRight, Download } from 'lucide-react';
import {
  DECISION_WALKTHROUGH_STAGES,
  EVIDENCE_KIND_META,
  SAMPLE_CASE_STUDY,
  buildSampleResearchReportHtml,
  countEvidenceByKind,
  filterEvidenceByType,
  type EvidenceKind,
} from '../utils/decisionWalkthrough';
import { EASE_FLUID } from './MotionPrimitives';
import { EditorialFigure } from './EditorialFigure';
import { EDITORIAL_MEDIA } from '../utils/editorialMedia';

const FILTER_OPTIONS: Array<{ id: EvidenceKind | 'all'; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'source', label: 'Source' },
  { id: 'estimate', label: 'Estimate' },
  { id: 'assumption', label: 'Assumption' },
  { id: 'unknown', label: 'Unknown' },
];

const STAGE_MEDIA = [
  EDITORIAL_MEDIA.problemDesk,
  EDITORIAL_MEDIA.evidenceArchive,
  EDITORIAL_MEDIA.experimentsTable,
  EDITORIAL_MEDIA.decisionLedger,
] as const;

export function DecisionWalkthroughSection() {
  const [stageIdx, setStageIdx] = useState(0);
  const [evidenceFilter, setEvidenceFilter] = useState<EvidenceKind | 'all'>('all');

  const stage = DECISION_WALKTHROUGH_STAGES[stageIdx];
  const counts = countEvidenceByKind(stage.evidence);
  const visibleEvidence = filterEvidenceByType(stage.evidence, evidenceFilter);

  const handleSelectStage = (idx: number) => {
    setStageIdx(idx);
    setEvidenceFilter('all');
  };

  const handleDownloadSampleReport = () => {
    const html = buildSampleResearchReportHtml();
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'meridian-sample-decision-report.html';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section
      id="decision-walkthrough"
      aria-labelledby="decision-walkthrough-heading"
      className="scroll-mt-24 max-w-[1200px] mx-auto px-6 space-y-8"
    >
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-medium text-[#24786A]">
            See how a decision is made
          </p>
          <h2
            id="decision-walkthrough-heading"
            className="text-2xl sm:text-4xl font-semibold tracking-tight text-[#172321] [text-wrap:balance]"
          >
            From raw assumption to documented decision
          </h2>
          <p className="text-sm sm:text-[15px] text-[#43504C] leading-relaxed">
            Walk through one sample idea — <span className="font-medium text-[#172321]">{SAMPLE_CASE_STUDY.title}</span> — to see how Meridian separates verified observations from guesses before you spend months building.
          </p>
        </div>

        <button
          type="button"
          onClick={handleDownloadSampleReport}
          className="h-10 px-4 rounded-lg border border-[#C6CFC7] bg-white hover:bg-[#EAECE5] text-xs font-semibold text-[#172321] inline-flex items-center justify-center gap-2 self-start lg:self-auto whitespace-nowrap transition-colors shrink-0"
        >
          <Download className="w-3.5 h-3.5" />
          Download Sample Report
        </button>
      </div>

      {/* 4-Step Interactive Stage Rail */}
      <div
        role="tablist"
        aria-label="Decision walkthrough stages"
        className="grid grid-cols-2 lg:grid-cols-4 border border-[#DCE2DC] rounded-xl overflow-hidden bg-white divide-y lg:divide-y-0 lg:divide-x divide-[#DCE2DC]"
      >
        {DECISION_WALKTHROUGH_STAGES.map((item, idx) => {
          const active = idx === stageIdx;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => handleSelectStage(idx)}
              className={`relative p-4 sm:p-5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#24786A] ${
                active
                  ? 'bg-[#F2F3ED]'
                  : 'bg-white hover:bg-[#F2F3ED] dark:hover:bg-[#1F2E2A]'
              }`}
            >
              <div className="flex items-center justify-between gap-2 text-xs font-mono tabular-nums">
                <span className={active ? 'text-[#24786A] font-semibold' : 'text-[#68736F]'}>
                  {item.stepNumber}
                </span>
                <span className="text-[#68736F]">{item.timeframe}</span>
              </div>
              <div
                className={`mt-1.5 text-sm font-semibold ${
                  active ? 'text-[#172321]' : 'text-[#43504C]'
                }`}
              >
                {item.label}
              </div>
              {active && (
                <motion.span
                  layoutId="walkthrough-active-bar"
                  transition={{ duration: 0.2, ease: EASE_FLUID }}
                  className="absolute left-0 right-0 bottom-0 h-[2px] bg-[#24786A]"
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Balanced 2-Column Narrative + Evidence Ledger */}
      <AnimatePresence mode="wait">
        <motion.div
          key={stage.id}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.22, ease: EASE_FLUID }}
          className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch"
        >
          {/* Left: Narrative & Stage Outcome */}
          <div className="lg:col-span-5 border border-[#DCE2DC] rounded-2xl bg-white p-6 sm:p-7 flex flex-col justify-between gap-6">
            <div className="space-y-5">
              <EditorialFigure
                src={(STAGE_MEDIA[stageIdx] ?? EDITORIAL_MEDIA.decisionLedger).src}
                alt={(STAGE_MEDIA[stageIdx] ?? EDITORIAL_MEDIA.decisionLedger).alt}
                aspectClass="aspect-[16/9]"
                roundedClass="rounded-xl"
              />
              <div className="text-xs font-mono text-[#8A562B]">
                Stage {stage.stepNumber} · {stage.timeframe}
              </div>
              <h3 className="text-2xl text-[#172321] leading-snug [text-wrap:balance]">
                {stage.headline}
              </h3>
              <p className="text-sm text-[#43504C] leading-relaxed">
                {stage.summary}
              </p>

              <div className="border-t border-[#DCE2DC] pt-4 space-y-1">
                <div className="text-xs text-[#68736F]">{stage.beforeAfter.label}</div>
                <div className="text-2xl font-semibold font-mono tabular-nums text-[#172321]">
                  {stage.beforeAfter.value}
                </div>
                <div className="text-xs text-[#43504C]">{stage.beforeAfter.context}</div>
              </div>

              <div className="border-t border-[#DCE2DC] pt-4 space-y-1">
                <div className="text-xs font-semibold text-[#172321]">What changed</div>
                <p className="text-sm text-[#43504C] leading-relaxed">{stage.keyShift}</p>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 pt-4 border-t border-[#DCE2DC]">
              <button
                type="button"
                disabled={stageIdx === 0}
                onClick={() => handleSelectStage(Math.max(0, stageIdx - 1))}
                className="h-9 px-3.5 rounded-lg border border-[#C6CFC7] bg-white hover:bg-[#EAECE5] disabled:opacity-40 disabled:cursor-not-allowed text-xs font-medium text-[#172321] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Previous
              </button>
              <span className="text-xs font-mono tabular-nums text-[#68736F]">
                {stageIdx + 1} / {DECISION_WALKTHROUGH_STAGES.length}
              </span>
              <button
                type="button"
                disabled={stageIdx === DECISION_WALKTHROUGH_STAGES.length - 1}
                onClick={() =>
                  handleSelectStage(Math.min(DECISION_WALKTHROUGH_STAGES.length - 1, stageIdx + 1))
                }
                className="h-9 px-3.5 rounded-lg bg-[#172321] hover:bg-[#233330] disabled:opacity-40 disabled:cursor-not-allowed text-xs font-semibold text-white inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
              >
                Next stage
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Right: Evidence Ledger with Filter Buttons */}
          <div className="lg:col-span-7 border border-[#DCE2DC] rounded-xl bg-white p-6 sm:p-7 flex flex-col gap-5">
            <div className="flex flex-col gap-3 pb-4 border-b border-[#DCE2DC]">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div className="text-sm font-semibold text-[#172321]">Evidence record</div>
                <div className="text-xs text-[#68736F] tabular-nums">
                  {counts.source} source · {counts.estimate} estimate · {counts.assumption} assumption · {counts.unknown} unknown
                </div>
              </div>

              <div
                role="group"
                aria-label="Filter evidence by label"
                className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#F2F3ED] self-start max-w-full overflow-x-auto"
              >
                {FILTER_OPTIONS.map((opt) => {
                  const active = evidenceFilter === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setEvidenceFilter(opt.id)}
                      className={`px-2.5 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors ${
                        active
                          ? 'bg-white text-[#172321] shadow-xs'
                          : 'text-[#43504C] hover:text-[#172321]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="divide-y divide-[#DCE2DC] flex-1">
              {visibleEvidence.length === 0 ? (
                <div className="py-10 text-center text-sm text-[#68736F]">
                  No records labeled <strong className="text-[#172321]">{evidenceFilter}</strong> in this stage.
                </div>
              ) : (
                visibleEvidence.map((item) => {
                  const meta = EVIDENCE_KIND_META[item.kind];
                  return (
                    <article key={item.id} className="py-4 first:pt-0 last:pb-0 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
                        <span className={`font-mono font-semibold ${meta.badgeClass}`}>
                          {meta.label}
                        </span>
                        <span aria-hidden="true" className="text-[#C6CFC7]">·</span>
                        <span className="text-[#68736F]">{item.attribution}</span>
                        {item.statusNote && (
                          <>
                            <span aria-hidden="true" className="text-[#C6CFC7]">·</span>
                            <span className="font-semibold text-red-700 dark:text-red-400">
                              {item.statusNote}
                            </span>
                          </>
                        )}
                      </div>
                      <h4 className="text-sm font-semibold text-[#172321] leading-snug">
                        {item.statement}
                      </h4>
                      <p className="text-xs sm:text-[13px] text-[#43504C] leading-relaxed">
                        {item.detail}
                      </p>
                    </article>
                  );
                })
              )}
            </div>
          </div>
        </motion.div>
      </AnimatePresence>

      <p className="text-xs text-[#68736F] leading-relaxed">
        {SAMPLE_CASE_STUDY.disclaimer}
      </p>
    </section>
  );
}
