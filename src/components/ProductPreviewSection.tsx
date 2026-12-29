import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight, Download } from 'lucide-react';
import type { VentureIdea } from '../data/ventures';
import type { FeatureKey, SubscriptionTier } from '../utils/entitlements';
import {
  EVIDENCE_KIND_META,
  SAMPLE_CASE_STUDY,
  buildSampleResearchReportHtml,
  getSampleResearchReport,
} from '../utils/decisionWalkthrough';
import { IdeaMatchmaker } from './IdeaMatchmaker';
import { StartupPlaybook } from './StartupPlaybook';
import { EASE_FLUID } from './MotionPrimitives';
import { EDITORIAL_MEDIA } from '../utils/editorialMedia';

type PreviewTab = 'report' | 'screens' | 'matchmaker' | 'playbook';

const PREVIEW_TABS: Array<{ id: PreviewTab; label: string }> = [
  { id: 'report', label: 'Example report' },
  { id: 'screens', label: 'Product screens' },
  { id: 'matchmaker', label: 'Fit engine' },
  { id: 'playbook', label: 'Execution guide' },
];

interface Props {
  tier: SubscriptionTier;
  onNavigate: (view: 'overview' | 'arena' | 'pulse' | 'ventures' | 'orbital' | 'ai' | 'workspace') => void;
  onOpenVenture?: (venture: VentureIdea) => void;
  onTriggerPaywall?: (feature: FeatureKey, ventureNumber?: number) => void;
  onShareReferral?: (ventureNumber?: number) => Promise<void>;
  referralCopied?: boolean;
}

