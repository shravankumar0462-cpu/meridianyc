import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Download,
  FileSpreadsheet,
  Check,
  Minus,
  ChevronDown,
  Copy,
} from 'lucide-react';
import { ALL_VENTURES, DIVISIONS, VENTURE_BY_NUMBER, type DivisionId } from '../data/ventures';
import { calculatePortfolioSummary, buildStandalonePreviewHtml } from '../utils/economics';
import {
  SAAS_PLANS,
  computePlanPriceDisplay,
  computeStageBreakdown,
  computeRoiEstimate,
  validateDemoRequest,
  buildPortfolioCsv,
  type BillingCycle,
  type DemoRequestInput,
  type PlanTierId,
} from '../utils/saas';
import type { StoredVentureState } from '../lib/firebase';
import type { VentureIdea } from '../data/ventures';
import type { FeatureKey, SubscriptionTier } from '../utils/entitlements';
import { getTierDisplayLabel } from '../utils/entitlements';
import { MediaShowcase } from './MediaShowcase';
import { IdeaMatchmaker } from './IdeaMatchmaker';
import { KipBanner } from './KipBanner';
import { OverviewArenaTeaser } from './OverviewArenaTeaser';
import { ConversionHub } from './ConversionHub';
import { StartupPlaybook } from './StartupPlaybook';
import { FounderStoriesSection } from './FounderStoriesSection';
import { YcNewsAndAutomations } from './YcNewsAndAutomations';
import { AnimatedMetric, RevealSection } from './MotionPrimitives';
import { ARENA_CATALOG_LOTS } from '../data/arena';
import type { ArenaCompetitor, ArenaTrackLot } from '../utils/arena';

const FAQ_ITEMS = [
  {
    q: 'Are real credit cards charged when choosing a plan?',
    a: 'No. This preview environment does not connect an external payment processor. Selecting a plan saves your workspace configuration, lets you test promo codes like YC20 or LAUNCH10, and exports an approval-ready HTML quote.',
  },
  {
    q: 'How does the Google Forms integration work?',
    a: 'After signing in with Google, Meridian creates real forms directly in your Google Drive, drafts intake questions with the advisor, and checks live response counts using your session token.',
  },
  {
    q: 'Can I export all of my data and edits anytime?',
    a: 'Yes. Every portfolio track, customized allocation, CRM deal, and complete workspace record exports cleanly as formula-safe CSV, standalone HTML preview, or structured JSON backup.',
  },
  {
    q: 'How is my workspace data kept private?',
    a: 'All signed-in workspace records (CRM deals, decisions, saved forms, workflow rules, activity logs, and org settings) are isolated per authenticated account under strict database ownership rules.',
  },
  {
    q: 'Can we switch plans or adjust seat counts later?',
    a: 'Yes. Open Billing & Growth inside Workspace at any time to adjust seat counts, switch between monthly and annual billing, review real usage limits, and download a fresh quote.',
  },
  {
    q: 'What powers the Strategy Advisor and Semantic Match?',
    a: 'Meridian uses server-side free-tier reasoning, web-grounded search, and embedding models so your API credentials are never exposed in the browser.',
  },
] as const;

const COMPARISON_ROWS = [
  {
    capability: 'Tracking expanding YC startup theses',
    manual: 'Scattered PDFs, bookmarks & static spreadsheets',
    meridian: 'Weekly-updated library with semantic matching, compare & Arena bidding',
  },
  {
    capability: 'Unit economics & capital modelling',
    manual: 'Broken formulas across duplicated tabs',
    meridian: 'Live per-track sliders synced to your workspace',
  },
  {
    capability: 'Partner intake & customer discovery',
    manual: 'Copy-pasting links into disconnected tools',
    meridian: 'Direct Google Forms creation & response lookup inside Workspace',
  },
  {
    capability: 'Deal pipeline & onboarding briefs',
    manual: 'Manual status notes and ad-hoc docs',
    meridian: 'Kanban/list CRM, weighted funnel metrics & drafted deal briefs',
  },
  {
    capability: 'Team decisions & auditability',
    manual: 'Lost inside chat threads',
    meridian: 'Structured decision log, activity trail & JSON backup export',
  },
] as const;

interface Props {
  userStates: Record<number, StoredVentureState>;
  isAuthenticated?: boolean;
  tier?: SubscriptionTier;
  arenaLots?: ArenaTrackLot[];
  arenaProfiles?: ArenaCompetitor[];
  onNavigate: (view: 'overview' | 'arena' | 'ventures' | 'orbital' | 'ai' | 'workspace') => void;
  onOpenArenaTab?: (tab: 'auctions' | 'drops' | 'leaderboard' | 'community') => void;
  onJumpToDivision: (div: DivisionId) => void;
  onOpenVenture?: (venture: VentureIdea) => void;
  onOpenCheckout?: (plan: PlanTierId, cycle: BillingCycle, seats: number) => void;
  onTriggerPaywall?: (feature: FeatureKey, ventureNumber?: number) => void;
  onShareReferral?: (ventureNumber?: number) => Promise<void>;
  referralCopied?: boolean;
  onSubmitDemoRequest?: (req: DemoRequestInput) => void;
  onOpenCommandPalette?: () => void;
  onExportCsv?: () => void;
}

