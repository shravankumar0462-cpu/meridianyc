import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowRight,
  Download,
  FileSpreadsheet,
  Check,
  ChevronDown,
  Copy,
} from 'lucide-react';
import { ALL_VENTURES, DIVISIONS, VENTURE_BY_NUMBER, type DivisionId } from '../data/ventures';
import { calculatePortfolioSummary, buildStandalonePreviewHtml } from '../utils/economics';
import {
  SAAS_PLANS,
  computeCheckoutQuote,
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
import { HeroPulseCard } from './HeroPulseCard';
import { PlatformExplorer } from './PlatformExplorer';
import { IdeaMatchmaker } from './IdeaMatchmaker';
import { KipBanner } from './KipBanner';
import { OverviewArenaTeaser } from './OverviewArenaTeaser';
import { ConversionHub } from './ConversionHub';
import { StartupPlaybook } from './StartupPlaybook';
import { FounderStoriesSection } from './FounderStoriesSection';
import { YcNewsAndAutomations } from './YcNewsAndAutomations';
import { FloatingExploreDock } from './FloatingExploreDock';
import {
  AnimatedMetric,
  EASE_FLUID,
  RevealSection,
  SPRING_TACTILE,
  SpotlightCard,
  StaggerGrid,
  StaggerItem,
} from './MotionPrimitives';
import { ParticleField, useCelebration } from './ParticleField';
import { ARENA_CATALOG_LOTS } from '../data/arena';
import type { ArenaCompetitor, ArenaTrackLot } from '../utils/arena';
import type { CommunityPost } from '../utils/community';
import { FOUNDER_STORIES } from '../utils/founderStories';
import { buildHomepagePulsePreview, type FounderFeedTab } from '../utils/founderFeed';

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
  streakDays?: number;
  lastCheckInDay?: string | null;
  communityPosts?: CommunityPost[];
  onNavigate: (view: 'overview' | 'arena' | 'pulse' | 'ventures' | 'orbital' | 'ai' | 'workspace') => void;
  onOpenArenaTab?: (tab: 'auctions' | 'drops' | 'leaderboard' | 'community') => void;
  onOpenPulseTab?: (tab: FounderFeedTab) => void;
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
  streakDays = 0,
  lastCheckInDay = null,
  communityPosts = [],
  onNavigate,
  onOpenArenaTab,
  onOpenPulseTab,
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
  const { burst } = useCelebration();
  const activeArenaLots = arenaLots && arenaLots.length > 0 ? arenaLots : ARENA_CATALOG_LOTS;
  const pulsePreviewCards = buildHomepagePulsePreview(ALL_VENTURES, FOUNDER_STORIES);
  const [billingCycle, setBillingCycle] = useState<BillingCycle>('annual');
  const [planPreviewSeats, setPlanPreviewSeats] = useState(5);
  const [showFullComparison, setShowFullComparison] = useState(false);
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
    burst({ count: 28 });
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
    <div className="space-y-16 pb-20 bg-transparent">
      {/* Full-bleed Authentic YC Campus Hero (Fits Headline + CTAs + Full KPI Strip Above Fold) */}
      <section className="relative overflow-hidden bg-[#16191F] border-b border-[#E5E7EB]">
        <div className="absolute inset-0">
          <img
            src="/src/assets/images/hero_yc_campus_1798292532558.jpg"
            alt="San Francisco startup campus courtyard with founders talking outside brick warehouse buildings at golden hour"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-[center_42%]"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0F1115]/90 via-[#0F1115]/70 to-[#0F1115]/42" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0F1115]/80 via-transparent to-[#0F1115]/28" />
          <ParticleField variant="cosmic" isDark density={30} className="absolute inset-0 w-full h-full opacity-80" />
        </div>

        <div className="relative max-w-[1360px] mx-auto px-6 pt-16 pb-24 sm:pt-20 sm:pb-28 lg:pt-22 lg:pb-28">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-7 max-w-2xl space-y-5"
            >
              <p className="text-xs font-medium tracking-wide text-[#FFA072]">
                Y Combinator Request-for-Startups · {getTierDisplayLabel(tier)}
              </p>
              <h1 className="text-4xl sm:text-5xl lg:text-[52px] font-bold tracking-tight leading-[1.06] text-white [text-wrap:balance]">
                Pick a winning startup idea. Validate it fast. Launch with real customers.
              </h1>
              <p className="text-base sm:text-[17px] text-[#E5E7EB] leading-relaxed max-w-xl">
                Explore an expanding library of official YC-inspired tracks updated every week. Bid and streak live in the Arena, talk with founders, follow the launch playbook, and automate your pipeline.
              </p>
              <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2.5 sm:gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    document.getElementById('matchmaker')?.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className="btn-shimmer h-11 px-6 rounded-lg bg-[#F26522] hover:bg-[#DC5416] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap w-full sm:w-auto"
                >
                  Find My Startup Match
                  <ArrowRight className="w-4 h-4" />
                </button>
                <div className="grid grid-cols-2 sm:flex items-center gap-2.5 sm:gap-3 w-full sm:w-auto">
                  <button
                    type="button"
                    onClick={() => {
                      document.getElementById('plans')?.scrollIntoView({ behavior: 'smooth' });
                    }}
                    className="h-11 px-3 sm:px-5 rounded-lg bg-white/15 hover:bg-white/25 text-white border border-white/35 backdrop-blur-sm text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
                  >
                    {tier === 'free' ? 'Explore Plans' : 'Manage Plan'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('pulse')}
                    className="h-11 px-3 sm:px-4 rounded-lg border border-white/25 bg-[#0F1115]/45 hover:bg-[#0F1115]/70 text-white text-xs sm:text-sm font-medium inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
                  >
                    Founder Pulse
                  </button>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-0.5 text-xs text-[#D1D5DB]">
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

            <div className="lg:col-span-5 lg:pl-6">
              <HeroPulseCard
                lots={activeArenaLots}
                streakDays={streakDays}
                lastCheckInDay={lastCheckInDay}
                communityPosts={communityPosts}
                onOpenArenaTab={(tab) =>
                  onOpenArenaTab ? onOpenArenaTab(tab) : onNavigate('arena')
                }
                onJumpMatchmaker={() =>
                  document.getElementById('matchmaker')?.scrollIntoView({ behavior: 'smooth' })
                }
                onOpenTrack={(num) => {
                  const found = VENTURE_BY_NUMBER.get(num);
                  if (found && onOpenVenture) onOpenVenture(found);
                  else onNavigate('ventures');
                }}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Full-width 4-Column Quantitative Strip */}
      <section className="max-w-[1360px] mx-auto px-6 -mt-14 relative z-10">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-px bg-[#E5E7EB] border border-[#E5E7EB] rounded-xl overflow-hidden shadow-[0_8px_30px_rgba(17,19,24,0.08)]">
          <div className="bg-white p-5 sm:p-6 hover:bg-[#FAFAFB] dark:hover:bg-[#1C2231] transition-colors">
            <div className="text-xs font-medium text-[#6B7280]">Release Cadence</div>
            <div className="text-2xl sm:text-3xl font-semibold font-mono tabular-nums text-[#111318] mt-1">
              Weekly
            </div>
            <div className="text-xs text-[#6B7280] mt-1">Fresh YC tracks every Monday</div>
          </div>
          <div className="bg-white p-5 sm:p-6 hover:bg-[#FAFAFB] dark:hover:bg-[#1C2231] transition-colors">
            <div className="text-xs font-medium text-[#6B7280]">Est. Combined TAM (Illustrative)</div>
            <div className="text-2xl sm:text-3xl font-semibold font-mono tabular-nums text-[#111318] mt-1">
              <AnimatedMetric value={summary.totalTamBillions / 1000} prefix="$" suffix="T" decimals={1} />
            </div>
            <div className="text-xs text-[#6B7280] mt-1">Sum of track estimates; overlaps exist</div>
          </div>
          <div className="bg-white p-5 sm:p-6 hover:bg-[#FAFAFB] dark:hover:bg-[#1C2231] transition-colors">
            <div className="text-xs font-medium text-[#6B7280]">Capital Modelled (Editable)</div>
            <div className="text-2xl sm:text-3xl font-semibold font-mono tabular-nums text-[#111318] mt-1">
              <AnimatedMetric value={summary.totalAllocatedMillions} prefix="$" suffix="M" formatLocale />
            </div>
            <div className="text-xs text-[#6B7280] mt-1">Illustrative sum of track sliders</div>
          </div>
          <div className="bg-white p-5 sm:p-6 hover:bg-[#FAFAFB] dark:hover:bg-[#1C2231] transition-colors">
            <div className="text-xs font-medium text-[#6B7280]">Modelled 5-Yr EV (Illustrative)</div>
            <div className="text-2xl sm:text-3xl font-semibold font-mono tabular-nums text-[#F26522] mt-1">
              <AnimatedMetric value={summary.projectedEvBillions} prefix="$" suffix="B" formatLocale />
            </div>
            <div className="text-xs text-[#6B7280] mt-1">
              0.042×Cap + 0.0085×TAM · Weighted score {summary.avgConviction}%
            </div>
          </div>
        </div>
        <p className="text-[11px] text-[#6B7280] mt-2.5 text-center sm:text-left">
          All market size, EV, and conviction figures are illustrative planning estimates computed client-side from editable track parameters — not audited market forecasts.
        </p>

        {/* 6-Step Founder Workflow Strip */}
        <div
          aria-label="6-Step Founder Workflow"
          className="mt-5 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5"
        >
          {[
            {
              step: 'Step 1',
              title: 'Discover',
              desc: 'Browse startup theses',
              onClick: () => document.getElementById('pulse-preview')?.scrollIntoView({ behavior: 'smooth' }),
            },
            {
              step: 'Step 2',
              title: 'Match',
              desc: 'Founder Fit Engine',
              onClick: () => document.getElementById('matchmaker')?.scrollIntoView({ behavior: 'smooth' }),
            },
            {
              step: 'Step 3',
              title: 'Validate',
              desc: '30-day action plan',
              onClick: () => document.getElementById('matchmaker')?.scrollIntoView({ behavior: 'smooth' }),
            },
            {
              step: 'Step 4',
              title: 'Execute',
              desc: '18-milestone guide',
              onClick: () => document.getElementById('playbook')?.scrollIntoView({ behavior: 'smooth' }),
            },
            {
              step: 'Step 5',
              title: 'Share',
              desc: 'Export founder report',
              onClick: () => document.getElementById('playbook')?.scrollIntoView({ behavior: 'smooth' }),
            },
            {
              step: 'Step 6',
              title: 'Grow',
              desc: 'Arena & community hub',
              onClick: () => document.getElementById('arena-teaser')?.scrollIntoView({ behavior: 'smooth' }),
            },
          ].map((item) => (
            <button
              key={item.step}
              type="button"
              onClick={item.onClick}
              className="group rounded-xl border border-[#E5E7EB] bg-white hover:border-[#F26522]/60 px-3.5 py-3 text-left transition-colors min-w-0"
            >
              <div className="text-[11px] font-mono font-semibold text-[#F26522]">
                {item.step}
              </div>
              <div className="text-sm font-semibold text-[#111318] group-hover:text-[#F26522] transition-colors mt-0.5 flex items-center justify-between gap-1">
                <span>{item.title}</span>
                <ArrowRight className="w-3.5 h-3.5 opacity-60 group-hover:translate-x-0.5 transition-transform shrink-0" />
              </div>
              <div className="text-[11px] text-[#6B7280] mt-0.5 truncate">{item.desc}</div>
            </button>
          ))}
        </div>
      </section>

      {/* Compact Trademark Mascot Kip Strip */}
      <RevealSection>
        <KipBanner
          onOpenArena={() => onNavigate('arena')}
          onOpenPulse={() => onNavigate('pulse')}
          onJumpSection={(sectionId) =>
            document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' })
          }
        />
      </RevealSection>

      {/* Vertical 3:4 Founder Pulse Preview Strip (TikTok for Founders entry point) */}
      <RevealSection>
        <section id="pulse-preview" className="relative scroll-mt-20 max-w-[1360px] mx-auto px-6 space-y-5 overflow-hidden rounded-3xl py-4">
          <ParticleField variant="ember" density={16} interactive={false} connectLines={false} className="absolute inset-0 w-full h-full opacity-45" />
          <div className="relative flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div className="space-y-1">
              <div className="text-[11px] font-mono font-semibold tracking-wide text-[#F26522]">
                Founder Pulse
              </div>
              <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#111318]">
                Scroll startups, future tech &amp; real founder lessons
              </h2>
            </div>
            <button
              type="button"
              onClick={() => (onOpenPulseTab ? onOpenPulseTab('for-you') : onNavigate('pulse'))}
              className="btn-shimmer h-9 px-4 rounded-lg bg-[#111318] hover:bg-[#252932] text-white text-xs font-semibold inline-flex items-center gap-1.5 self-start sm:self-auto whitespace-nowrap transition-colors"
            >
              Open Full Feed
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <StaggerGrid className="relative grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-5" stagger={0.07}>
            {pulsePreviewCards.map((card) => (
              <StaggerItem key={card.id}>
                <button
                  type="button"
                  onClick={() =>
                    onOpenPulseTab ? onOpenPulseTab(card.targetTab) : onNavigate('pulse')
                  }
                  className="group relative w-full aspect-[3/4] rounded-2xl overflow-hidden border border-[#E5E7EB] bg-[#111318] text-left shadow-[0_12px_32px_rgba(17,19,24,0.10)] focus:outline-none focus:ring-2 focus:ring-[#F26522] transition-transform duration-300 hover:-translate-y-1"
                >
                  <img
                    src={card.image}
                    alt={card.alt}
                    referrerPolicy="no-referrer"
                    className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/92 via-black/32 to-black/68" />
                  <div className="relative h-full p-4 sm:p-5 flex flex-col justify-between">
                    <div className="flex items-center justify-between gap-2 text-[11px] font-mono drop-shadow-[0_1px_2px_rgba(0,0,0,0.65)]">
                      <span className="text-[#FFA072] font-semibold">{card.label}</span>
                      <span className="text-white/90 tabular-nums">{card.stat}</span>
                    </div>
                    <div className="space-y-1.5">
                      <div className="text-sm sm:text-base font-semibold leading-snug text-white line-clamp-2 [text-wrap:balance]">
                        {card.title}
                      </div>
                      <div className="inline-flex items-center gap-1 text-[11px] font-medium text-white/85 group-hover:text-[#FFA072] transition-colors">
                        Watch reel
                        <ArrowRight className="w-3 h-3 transition-transform duration-200 group-hover:translate-x-0.5" />
                      </div>
                    </div>
                  </div>
                </button>
              </StaggerItem>
            ))}
          </StaggerGrid>
        </section>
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
          streakDays={streakDays}
          lastCheckInDay={lastCheckInDay}
          communityPosts={communityPosts}
          onOpenArena={() => onNavigate('arena')}
          onOpenArenaTab={onOpenArenaTab}
          onTriggerUpgrade={() => onTriggerPaywall?.('arena-steals')}
        />
      </RevealSection>

      {/* Consolidated Tabbed Ecosystem Explorer (Focus Areas, Capital & Stages, Reel, Why Meridian) */}
      <RevealSection>
        <PlatformExplorer
          divisionStats={divisionStats}
          stageBreakdown={stageBreakdown}
          comparisonRows={COMPARISON_ROWS}
          onNavigate={onNavigate}
          onJumpToDivision={onJumpToDivision}
        />
      </RevealSection>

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

      {/* Interactive Team ROI & Plan Calculator with Panoramic SF Skyline Backdrop */}
      <section id="roi" className="relative overflow-hidden scroll-mt-20 border-y border-[#E5E7EB] py-16">
        <img
          src="/src/assets/images/meridian_horizon_bg_1798394147987.jpg"
          alt="Panoramic San Francisco skyline seen from a calm modern architectural loft"
          referrerPolicy="no-referrer"
          className="pointer-events-none absolute inset-0 w-full h-full object-cover object-center opacity-55 dark:opacity-35"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-white/78 dark:bg-[#0B0D12]/82 backdrop-blur-xs"
        />
        <ParticleField variant="gold" density={20} interactive={false} className="absolute inset-0 w-full h-full opacity-55" />
        <div className="relative max-w-[1360px] mx-auto px-6">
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
                    <div className="text-xs text-[#6B7280]">Illustrative Annual Value</div>
                    <div className="text-2xl sm:text-3xl font-semibold font-mono tabular-nums text-[#F26522] mt-1">
                      ${roi.annualValueUsd.toLocaleString('en-US')}
                    </div>
                  </div>
                  <div className="rounded-xl bg-[#F9FAFB] border border-[#E5E7EB] p-4">
                    <div className="text-xs text-[#6B7280]">Est. Hours Recovered / yr</div>
                    <div className="text-2xl sm:text-3xl font-semibold font-mono tabular-nums text-[#111318] mt-1">
                      {roi.hoursSavedPerYear.toLocaleString('en-US')}
                    </div>
                  </div>
                </div>

                <p className="text-xs text-[#6B7280] leading-relaxed">
                  Illustrative formula: <span className="font-mono text-[#374151]">{roiTeamSize} seats × {roiHours} hrs/wk × 35% × 52 wks × ${roiRate}/hr</span> ({roi.hoursSavedPerMonth.toLocaleString('en-US')} hrs/mo). Not a guaranteed saving; actual outcomes depend on team workflows.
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
                className="btn-shimmer w-full h-11 rounded-lg bg-[#F26522] hover:bg-[#DC5416] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
              >
                Configure {roi.recommendedPlan.charAt(0).toUpperCase() + roi.recommendedPlan.slice(1)} for {roiTeamSize}{' '}
                {roiTeamSize === 1 ? 'seat' : 'seats'}
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Interactive 3-Card Plans & Operating Limits Section */}
      <section id="plans" className="scroll-mt-20 max-w-[1360px] mx-auto px-6 space-y-8">
        <RevealSection>
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="space-y-1.5">
              <div className="text-[11px] font-mono font-semibold tracking-wide text-[#F26522]">
                Illustrative SaaS Plan Blueprint · Billing Not Connected
              </div>
              <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#111318]">
                Ready-to-wire plan tiers &amp; quote generator
              </h2>
              <p className="text-sm text-[#4B5563]">
                No live billing connected — configures workspace tier preferences and exports internal quotes, ready for buyer Stripe integration (<span className="font-mono text-[#111318]">STRIPE_SECRET_KEY</span>). Promo sample: <span className="font-mono font-semibold text-[#111318]">YC20</span>.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-4">
              {/* Inline Seat Preview Slider */}
              <label className="flex items-center gap-3 rounded-xl border border-[#E5E7EB] bg-white px-4 py-2 text-xs">
                <span className="text-[#4B5563] whitespace-nowrap">Seats:</span>
                <input
                  type="range"
                  min={1}
                  max={50}
                  value={planPreviewSeats}
                  onChange={(e) => setPlanPreviewSeats(Number(e.target.value))}
                  aria-label="Preview seat count"
                  className="w-24 sm:w-28 accent-[#F26522]"
                />
                <span className="font-mono font-semibold tabular-nums text-[#111318] w-6 text-right">
                  {planPreviewSeats}
                </span>
              </label>

              {/* Spring-animated Billing Cycle Switcher */}
              <div
                role="group"
                aria-label="Billing cycle"
                className="relative inline-flex items-center rounded-xl border border-[#E5E7EB] bg-[#F6F7F9] p-1"
              >
                {(['monthly', 'annual'] as const).map((cycleOption) => {
                  const active = billingCycle === cycleOption;
                  return (
                    <button
                      key={cycleOption}
                      type="button"
                      onClick={() => setBillingCycle(cycleOption)}
                      className={`relative z-10 px-4 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                        active ? 'text-[#111318]' : 'text-[#4B5563] hover:text-[#111318]'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="overview-billing-pill"
                          transition={SPRING_TACTILE}
                          className="absolute inset-0 rounded-lg bg-white shadow-xs -z-10"
                        />
                      )}
                      {cycleOption === 'monthly' ? 'Monthly' : 'Annual · Save 20%'}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </RevealSection>

        <StaggerGrid className="grid grid-cols-1 md:grid-cols-3 gap-5 items-stretch" stagger={0.08}>
          {SAAS_PLANS.map((plan) => {
            const featured = plan.id === 'growth';
            const seatCount = plan.id === 'enterprise' ? Math.max(25, planPreviewSeats) : planPreviewSeats;
            const quote = computeCheckoutQuote({
              planId: plan.id,
              cycle: billingCycle,
              seats: seatCount,
            });
            return (
              <StaggerItem key={plan.id} className="h-full">
                <SpotlightCard
                  accent={featured ? 'rgba(242, 101, 34, 0.16)' : 'rgba(17, 19, 24, 0.08)'}
                  className={`h-full rounded-2xl border p-6 sm:p-7 bg-white transition-colors ${
                    featured
                      ? 'border-[#F26522]/70 shadow-[0_14px_40px_rgba(242,101,34,0.12)] animate-ring-subtle'
                      : 'border-[#E5E7EB] shadow-[0_4px_20px_rgba(17,19,24,0.04)]'
                  }`}
                  contentClassName="flex flex-col justify-between gap-7"
                >
                  <div className="space-y-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-lg font-semibold text-[#111318]">{plan.name}</h3>
                        <p className="text-xs text-[#6B7280] mt-0.5">{plan.audience}</p>
                      </div>
                      {featured && (
                        <span className="text-[11px] font-mono font-semibold text-[#F26522] shrink-0">
                          Most Popular
                        </span>
                      )}
                    </div>

                    <div className="pt-1 border-b border-[#E5E7EB] pb-4">
                      {quote.isCustom ? (
                        <div className="text-3xl font-semibold font-mono text-[#111318]">
                          Custom
                        </div>
                      ) : (
                        <div className="flex items-baseline gap-1.5">
                          <span className="text-3xl sm:text-4xl font-semibold font-mono tabular-nums text-[#111318]">
                            <AnimatedMetric value={quote.effectiveMonthlyUsd} prefix="$" formatLocale />
                          </span>
                          <span className="text-xs text-[#6B7280]">/mo</span>
                        </div>
                      )}
                      <div className="text-[11px] text-[#6B7280] mt-1 font-mono tabular-nums">
                        {quote.isCustom
                          ? `Annual SLA for ${seatCount}+ seats`
                          : `${seatCount} ${seatCount === 1 ? 'seat' : 'seats'} · billed $${quote.totalDueUsd.toLocaleString('en-US', { maximumFractionDigits: 0 })} ${billingCycle === 'annual' ? 'yearly' : 'monthly'}`}
                      </div>
                    </div>

                    <ul className="space-y-2.5 text-xs text-[#374151]">
                      {[
                        plan.seatsIncluded,
                        plan.automationsLimit,
                        plan.formsLimit,
                        plan.aiQuota,
                        plan.storageAndSync,
                      ].map((feat) => (
                        <li key={feat} className="flex items-start gap-2">
                          <Check className="w-3.5 h-3.5 text-[#F26522] shrink-0 mt-0.5" />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      if (onOpenCheckout) {
                        onOpenCheckout(plan.id, billingCycle, seatCount);
                      } else {
                        onNavigate('workspace');
                      }
                    }}
                    className={`w-full h-11 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                      featured
                        ? 'btn-shimmer bg-[#F26522] hover:bg-[#DC5416] text-white'
                        : 'border border-[#D1D5DB] bg-white hover:bg-[#F3F4F6] text-[#111318]'
                    }`}
                  >
                    {plan.id === 'enterprise' ? 'Request Custom Quote' : `Configure ${plan.name}`}
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </SpotlightCard>
              </StaggerItem>
            );
          })}
        </StaggerGrid>

        {/* Collapsible full comparison matrix */}
        <div className="space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <p className="text-xs text-[#6B7280]">
              Saving a plan stores a non-billing demo quote reference and exports an internal HTML quote summary. No live card payments are processed until the owner connects <span className="font-mono">STRIPE_SECRET_KEY</span>.
            </p>
            <button
              type="button"
              onClick={() => setShowFullComparison((v) => !v)}
              aria-expanded={showFullComparison}
              className="text-xs font-medium text-[#111318] hover:text-[#F26522] inline-flex items-center gap-1 self-start sm:self-auto whitespace-nowrap transition-colors"
            >
              {showFullComparison ? 'Hide full comparison' : 'Compare all limits'}
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform duration-200 ${
                  showFullComparison ? 'rotate-180' : ''
                }`}
              />
            </button>
          </div>

          <AnimatePresence initial={false}>
            {showFullComparison && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.28, ease: EASE_FLUID }}
                className="overflow-hidden"
              >
                <div className="overflow-x-auto rounded-xl border border-[#E5E7EB] bg-white mt-2">
                  <table className="w-full text-left border-collapse min-w-[640px] text-xs">
                    <thead>
                      <tr className="border-b border-[#E5E7EB] bg-[#F9FAFB]">
                        <th className="py-3.5 px-5 font-medium text-[#6B7280]">Capability</th>
                        {SAAS_PLANS.map((p) => (
                          <th key={p.id} className="py-3.5 px-5 font-semibold text-[#111318]">
                            {p.name}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E5E7EB]">
                      {[
                        { label: 'Team seats', pick: (p: (typeof SAAS_PLANS)[number]) => p.seatsIncluded },
                        { label: 'Workflow automations', pick: (p: (typeof SAAS_PLANS)[number]) => p.automationsLimit },
                        { label: 'Linked Google Forms', pick: (p: (typeof SAAS_PLANS)[number]) => p.formsLimit },
                        { label: 'Strategy memos & research', pick: (p: (typeof SAAS_PLANS)[number]) => p.aiQuota },
                        { label: 'Sync & data exports', pick: (p: (typeof SAAS_PLANS)[number]) => p.storageAndSync },
                      ].map((row) => (
                        <tr key={row.label} className="hover:bg-[#F9FAFB]/70">
                          <td className="py-3 px-5 font-medium text-[#374151]">{row.label}</td>
                          {SAAS_PLANS.map((plan) => (
                            <td key={plan.id} className="py-3 px-5 font-mono tabular-nums text-[#111318]">
                              {row.pick(plan)}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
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
                <AnimatePresence initial={false}>
                  {expanded && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.24, ease: EASE_FLUID }}
                      className="overflow-hidden"
                    >
                      <p className="pb-5 text-sm text-[#4B5563] leading-relaxed max-w-2xl">
                        {item.a}
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </section>

      {/* High-Contrast Closing Conversion Band with Editorial Architecture Backdrop */}
      <RevealSection direction="scale">
        <section className="max-w-[1360px] mx-auto px-6">
          <div className="relative overflow-hidden rounded-2xl border border-[#1F2430] bg-[#111318] px-6 py-12 sm:px-12 sm:py-16 flex flex-col lg:flex-row lg:items-center justify-between gap-8 shadow-[0_20px_50px_rgba(17,19,24,0.16)]">
            <img
              src="/src/assets/images/founder_reels_summit_bg_1798392724627.jpg"
              alt="Architectural glass and steel headquarters overlooking San Francisco skyline at twilight"
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover object-center opacity-40"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#0B0D12]/92 via-[#0B0D12]/80 to-[#0B0D12]/62" />
            <ParticleField variant="cosmic" isDark density={22} className="absolute inset-0 w-full h-full opacity-75" />
            <div className="relative space-y-2.5 max-w-xl">
              <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-white">
                Build across a growing YC startup library.
              </h2>
              <p className="text-sm text-[#E5E7EB] leading-relaxed">
                Scroll Founder Pulse for curated startup theses, run the Fit Engine &amp; 18-milestone Operating Guide, or sign in with Google to run your CRM pipeline and export workspace backups.
              </p>
            </div>
            <div className="relative flex flex-wrap items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => {
                  if (onOpenCheckout) {
                    onOpenCheckout('growth', billingCycle, roiTeamSize);
                  } else {
                    onNavigate('workspace');
                  }
                }}
                className="btn-shimmer h-11 px-6 rounded-lg bg-[#F26522] hover:bg-[#DC5416] text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap"
              >
                Configure Your Plan
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('pulse')}
                className="h-11 px-5 rounded-lg border border-white/30 bg-white/10 hover:bg-white/20 backdrop-blur-sm text-white text-sm font-semibold transition-colors whitespace-nowrap"
              >
                Open Founder Pulse
              </button>
            </div>
          </div>
        </section>
      </RevealSection>

      <FloatingExploreDock
        streakDays={streakDays}
        onOpenCommandPalette={() => onOpenCommandPalette?.()}
        onOpenArenaTab={(tab) => (onOpenArenaTab ? onOpenArenaTab(tab) : onNavigate('arena'))}
        onOpenPulse={() => onNavigate('pulse')}
      />
    </div>
  );
}