export function ProductPreviewSection({
  tier,
  onNavigate,
  onOpenVenture,
  onTriggerPaywall,
  onShareReferral,
  referralCopied = false,
}: Props) {
  const [tab, setTab] = useState<PreviewTab>('report');
  const report = getSampleResearchReport();

  const handleDownloadReport = () => {
    const html = buildSampleResearchReportHtml(report);
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'meridian-sample-decision-report.html';
    a.click();
    URL.revokeObjectURL(url);
  };

  const screenCards = [
    {
      title: 'Startup Library & Unit Economics',
      caption: '67 structured startup tracks with editable capital sliders, conviction notes, and side-by-side comparison.',
      meta: 'Directory · Free tracks #01–#06',
      image: '/src/assets/images/yc_founders_office_1798292532308.jpg',
      alt: 'Founders reviewing startup plans around a sunlit wooden office table',
      cta: 'Open Directory',
      onClick: () => onNavigate('ventures'),
    },
    {
      title: 'Founder Pulse & Live News',
      caption: 'Scroll startup theses, curated case studies, and live Hacker News launch and post-mortem discussions.',
      meta: 'Pulse · Live HN feed',
      image: '/src/assets/images/founder_reels_studio_bg_1798392724145.jpg',
      alt: 'Sunlit founder studio loft overlooking the city skyline',
      cta: 'Open Founder Pulse',
      onClick: () => onNavigate('pulse'),
    },
    {
      title: 'Workspace CRM & Google Forms',
      caption: 'Create intake forms directly in Google Drive, track pipeline deals in Kanban or table view, and export backups.',
      meta: 'Workspace · Google sign-in',
      image: '/src/assets/images/yc_demo_day_hall_1798292533079.jpg',
      alt: 'Clean timber auditorium set up for startup presentations',
      cta: 'Open Workspace',
      onClick: () => onNavigate('workspace'),
    },
  ];

  return (
    <section
      id="product-preview"
      aria-labelledby="product-preview-heading"
      className="scroll-mt-24 max-w-[1200px] mx-auto px-6 space-y-6"
    >
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-medium text-[#24786A]">Product preview</p>
          <h2
            id="product-preview-heading"
            className="text-2xl sm:text-4xl font-semibold tracking-tight text-[#172321] [text-wrap:balance]"
          >
            Real screens and an example research report
          </h2>
          <p className="text-sm sm:text-[15px] text-[#43504C] leading-relaxed">
            Inspect a sample decision brief, explore the active screens, or try the live Fit Engine and 18-milestone Operating Guide directly below.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Product preview views"
          className="inline-flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[#F2F3ED] border border-[#DCE2DC] self-start lg:self-auto"
        >
          {PREVIEW_TABS.map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(item.id)}
                className={`px-3.5 py-2 rounded-md text-xs font-medium whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-white text-[#172321] shadow-xs'
                    : 'text-[#43504C] hover:text-[#172321]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={tab}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.22, ease: EASE_FLUID }}
        >
          {tab === 'report' && (
            <div className="border border-[#DCE2DC] rounded-2xl bg-white overflow-hidden">
              <div className="grid grid-cols-1 lg:grid-cols-12 border-b border-[#DCE2DC] bg-[#F2F3ED] dark:bg-[#111A17]">
                <div className="lg:col-span-8 p-6 sm:p-8 flex flex-col justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="text-xs font-mono text-[#8A562B]">
                      Sample Research Report · {report.generatedDate} · Illustrative example
                    </div>
                    <h3 className="text-2xl sm:text-3xl text-[#172321]">
                      {report.title}
                    </h3>
                    <p className="text-sm text-[#43504C]">{report.scope}</p>
                  </div>
                  <button
                    type="button"
                    onClick={handleDownloadReport}
                    className="h-10 px-4 rounded-xl bg-[#24786A] hover:bg-[#1C6055] text-white text-xs font-semibold inline-flex items-center gap-2 whitespace-nowrap self-start transition-colors shrink-0"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Export HTML Report
                  </button>
                </div>
                <div className="lg:col-span-4 relative min-h-[180px] border-t lg:border-t-0 lg:border-l border-[#DCE2DC] bg-[#EAECE5]">
                  <img
                    src={EDITORIAL_MEDIA.reportsPreview.src}
                    alt={EDITORIAL_MEDIA.reportsPreview.alt}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>

              <div className="p-6 sm:p-8 grid grid-cols-1 md:grid-cols-3 gap-6 border-b border-[#DCE2DC]">
                <div className="space-y-1">
                  <div className="text-xs font-medium text-[#68736F]">Documented verdict</div>
                  <div className="text-base font-semibold text-[#24786A]">{report.verdict}</div>
                </div>
                <div className="space-y-1">
                  <div className="text-xs font-medium text-[#68736F]">Rejected assumption</div>
                  <p className="text-xs sm:text-[13px] text-[#364440] leading-relaxed">
                    {report.rejectedAssumption}
                  </p>
                </div>
                <div className="space-y-1">
                  <div className="text-xs font-medium text-[#68736F]">Next review gate</div>
                  <p className="text-xs sm:text-[13px] text-[#364440] leading-relaxed">
                    {report.nextGate}
                  </p>
                </div>
              </div>

              <div className="p-6 sm:p-8 overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[640px] text-xs sm:text-[13px]">
                  <thead>
                    <tr className="border-b border-[#DCE2DC] text-[#68736F]">
                      <th className="pb-3 pr-4 font-medium">Stage</th>
                      <th className="pb-3 pr-4 font-medium">Primary finding</th>
                      <th className="pb-3 pr-4 font-medium">Evidence label</th>
                      <th className="pb-3 font-medium">Outcome</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#DCE2DC]">
                    {report.stages.map((st) => {
                      const lead = st.evidence[0];
                      const meta = EVIDENCE_KIND_META[lead.kind];
                      return (
                        <tr key={st.id}>
                          <td className="py-3.5 pr-4 font-mono tabular-nums text-[#172321] whitespace-nowrap align-top">
                            {st.stepNumber} · {st.label}
                          </td>
                          <td className="py-3.5 pr-4 text-[#364440] leading-relaxed align-top max-w-md">
                            {lead.statement}
                          </td>
                          <td className={`py-3.5 pr-4 font-mono font-semibold whitespace-nowrap align-top ${meta.badgeClass}`}>
                            {meta.label}
                          </td>
                          <td className="py-3.5 text-[#43504C] whitespace-nowrap align-top">
                            {st.beforeAfter.value}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                <p className="text-xs text-[#68736F] mt-4">{SAMPLE_CASE_STUDY.disclaimer}</p>
              </div>
            </div>
          )}

          {tab === 'screens' && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-stretch">
              {screenCards.map((card) => (
                <article
                  key={card.title}
                  className="border border-[#DCE2DC] rounded-xl bg-white overflow-hidden flex flex-col justify-between"
                >
                  <div>
                    <div className="relative aspect-[16/10] bg-[#16191F] overflow-hidden">
                      <img
                        src={card.image}
                        alt={card.alt}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="p-5 space-y-2">
                      <div className="text-xs text-[#68736F]">{card.meta}</div>
                      <h3 className="text-base font-semibold text-[#172321] leading-snug">
                        {card.title}
                      </h3>
                      <p className="text-xs sm:text-[13px] text-[#43504C] leading-relaxed">
                        {card.caption}
                      </p>
                    </div>
                  </div>
                  <div className="px-5 pb-5">
                    <button
                      type="button"
                      onClick={card.onClick}
                      className="h-9 px-3.5 rounded-lg border border-[#C6CFC7] bg-white hover:bg-[#EAECE5] text-xs font-semibold text-[#172321] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                    >
                      {card.cta}
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}

          {tab === 'matchmaker' && (
            <div className="-mx-6">
              <IdeaMatchmaker
                tier={tier}
                onOpenVenture={(v) => {
                  if (onOpenVenture) onOpenVenture(v);
                  else onNavigate('ventures');
                }}
                onTriggerPaywall={(feature, num) => onTriggerPaywall?.(feature, num)}
                onShareReferral={async (num) => {
                  if (onShareReferral) await onShareReferral(num);
                }}
                referralCopied={referralCopied}
              />
            </div>
          )}

          {tab === 'playbook' && (
            <div className="-mx-6">
              <StartupPlaybook
                onAction={(target) => {
                  if (target === 'matchmaker') {
                    setTab('matchmaker');
                  } else if (target === 'advisor') {
                    onNavigate('ai');
                  } else if (target === 'directory') {
                    onNavigate('ventures');
                  } else if (target === 'workspace') {
                    onNavigate('workspace');
                  } else {
                    onNavigate('arena');
                  }
                }}
              />
            </div>
          )}
        </motion.div>
      </AnimatePresence>
    </section>
  );
}