export function OverviewDeck({
  userStates,
  isAuthenticated = false,
  tier = 'free',
  arenaLots,
  arenaProfiles = [],
  onNavigate,
  onOpenArenaTab,
  onJumpToDivision,
  onOpenVenture,
  onOpenCheckout,
  onTriggerPaywall,
  onShareReferral,
  referralCopied = false,
  onSubmitDemoRequest,
  onOpenCommandPalette,
  onExportCsv,
}: Props) {
  const activeArenaLots = arenaLots && arenaLots.length > 0 ? arenaLots : ARENA_CATALOG_LOTS;
  const [billingCycle, setBillingCycle] = useState<BillingCycle>('annual');
  const [roiTeamSize, setRoiTeamSize] = useState(8);
  const [roiHours, setRoiHours] = useState(6);
  const [roiRate, setRoiRate] = useState(110);
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);

  // Lead-capture / Demo request form state
  const [demoName, setDemoName] = useState('');
  const [demoEmail, setDemoEmail] = useState('');
  const [demoCompany, setDemoCompany] = useState('');
  const [demoTeamSize, setDemoTeamSize] = useState('5–25');
  const [demoUseCase, setDemoUseCase] = useState('Venture studio portfolio & CRM');
  const [demoError, setDemoError] = useState<string | null>(null);
  const [demoSubmitted, setDemoSubmitted] = useState<DemoRequestInput | null>(null);
  const [copiedSummary, setCopiedSummary] = useState(false);

  const roi = computeRoiEstimate({
    teamSize: roiTeamSize,
    researchHoursPerWeek: roiHours,
    hourlyRateUsd: roiRate,
  });

  const handleDemoSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const check = validateDemoRequest({
      fullName: demoName,
      workEmail: demoEmail,
      company: demoCompany,
    });
    if (!check.ok) {
      setDemoError(check.error);
      return;
    }
    setDemoError(null);
    const record: DemoRequestInput = {
      id: `lead_${Date.now()}`,
      fullName: demoName.trim(),
      workEmail: demoEmail.trim(),
      company: demoCompany.trim(),
      teamSize: demoTeamSize,
      useCase: demoUseCase,
      createdAtIso: new Date().toISOString(),
    };
    onSubmitDemoRequest?.(record);
    setDemoSubmitted(record);
    setDemoName('');
    setDemoEmail('');
    setDemoCompany('');
  };

  const handleCopyDemoSummary = async () => {
    if (!demoSubmitted) return;
    const text = `Meridian Onboarding Request\nName: ${demoSubmitted.fullName}\nEmail: ${demoSubmitted.workEmail}\nCompany: ${demoSubmitted.company}\nTeam Size: ${demoSubmitted.teamSize}\nFocus: ${demoSubmitted.useCase}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedSummary(true);
      window.setTimeout(() => setCopiedSummary(false), 2000);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  const enriched = ALL_VENTURES.map((v) => {
    const ov = userStates[v.number];
    return {
      ...v,
      status: ov?.status ?? v.status,
      allocatedMillions: ov?.allocatedMillions ?? v.allocatedMillions,
      convictionScore: ov?.convictionScore ?? v.convictionScore,
    };
  });

  const summary = calculatePortfolioSummary(enriched);
  const stageBreakdown = computeStageBreakdown(enriched);

  const divisionStats = DIVISIONS.map((div) => {
    const items = enriched.filter((v) => v.divisionId === div.id);
    const totalAlloc = items.reduce((s, i) => s + i.allocatedMillions, 0);
    const totalTam = items.reduce((s, i) => s + i.tamBillions, 0);
    return {
      ...div,
      count: items.length,
      totalAlloc,
      totalTam,
      sharePct:
        summary.totalAllocatedMillions > 0
          ? (totalAlloc / summary.totalAllocatedMillions) * 100
          : 0,
    };
  });

  const handleExportHtml = () => {
    if (tier === 'free' && onTriggerPaywall) {
      onTriggerPaywall('exports');
      return;
    }
    const html = buildStandalonePreviewHtml(enriched);
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'meridian-startup-library-preview.html';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportCsvClick = () => {
    if (tier === 'free' && onTriggerPaywall) {
      onTriggerPaywall('exports');
      return;
    }
    if (onExportCsv) {
      onExportCsv();
      return;
    }
    const csv = buildPortfolioCsv(enriched);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'meridian-startup-library.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-20 pb-24 bg-white">
      {/* Full-bleed Authentic YC Campus Hero */}
      <section className="relative overflow-hidden bg-[#16191F] border-b border-[#E5E7EB]">
        <div className="absolute inset-0">
          <img
            src="/src/assets/images/hero_yc_campus_1798292532558.jpg"
            alt="San Francisco startup campus courtyard with founders talking outside brick warehouse buildings at golden hour"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-[center_42%]"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0F1115]/88 via-[#0F1115]/68 to-[#0F1115]/28" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0F1115]/78 via-transparent to-[#0F1115]/24" />
        </div>

        <div className="relative max-w-[1360px] mx-auto px-6 py-24 sm:py-32 lg:py-36">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            className="max-w-2xl space-y-6"
          >
            <p className="text-xs font-medium tracking-wide text-[#FFA072]">
              Y Combinator Request-for-Startups · {getTierDisplayLabel(tier)}
            </p>
            <h1 className="text-4xl sm:text-5xl lg:text-[54px] font-bold tracking-tight leading-[1.06] text-white">
              Pick a winning startup idea. Validate it fast. Launch with real customers.
            </h1>
            <p className="text-base sm:text-lg text-[#E5E7EB] leading-relaxed max-w-xl">
              Explore an expanding library of official YC-inspired tracks updated every week. Bid and streak live in the Arena, talk with founders, follow the launch playbook, and automate your pipeline.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  document.getElementById('matchmaker')?.scrollIntoView({ behavior: 'smooth' });
                }}
                className="h-11 px-6 rounded-lg bg-[#F26522] hover:bg-[#DC5416] text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap"
              >
                Find My Startup Match
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  if (onOpenCheckout) {
                    onOpenCheckout('starter', billingCycle, 3);
                  } else {
                    document.getElementById('plans')?.scrollIntoView({ behavior: 'smooth' });
                  }
                }}
                className="h-11 px-5 rounded-lg bg-[#F9FAFB] hover:bg-white text-[#111318] border border-white/80 text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap"
              >
                {tier === 'free' ? 'Unlock Full Library · $39/mo' : 'Manage Plan'}
              </button>
              {onOpenCommandPalette && (
                <button
                  type="button"
                  onClick={onOpenCommandPalette}
                  className="h-11 px-4 rounded-lg border border-white/30 bg-[#0F1115]/45 hover:bg-[#0F1115]/70 text-white text-xs font-mono inline-flex items-center gap-2 transition-colors whitespace-nowrap"
                >
                  Quick Jump
                </button>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-1 text-xs text-[#D1D5DB]">
              <span>No credit card required</span>
              <span aria-hidden="true" className="text-white/30">·</span>
              <button
                type="button"
                onClick={handleExportCsvClick}
                className="inline-flex items-center gap-1.5 hover:text-white transition-colors whitespace-nowrap"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                Download CSV
              </button>
              <button
                type="button"
                onClick={handleExportHtml}
                className="inline-flex items-center gap-1.5 hover:text-white transition-colors whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                Download HTML Preview
              </button>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Full-width 4-Column Quantitative Strip */}
      <section className="max-w-[1360px] mx-auto px-6 -mt-12 relative z-10">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-px bg-[#E5E7EB] border border-[#E5E7EB] rounded-xl overflow-hidden shadow-[0_1px_3px_rgba(17,19,24,0.05)]">
          <div className="bg-white p-5 sm:p-7 hover:bg-[#FAFAFB] transition-colors">
            <div className="text-xs font-medium text-[#6B7280]">Active Startup Tracks</div>
            <div className="text-2xl sm:text-3xl font-semibold font-mono tabular-nums text-[#111318] mt-1.5">
              <AnimatedMetric value={summary.count} suffix="+" />
            </div>
            <div className="text-xs text-[#6B7280] mt-1">New tracks added weekly</div>
          </div>
          <div className="bg-white p-5 sm:p-7 hover:bg-[#FAFAFB] transition-colors">
            <div className="text-xs font-medium text-[#6B7280]">Combined Market Size</div>
            <div className="text-2xl sm:text-3xl font-semibold font-mono tabular-nums text-[#111318] mt-1.5">
              <AnimatedMetric value={summary.totalTamBillions / 1000} prefix="$" suffix="T" decimals={1} />
            </div>
            <div className="text-xs text-[#6B7280] mt-1">Estimated annual TAM</div>
          </div>
          <div className="bg-white p-5 sm:p-7 hover:bg-[#FAFAFB] transition-colors">
            <div className="text-xs font-medium text-[#6B7280]">Capital Modelled</div>
            <div className="text-2xl sm:text-3xl font-semibold font-mono tabular-nums text-[#111318] mt-1.5">
              <AnimatedMetric value={summary.totalAllocatedMillions} prefix="$" suffix="M" formatLocale />
            </div>
            <div className="text-xs text-[#6B7280] mt-1">Editable per track</div>
          </div>
          <div className="bg-white p-5 sm:p-7 hover:bg-[#FAFAFB] transition-colors">
            <div className="text-xs font-medium text-[#6B7280]">Projected 5-Year EV</div>
            <div className="text-2xl sm:text-3xl font-semibold font-mono tabular-nums text-[#F26522] mt-1.5">
              <AnimatedMetric value={summary.projectedEvBillions} prefix="$" suffix="B" formatLocale />
            </div>
            <div className="text-xs text-[#6B7280] mt-1">
              Avg conviction {summary.avgConviction}%
            </div>
          </div>
        </div>
      </section>

      {/* Trademark Mascot Kip Intro */}
      <RevealSection>
        <KipBanner
          onOpenArena={() => onNavigate('arena')}
          onJumpMatchmaker={() => {
            document.getElementById('matchmaker')?.scrollIntoView({ behavior: 'smooth' });
          }}
        />
      </RevealSection>

      {/* Interactive 60-Second Startup Matchmaker + Share Card Viral Loop */}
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

      {/* Live Arena Teaser (Auctions, Next Weekly Drop & Top 3 Studios) */}
      <RevealSection>
        <OverviewArenaTeaser
          tier={tier}
          lots={activeArenaLots}
          profiles={arenaProfiles}
          onOpenArena={() => onNavigate('arena')}
          onOpenArenaTab={onOpenArenaTab}
          onTriggerUpgrade={() => onTriggerPaywall?.('arena-steals')}
        />
      </RevealSection>

      {/* Authentic Documentary Focus Areas (Direct Division Jump) */}
      <section className="max-w-[1360px] mx-auto px-6 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#111318]">
              Where founders are building right now
            </h2>
            <p className="text-sm text-[#4B5563] mt-1.5">
              Select a category to open the matching Request-for-Startups tracks.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('ventures')}
            className="text-sm font-medium text-[#F26522] hover:text-[#DC5416] inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            View full directory
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
          {[
            {
              title: 'Software, Agents & Tiny Teams',
              meta: 'Tracks #02, #23, #29, #53, #54',
              desc: 'Multi-agent software, vertical models, and small teams running large-scale SaaS operations with tight feedback loops.',
              img: '/src/assets/images/yc_founders_office_1798292532308.jpg',
              alt: 'Three startup founders working together around a wooden table in a sunlit brick San Francisco loft office',
              division: 'ai-infra' as DivisionId,
            },
            {
              title: 'American Robotics & Rapid Hardware',
              meta: 'Tracks #03, #34, #49, #62',
              desc: 'Actuator test benches, domestic manufacturing cells, rapid CNC shops, and developer tools for real-world robots.',
              img: '/src/assets/images/yc_hardware_bench_1798292534664.jpg',
              alt: 'Robotics engineer calibrating a machined aluminum actuator and circuit board on a garage workbench',
              division: 'space-hardware' as DivisionId,
            },
            {
              title: 'Compute Infrastructure & Supply Chains',
              meta: 'Tracks #09, #24, #32, #33',
              desc: 'Data center power, cooling hardware, custom inference chips, and floating compute vessels built for reliability.',
              img: '/src/assets/images/yc_server_aisle_1798292535229.jpg',
              alt: 'Clean daylight corridor of matte charcoal server racks in a modern compute facility',
              division: 'space-hardware' as DivisionId,
            },
          ].map((card) => (
            <button
              key={card.title}
              type="button"
              onClick={() => onJumpToDivision(card.division)}
              className="group text-left rounded-xl border border-[#E5E7EB] bg-white overflow-hidden flex flex-col h-full hover:border-[#D1D5DB] hover:-translate-y-0.5 hover:shadow-[0_10px_28px_rgba(17,19,24,0.07)] transition-all duration-200"
            >
              <div className="aspect-[4/3] w-full overflow-hidden bg-[#F3F4F6]">
                <img
                  src={card.img}
                  alt={card.alt}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                />
              </div>
              <div className="p-6 flex flex-col flex-1 justify-between gap-4">
                <div>
                  <div className="text-xs text-[#6B7280] font-mono">{card.meta}</div>
                  <h3 className="text-lg font-semibold text-[#111318] mt-1.5 leading-snug">
                    {card.title}
                  </h3>
                  <p className="text-sm text-[#4B5563] mt-2 leading-relaxed">{card.desc}</p>
                </div>
                <div className="text-xs font-semibold text-[#F26522] inline-flex items-center gap-1">
                  Open tracks
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                </div>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Interactive Animated Platform Reel */}
      <MediaShowcase onNavigate={onNavigate} onJumpToDivision={onJumpToDivision} />

      {/* Portfolio Allocation & Stage Breakdown */}
      <section className="bg-[#F6F7F9] border-y border-[#E5E7EB] py-16">
        <div className="max-w-[1360px] mx-auto px-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            <div className="lg:col-span-8 bg-white border border-[#E5E7EB] rounded-xl p-6 sm:p-8 flex flex-col justify-between gap-6">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                <div>
                  <h2 className="text-xl sm:text-2xl font-semibold text-[#111318]">
                    Capital by operating group
                  </h2>
                  <p className="text-xs text-[#6B7280] mt-1">
                    Click any group to filter the directory and edit allocations.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('ai')}
                  className="text-xs font-semibold text-[#F26522] hover:text-[#DC5416] whitespace-nowrap"
                >
                  Open Advisor
                </button>
              </div>

              <div className="space-y-4">
                {divisionStats.map((div) => (
                  <button
                    key={div.id}
                    type="button"
                    onClick={() => onJumpToDivision(div.id)}
                    className="w-full text-left group space-y-1.5"
                  >
                    <div className="flex items-center justify-between text-xs gap-4">
                      <div className="text-[#111318] font-medium group-hover:text-[#F26522] transition-colors truncate">
                        {div.name}
                        <span className="text-[#6B7280] ml-2 font-normal">
                          {div.count} ideas
                        </span>
                      </div>
                      <div className="font-mono tabular-nums text-[#374151] shrink-0">
                        ${div.totalAlloc.toLocaleString('en-US')}M · {div.sharePct.toFixed(1)}%
                      </div>
                    </div>
                    <div className="h-2 rounded-full bg-[#ECEEF2] overflow-hidden">
                      <div
                        style={{ width: `${Math.max(1, div.sharePct)}%` }}
                        className="h-full bg-[#F26522] rounded-full transition-all duration-300"
                      />
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div className="lg:col-span-4 bg-white border border-[#E5E7EB] rounded-xl p-6 sm:p-8 flex flex-col justify-between gap-6">
              <div>
                <h2 className="text-xl font-semibold text-[#111318]">Stage mix</h2>
                <p className="text-xs text-[#6B7280] mt-1">
                  Current status across active tracks in our weekly library.
                </p>
              </div>

              <div className="space-y-4 flex-1 flex flex-col justify-center">
                {stageBreakdown.map((bucket) => (
                  <div key={bucket.stage} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[#111318] font-medium">{bucket.label}</span>
                      <span className="font-mono tabular-nums text-[#4B5563]">
                        {bucket.count} · {bucket.sharePct.toFixed(1)}%
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-[#ECEEF2] overflow-hidden">
                      <div
                        style={{ width: `${Math.max(1, bucket.sharePct)}%` }}
                        className={`h-full rounded-full ${
                          bucket.stage === 'active'
                            ? 'bg-[#F26522]'
                            : bucket.stage === 'scaling'
                            ? 'bg-[#111318]'
                            : bucket.stage === 'building'
                            ? 'bg-[#6B7280]'
                            : 'bg-[#9CA3AF]'
                        }`}
                      />
                    </div>
                    <div className="text-[11px] font-mono tabular-nums text-[#6B7280]">
                      ${bucket.allocatedMillions.toLocaleString('en-US')}M allocated
                    </div>
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={() => onNavigate('ventures')}
                className="w-full h-10 rounded-lg border border-[#D1D5DB] hover:border-[#9CA3AF] text-xs font-semibold text-[#111318] inline-flex items-center justify-center gap-2 transition-colors"
              >
                Edit stages & allocations
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Authentic YC Demo Day Split Band (Workflows) */}
      <section className="max-w-[1360px] mx-auto px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-6 overflow-hidden rounded-xl border border-[#E5E7EB] bg-[#F3F4F6] min-h-[280px]">
            <img
              src="/src/assets/images/yc_demo_day_hall_1798292533079.jpg"
              alt="Startup founder presenting on stage in front of investors at a modern Silicon Valley demo day auditorium"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover object-center"
            />
          </div>

          <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
            <div>
              <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#111318]">
                Built for operators, not pitch decks
              </h2>
              <p className="text-sm text-[#4B5563] mt-2 leading-relaxed max-w-lg">
                Every workflow maps directly from question to editable data to shareable output.
              </p>
            </div>

            <div className="divide-y divide-[#E5E7EB] border-y border-[#E5E7EB]">
              {[
                {
                  index: '01',
                  title: 'Compare any two startup ideas',
                  desc: 'Open the directory, pick two tracks, and inspect TAM, margin, capital allocation, and shared connections side by side.',
                  action: 'Open Directory',
                  target: 'ventures' as const,
                },
                {
                  index: '02',
                  title: 'Draft briefs & check live sources',
                  desc: 'Switch between fast answers, deep reasoning, and web-cited research, or export crisp concept blueprints.',
                  action: 'Open Advisor',
                  target: 'ai' as const,
                },
                {
                  index: '03',
                  title: 'Connect Google Forms, CRM & audit log',
                  desc: 'Create real Google Forms, move deals across a Kanban board, run saved workflow rules, and back up your workspace as JSON.',
                  action: 'Open Workspace',
                  target: 'workspace' as const,
                },
              ].map((row) => (
                <div key={row.index} className="py-5 flex items-start justify-between gap-4">
                  <div className="flex items-start gap-4">
                    <span className="font-mono text-xs text-[#6B7280] mt-0.5 tabular-nums">
                      {row.index}
                    </span>
                    <div>
                      <h3 className="text-sm font-semibold text-[#111318]">{row.title}</h3>
                      <p className="text-xs text-[#4B5563] mt-1 leading-relaxed max-w-md">
                        {row.desc}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate(row.target)}
                    className="text-xs font-semibold text-[#F26522] hover:text-[#DC5416] whitespace-nowrap shrink-0 mt-0.5"
                  >
                    {row.action}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Before vs. After Operator Stack Comparison */}
      <section className="max-w-[1360px] mx-auto px-6 space-y-8">
        <div>
          <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#111318]">
            Replace a patchwork of tools
          </h2>
          <p className="text-sm text-[#4B5563] mt-1.5 max-w-2xl">
            How startup studios, venture operators, and small teams move from fragmented tabs to one structured system.
          </p>
        </div>

        <div className="overflow-x-auto rounded-xl border border-[#E5E7EB] bg-white">
          <table className="w-full text-left border-collapse min-w-[640px]">
            <thead>
              <tr className="border-b border-[#E5E7EB] bg-[#F9FAFB] text-xs font-medium text-[#6B7280]">
                <th className="py-4 px-6 w-[28%]">Workflow</th>
                <th className="py-4 px-6 w-[34%]">Manual spreadsheet stack</th>
                <th className="py-4 px-6 w-[38%] text-[#111318]">Meridian Workspace</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB] text-xs">
              {COMPARISON_ROWS.map((row) => (
                <tr key={row.capability}>
                  <td className="py-4 px-6 font-medium text-[#111318]">{row.capability}</td>
                  <td className="py-4 px-6 text-[#6B7280]">
                    <span className="inline-flex items-start gap-2">
                      <Minus className="w-3.5 h-3.5 text-[#9CA3AF] shrink-0 mt-0.5" />
                      <span>{row.manual}</span>
                    </span>
                  </td>
                  <td className="py-4 px-6 text-[#111318] font-medium">
                    <span className="inline-flex items-start gap-2">
                      <Check className="w-3.5 h-3.5 text-[#F26522] shrink-0 mt-0.5" />
                      <span>{row.meridian}</span>
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Interactive 6-Stage Startup Launch Playbook */}
      <RevealSection>
        <StartupPlaybook
          onAction={(target) => {
            if (target === 'matchmaker') {
              document.getElementById('matchmaker')?.scrollIntoView({ behavior: 'smooth' });
            } else if (target === 'readiness') {
              document.getElementById('readiness')?.scrollIntoView({ behavior: 'smooth' });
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
      </RevealSection>

      {/* Real Founder Stories: Verified Successes & Failure Post-Mortems */}
      <RevealSection>
        <FounderStoriesSection
          onOpenTrack={(trackNumber) => {
            const match = VENTURE_BY_NUMBER.get(trackNumber);
            if (match && onOpenVenture) onOpenVenture(match);
            else onNavigate('ventures');
          }}
          onDiscussInCommunity={() => {
            if (onOpenArenaTab) onOpenArenaTab('community');
            else onNavigate('arena');
          }}
        />
      </RevealSection>

      {/* Live Official YC News Feed & Studio Workflow Automations */}
      <RevealSection>
        <YcNewsAndAutomations
          onOpenWorkspace={() => onNavigate('workspace')}
          onOpenArena={() => (onOpenArenaTab ? onOpenArenaTab('drops') : onNavigate('arena'))}
          onOpenCheckout={() => {
            if (onOpenCheckout) onOpenCheckout('growth', billingCycle, roiTeamSize);
            else onNavigate('workspace');
          }}
        />
      </RevealSection>

      {/* Interactive Readiness Diagnostic & Build-Your-Stack Value Explorer */}
      <RevealSection>
        <ConversionHub
          billingCycle={billingCycle}
          onOpenCheckout={(plan, cycle, seats) => {
            if (onOpenCheckout) onOpenCheckout(plan, cycle, seats);
            else onNavigate('workspace');
          }}
          onOpenArena={() => onNavigate('arena')}
        />
      </RevealSection>

      {/* Interactive Team ROI & Plan Calculator */}
      <section id="roi" className="scroll-mt-20 bg-[#F6F7F9] border-y border-[#E5E7EB] py-16">
        <div className="max-w-[1360px] mx-auto px-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            <div className="lg:col-span-6 space-y-6">
              <div>
                <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#111318]">
                  Estimate team time saved
                </h2>
                <p className="text-sm text-[#4B5563] mt-1.5 max-w-lg">
                  Conservative 35% recovery across thesis research, unit-economics prep, partner intake, and CRM updates.
                </p>
              </div>

              <div className="space-y-5 bg-white border border-[#E5E7EB] rounded-xl p-6">
                <label className="block space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[#111318]">Team members</span>
                    <span className="font-mono tabular-nums font-semibold text-[#F26522]">
                      {roiTeamSize} {roiTeamSize === 1 ? 'seat' : 'seats'}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={60}
                    value={roiTeamSize}
                    onChange={(e) => setRoiTeamSize(Number(e.target.value))}
                    aria-label="Team members"
                    className="w-full accent-[#F26522]"
                  />
                </label>

                <label className="block space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[#111318]">
                      Hours per week in research, memos & CRM
                    </span>
                    <span className="font-mono tabular-nums font-semibold text-[#111318]">
                      {roiHours} hrs/wk
                    </span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={25}
                    value={roiHours}
                    onChange={(e) => setRoiHours(Number(e.target.value))}
                    aria-label="Hours per week spent on research, memos, and CRM"
                    className="w-full accent-[#F26522]"
                  />
                </label>

                <label className="block space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[#111318]">Blended hourly cost</span>
                    <span className="font-mono tabular-nums font-semibold text-[#111318]">
                      ${roiRate}/hr
                    </span>
                  </div>
                  <input
                    type="range"
                    min={40}
                    max={250}
                    step={5}
                    value={roiRate}
                    onChange={(e) => setRoiRate(Number(e.target.value))}
                    aria-label="Blended hourly cost in USD"
                    className="w-full accent-[#F26522]"
                  />
                </label>
              </div>
            </div>

            <div className="lg:col-span-6 bg-white border border-[#E5E7EB] rounded-xl p-6 sm:p-8 flex flex-col justify-between gap-6">
              <div className="space-y-5">
                <div className="flex items-center justify-between gap-3 border-b border-[#E5E7EB] pb-4">
                  <div>
                    <div className="text-xs font-medium text-[#6B7280]">Recommended tier</div>
                    <div className="text-xl font-semibold text-[#111318] capitalize mt-0.5">
                      Meridian {roi.recommendedPlan}
                    </div>
                  </div>
                  {roi.paybackDays !== null && (
                    <div className="text-right">
                      <div className="text-xs text-[#6B7280]">Estimated payback</div>
                      <div className="text-lg font-semibold font-mono tabular-nums text-emerald-700">
                        {roi.paybackDays} {roi.paybackDays === 1 ? 'day' : 'days'}
                      </div>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="rounded-xl bg-[#F9FAFB] border border-[#E5E7EB] p-4">
                    <div className="text-xs text-[#6B7280]">Estimated annual value</div>
                    <div className="text-2xl sm:text-3xl font-semibold font-mono tabular-nums text-[#F26522] mt-1">
                      ${roi.annualValueUsd.toLocaleString('en-US')}
                    </div>
                  </div>
                  <div className="rounded-xl bg-[#F9FAFB] border border-[#E5E7EB] p-4">
                    <div className="text-xs text-[#6B7280]">Hours recovered / yr</div>
                    <div className="text-2xl sm:text-3xl font-semibold font-mono tabular-nums text-[#111318] mt-1">
                      {roi.hoursSavedPerYear.toLocaleString('en-US')}
                    </div>
                  </div>
                </div>

                <p className="text-xs text-[#6B7280] leading-relaxed">
                  Based on {roiTeamSize} {roiTeamSize === 1 ? 'person' : 'people'} recovering{' '}
                  {roi.hoursSavedPerMonth.toLocaleString('en-US')} hours/month at ${roiRate}/hr.
                  Actual results depend on your team workflows.
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  if (onOpenCheckout) {
                    onOpenCheckout(roi.recommendedPlan, billingCycle, roiTeamSize);
                  } else {
                    onNavigate('workspace');
                  }
                }}
                className="w-full h-11 rounded-lg bg-[#F26522] hover:bg-[#DC5416] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
              >
                Configure {roi.recommendedPlan.charAt(0).toUpperCase() + roi.recommendedPlan.slice(1)} for {roiTeamSize}{' '}
                {roiTeamSize === 1 ? 'seat' : 'seats'}
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Plans & Concrete Operating Limits Comparison Table */}
      <section id="plans" className="scroll-mt-20 max-w-[1360px] mx-auto px-6 space-y-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-5">
          <div>
            <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#111318]">
              Plans & limits
            </h2>
            <p className="text-sm text-[#4B5563] mt-1.5">
              Straightforward capacity limits by tier. Use code{' '}
              <span className="font-mono font-semibold text-[#111318]">YC20</span> inside the configurator for 20% off your first quote.
            </p>
          </div>

          <div
            role="group"
            aria-label="Billing cycle"
            className="inline-flex items-center rounded-lg border border-[#E5E7EB] bg-[#F6F7F9] p-1 self-start md:self-auto"
          >
            <button
              type="button"
              onClick={() => setBillingCycle('monthly')}
              className={`px-4 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                billingCycle === 'monthly'
                  ? 'bg-white text-[#111318] shadow-xs'
                  : 'text-[#4B5563] hover:text-[#111318]'
              }`}
            >
              Monthly
            </button>
            <button
              type="button"
              onClick={() => setBillingCycle('annual')}
              className={`px-4 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                billingCycle === 'annual'
                  ? 'bg-white text-[#111318] shadow-xs'
                  : 'text-[#4B5563] hover:text-[#111318]'
              }`}
            >
              Annual · Save 20%
            </button>
          </div>
        </div>

        <div className="overflow-x-auto rounded-xl border border-[#E5E7EB] bg-white">
          <table className="w-full text-left border-collapse min-w-[680px]">
            <thead>
              <tr className="border-b border-[#E5E7EB] bg-[#F9FAFB]">
                <th className="py-5 px-6 text-xs font-medium text-[#6B7280] w-[28%]">
                  Plan comparison
                </th>
                {SAAS_PLANS.map((plan) => {
                  const pricing = computePlanPriceDisplay(plan, billingCycle);
                  const featured = plan.id === 'growth';
                  return (
                    <th key={plan.id} className="py-5 px-6 align-top w-[24%]">
                      <div className="flex items-center gap-2">
                        <span className="text-base font-semibold text-[#111318]">{plan.name}</span>
                        {featured && (
                          <span className="text-[11px] font-medium text-[#F26522]">Popular</span>
                        )}
                      </div>
                      <div className="text-xs font-normal text-[#6B7280] mt-0.5">
                        {plan.audience}
                      </div>
                      <div className="mt-3 text-2xl font-semibold font-mono tabular-nums text-[#111318]">
                        {pricing.amountLabel}
                      </div>
                      <div className="text-[11px] font-normal text-[#6B7280]">
                        {pricing.cadenceLabel}
                      </div>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB] text-xs">
              {[
                { label: 'Team seats', pick: (p: (typeof SAAS_PLANS)[number]) => p.seatsIncluded },
                { label: 'Workflow automations', pick: (p: (typeof SAAS_PLANS)[number]) => p.automationsLimit },
                { label: 'Linked Google Forms', pick: (p: (typeof SAAS_PLANS)[number]) => p.formsLimit },
                { label: 'Strategy memos & research', pick: (p: (typeof SAAS_PLANS)[number]) => p.aiQuota },
                { label: 'Sync & data exports', pick: (p: (typeof SAAS_PLANS)[number]) => p.storageAndSync },
              ].map((row) => (
                <tr key={row.label} className="hover:bg-[#F9FAFB]/70">
                  <td className="py-3.5 px-6 font-medium text-[#374151]">{row.label}</td>
                  {SAAS_PLANS.map((plan) => (
                    <td
                      key={plan.id}
                      className="py-3.5 px-6 text-[#111318] font-mono tabular-nums"
                    >
                      {row.pick(plan)}
                    </td>
                  ))}
                </tr>
              ))}
              <tr className="bg-[#F9FAFB]">
                <td className="py-4 px-6 text-[#6B7280]">Configure & quote</td>
                {SAAS_PLANS.map((plan) => {
                  const featured = plan.id === 'growth';
                  const defaultSeats = plan.id === 'starter' ? 3 : plan.id === 'growth' ? 10 : 50;
                  return (
                    <td key={plan.id} className="py-4 px-6">
                      <button
                        type="button"
                        onClick={() => {
                          if (onOpenCheckout) {
                            onOpenCheckout(plan.id, billingCycle, defaultSeats);
                          } else {
                            onNavigate('workspace');
                          }
                        }}
                        className={`w-full h-10 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                          featured
                            ? 'bg-[#F26522] hover:bg-[#DC5416] text-white'
                            : 'border border-[#D1D5DB] bg-white hover:bg-[#F3F4F6] text-[#111318]'
                        }`}
                      >
                        {plan.id === 'enterprise' ? 'Request Custom Quote' : `Choose ${plan.name}`}
                      </button>
                    </td>
                  );
                })}
              </tr>
            </tbody>
          </table>
        </div>

        <p className="text-xs text-[#6B7280]">
          Preview billing: plan selection saves your preference and produces an approval-ready HTML quote. No real payment processor is connected.
        </p>
      </section>

      {/* Book a Demo / Customer Onboarding Request Section */}
      <section id="demo" className="scroll-mt-20 max-w-[1360px] mx-auto px-6">
        <div className="rounded-2xl border border-[#E5E7EB] bg-[#F6F7F9] p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-5 space-y-4">
            <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#111318]">
              Request team onboarding
            </h2>
            <p className="text-sm text-[#4B5563] leading-relaxed">
              Capture your requirements to review inside your Meridian CRM pipeline. Every submission stays inside your browser or account — no third-party marketing trackers.
            </p>
            <div className="space-y-2.5 pt-2 text-xs text-[#374151]">
              <div className="flex items-start gap-2">
                <Check className="w-4 h-4 text-[#F26522] shrink-0 mt-0.5" />
                <span>Map your top tracks into a structured CRM pipeline</span>
              </div>
              <div className="flex items-start gap-2">
                <Check className="w-4 h-4 text-[#F26522] shrink-0 mt-0.5" />
                <span>Generate Google Forms intake tailored to your thesis</span>
              </div>
              <div className="flex items-start gap-2">
                <Check className="w-4 h-4 text-[#F26522] shrink-0 mt-0.5" />
                <span>Download a seat-based quote for internal approval</span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 bg-white border border-[#E5E7EB] rounded-xl p-6">
            {demoSubmitted ? (
              <div className="space-y-4 py-4">
                <div className="inline-flex items-center gap-2 text-sm font-semibold text-emerald-700">
                  <Check className="w-4 h-4" />
                  Request saved locally
                </div>
                <p className="text-sm text-[#374151] leading-relaxed">
                  Captured for <strong>{demoSubmitted.company}</strong> ({demoSubmitted.workEmail}).{' '}
                  {isAuthenticated
                    ? 'Open Workspace → Billing & Growth to convert this request directly into a CRM deal.'
                    : 'Sign in with Google to view this lead inside Workspace → Billing & Growth and convert it into a CRM deal.'}
                </p>
                <p className="text-xs text-[#6B7280]">
                  Note: no external email is sent in this preview environment.
                </p>
                <div className="flex flex-wrap gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => void handleCopyDemoSummary()}
                    className="h-9 px-3.5 rounded-lg border border-[#D1D5DB] bg-white hover:bg-[#F3F4F6] text-xs font-medium text-[#111318] inline-flex items-center gap-1.5"
                  >
                    {copiedSummary ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedSummary ? 'Copied summary' : 'Copy request'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setDemoSubmitted(null)}
                    className="h-9 px-3.5 rounded-lg bg-[#111318] hover:bg-[#1F2937] text-xs font-medium text-white"
                  >
                    Submit another
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleDemoSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <label className="block text-xs font-medium text-[#374151]">
                    Full name
                    <input
                      type="text"
                      value={demoName}
                      onChange={(e) => setDemoName(e.target.value)}
                      placeholder="Jordan Ellis"
                      className="mt-1 w-full h-10 px-3 rounded-lg border border-[#D1D5DB] bg-white text-sm text-[#111318] focus:border-[#F26522] focus:outline-none"
                    />
                  </label>
                  <label className="block text-xs font-medium text-[#374151]">
                    Work email
                    <input
                      type="email"
                      value={demoEmail}
                      onChange={(e) => setDemoEmail(e.target.value)}
                      placeholder="jordan@company.com"
                      className="mt-1 w-full h-10 px-3 rounded-lg border border-[#D1D5DB] bg-white text-sm text-[#111318] focus:border-[#F26522] focus:outline-none"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <label className="block text-xs font-medium text-[#374151]">
                    Company or studio
                    <input
                      type="text"
                      value={demoCompany}
                      onChange={(e) => setDemoCompany(e.target.value)}
                      placeholder="Northstar Ventures"
                      className="mt-1 w-full h-10 px-3 rounded-lg border border-[#D1D5DB] bg-white text-sm text-[#111318] focus:border-[#F26522] focus:outline-none"
                    />
                  </label>
                  <label className="block text-xs font-medium text-[#374151]">
                    Team size
                    <select
                      value={demoTeamSize}
                      onChange={(e) => setDemoTeamSize(e.target.value)}
                      className="mt-1 w-full h-10 px-3 rounded-lg border border-[#D1D5DB] bg-white text-sm text-[#111318]"
                    >
                      <option value="1–3">1–3 people</option>
                      <option value="5–25">5–25 people</option>
                      <option value="26–100">26–100 people</option>
                      <option value="100+">100+ people</option>
                    </select>
                  </label>
                </div>

                <label className="block text-xs font-medium text-[#374151]">
                  Primary goal
                  <select
                    value={demoUseCase}
                    onChange={(e) => setDemoUseCase(e.target.value)}
                    className="mt-1 w-full h-10 px-3 rounded-lg border border-[#D1D5DB] bg-white text-sm text-[#111318]"
                  >
                    <option value="Venture studio portfolio & CRM">Venture studio portfolio & CRM</option>
                    <option value="Founder thesis research & unit economics">Founder thesis research & unit economics</option>
                    <option value="Google Forms intake & deal flow">Google Forms intake & deal flow</option>
                    <option value="Enterprise governance & evaluation">Enterprise governance & evaluation</option>
                  </select>
                </label>

                {demoError && (
                  <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                    {demoError}
                  </p>
                )}

                <button
                  type="submit"
                  className="w-full h-11 rounded-lg bg-[#111318] hover:bg-[#1F2937] text-white text-sm font-semibold transition-colors"
                >
                  Save Onboarding Request
                </button>
              </form>
            )}
          </div>
        </div>
      </section>

      {/* FAQ Accordion */}
      <section id="faq" className="scroll-mt-20 max-w-[920px] mx-auto px-6 space-y-6">
        <div className="text-center">
          <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#111318]">
            Frequently asked questions
          </h2>
        </div>

        <div className="divide-y divide-[#E5E7EB] border-y border-[#E5E7EB]">
          {FAQ_ITEMS.map((item, idx) => {
            const expanded = openFaqIdx === idx;
            return (
              <div key={item.q}>
                <button
                  type="button"
                  aria-expanded={expanded}
                  onClick={() => setOpenFaqIdx(expanded ? null : idx)}
                  className="w-full py-5 flex items-center justify-between gap-4 text-left"
                >
                  <span className="text-sm font-semibold text-[#111318]">{item.q}</span>
                  <ChevronDown
                    className={`w-4 h-4 text-[#6B7280] shrink-0 transition-transform duration-150 ${
                      expanded ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {expanded && (
                  <p className="pb-5 text-sm text-[#4B5563] leading-relaxed max-w-2xl">
                    {item.a}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* High-Contrast Closing Conversion Band */}
      <section className="max-w-[1360px] mx-auto px-6">
        <div className="rounded-2xl bg-[#111318] px-6 py-12 sm:px-12 sm:py-16 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
          <div className="space-y-2.5 max-w-xl">
            <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-white">
              Build across a growing YC startup library.
            </h2>
            <p className="text-sm text-[#D1D5DB] leading-relaxed">
              Explore the complete directory immediately, configure seats and export an approval quote, or sign in with Google to run your CRM and intake forms.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => {
                if (onOpenCheckout) {
                  onOpenCheckout('growth', billingCycle, roiTeamSize);
                } else {
                  onNavigate('workspace');
                }
              }}
              className="h-11 px-6 rounded-lg bg-[#F26522] hover:bg-[#DC5416] text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap"
            >
              Configure Your Plan
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('ventures')}
              className="h-11 px-5 rounded-lg border border-white/25 hover:border-white/50 text-white text-sm font-semibold transition-colors whitespace-nowrap"
            >
              Browse Directory
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
