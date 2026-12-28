import type { PlanTierId } from './saas';

export type GuideViewId = 'overview' | 'arena' | 'pulse' | 'ventures' | 'orbital' | 'ai' | 'workspace';

export interface TourStop {
  id: string;
  view: GuideViewId;
  sectionId?: string;
  label: string;
  title: string;
  body: string;
  actionLabel: string;
  tierHint?: string;
}

export const TOUR_STOPS: TourStop[] = [
  {
    id: 'welcome',
    view: 'overview',
    label: 'Overview',
    title: 'Welcome to Meridian — your expanding YC startup OS',
    body: 'I’m Kip, your tour guide. In under a minute I’ll walk you through finding a winning startup idea, claiming it live in the Arena, joining the founder community, and launching with our step-by-step playbook.',
    actionLabel: 'Next: Startup Matchmaker',
  },
  {
    id: 'matchmaker',
    view: 'overview',
    sectionId: 'matchmaker',
    label: 'Matchmaker',
    title: 'Score your fit in 60 seconds',
    body: 'Pick your edge, team size, and 90-day goal right here to get a scored startup match, 30-day validation plan, and a downloadable share card. Unlocking the full expanding match library is part of Starter.',
    actionLabel: 'Next: Live Arena',
    tierHint: 'Top 1 free · Full library on Starter',
  },
  {
    id: 'arena',
    view: 'arena',
    label: 'Arena',
    title: 'Bid, steal, streak & talk with founders',
    body: 'Every claim, steal, daily check-in streak, community post, and threaded reply syncs live via Firestore. Open any Weekly Drop card for dossiers and live VC scoring.',
    actionLabel: 'Next: Idea Library',
    tierHint: '1 free claim · Steals on Starter · Shields on Growth',
  },
  {
    id: 'ventures',
    view: 'ventures',
    label: 'Directory',
    title: 'Filter, compare, and model every YC track',
    body: 'Search by division or semantic intent, bookmark your watchlist, and adjust per-track capital allocation and conviction directly inside each drawer.',
    actionLabel: 'Next: 3D Ecosystem',
    tierHint: 'Tracks #01–#06 free · Full library on Starter',
  },
  {
    id: 'orbital',
    view: 'orbital',
    label: '3D Model',
    title: 'Explore how startup theses connect',
    body: 'Inspect Meridian’s interactive 3D spatial model to spot high-leverage synergies between compute, robotics, AI agents, and capital tracks.',
    actionLabel: 'Next: Playbook & Plans',
  },
  {
    id: 'plans',
    view: 'overview',
    sectionId: 'readiness',
    label: 'Plans & ROI',
    title: 'Diagnose readiness & pick the right tier',
    body: 'Run the 30-second Launch Readiness diagnostic, select the exact modules your team needs, calculate ROI payback, and export an approval-ready quote.',
    actionLabel: 'Finish Tour',
    tierHint: 'Use code YC20 for 20% off quotes',
  },
];

export const VIEW_GUIDE_HINTS: Record<GuideViewId, { heading: string; tip: string; ctaLabel: string; ctaView?: GuideViewId; ctaSection?: string }> = {
  overview: {
    heading: 'On Overview',
    tip: 'Scroll to Matchmaker for your top startup fit, inspect verified Founder Stories (Airbnb, Stripe, Quibi, Juicero), follow the Startup Playbook & live YC news, or jump straight to the Readiness check.',
    ctaLabel: 'Jump to Founder Stories',
    ctaSection: 'founder-stories',
  },
  arena: {
    heading: 'Inside Live Arena',
    tip: 'Sign in with Google to claim any open 100 FC track live. Open any Weekly Drop card to view its full buyer profile, playbook, and instant AI score.',
    ctaLabel: 'Browse Full Library',
    ctaView: 'ventures',
  },
  pulse: {
    heading: 'Inside Founder Pulse',
    tip: 'Scroll vertically through live founder updates, verified case studies, YC startup theses, and live Launch HN stories. Bookmark reels into your swipe file.',
    ctaLabel: 'Open Live Arena',
    ctaView: 'arena',
  },
  ventures: {
    heading: 'Inside Directory',
    tip: 'Tracks #01–#06 are open on Free Preview. Click any track to edit capital allocation, conviction score, and track it straight into your CRM pipeline.',
    ctaLabel: 'Open Live Arena',
    ctaView: 'arena',
  },
  orbital: {
    heading: 'Inside 3D Ecosystem',
    tip: 'Drag to orbit and click nodes to jump directly into the corresponding startup thesis drawer.',
    ctaLabel: 'Ask Strategy Advisor',
    ctaView: 'ai',
  },
  ai: {
    heading: 'Inside Strategy Advisor',
    tip: 'Switch between fast responses, deep reasoning, and web-cited search to pressure-test pricing, moat, and go-to-market.',
    ctaLabel: 'Open Workspace',
    ctaView: 'workspace',
  },
  workspace: {
    heading: 'Inside Workspace',
    tip: 'Connect Google Forms to create real intake forms, track high-intent leads on the CRM Kanban board, and review your plan quote inside Billing.',
    ctaLabel: 'See Plans & Limits',
    ctaView: 'overview',
    ctaSection: 'plans',
  },
};

export interface KipQuickAnswer {
  id: string;
  question: string;
  answer: string;
  ctaLabel?: string;
  ctaView?: GuideViewId;
  ctaSection?: string;
}

export const KIP_QUICK_ANSWERS: KipQuickAnswer[] = [
  {
    id: 'free-vs-paid',
    question: 'What is free vs. paid?',
    answer: 'Free Preview unlocks starter tracks (#01–#06), the top Matchmaker result, the Startup Playbook, live YC news, and 1 Arena claim. Starter ($39/mo annual) unlocks the full expanding YC library, steals, pitching, exports, and full leaderboards. Growth ($159/mo annual) adds 24h Arena shields, 25 seats, and CRM automation.',
    ctaLabel: 'Compare Plans',
    ctaView: 'overview',
    ctaSection: 'plans',
  },
  {
    id: 'how-steals',
    question: 'How do Arena steals work?',
    answer: 'Unclaimed tracks open at 100 FC. Once someone holds a track without an active 24h shield, Starter+ studios can steal it instantly for a +35% premium. Everything syncs live in Firestore with zero bots.',
    ctaLabel: 'Open Live Arena',
    ctaView: 'arena',
  },
  {
    id: 'cards-charged',
    question: 'Are credit cards charged?',
    answer: 'No. No external payment card processor is connected in this preview environment. Picking a plan saves your workspace tier configuration and generates an approval-ready HTML quote (promo code YC20 takes 20% off).',
  },
  {
    id: 'start-fast',
    question: 'Best way to start in 2 mins?',
    answer: 'Pick your edge in Matchmaker, study verified Founder Stories (both unicorns and post-mortems), walk through the 6-stage Startup Playbook, then claim your matching track in the Arena.',
    ctaLabel: 'Open Matchmaker',
    ctaView: 'overview',
    ctaSection: 'matchmaker',
  },
];

export type ReadinessStage = 'exploring' | 'validating' | 'building' | 'scaling';
export type ReadinessDistribution = 'none' | 'warm-network' | 'content-outbound' | 'active-pipeline';
export type ReadinessRunway = 'solo-nights' | '3-6-mo' | '12-mo-plus';
export type ReadinessMonetization = 'free-tool' | 'usage-or-saas' | 'enterprise-acv';

export interface ReadinessInput {
  stage: ReadinessStage;
  distribution: ReadinessDistribution;
  runway: ReadinessRunway;
  monetization: ReadinessMonetization;
}

export interface ReadinessResult {
  score: number;
  band: 'Early Exploration' | 'Validation Ready' | 'Launch Ready' | 'Scale Ready';
  bottleneck: string;
  nextSteps: string[];
  recommendedPlan: PlanTierId;
  planReason: string;
}

export function evaluateLaunchReadiness(input: ReadinessInput): ReadinessResult {
  const stagePts: Record<ReadinessStage, number> = {
    exploring: 14,
    validating: 24,
    building: 30,
    scaling: 36,
  };
  const distPts: Record<ReadinessDistribution, number> = {
    none: 6,
    'warm-network': 14,
    'content-outbound': 20,
    'active-pipeline': 26,
  };
  const runwayPts: Record<ReadinessRunway, number> = {
    'solo-nights': 8,
    '3-6-mo': 14,
    '12-mo-plus': 20,
  };
  const monPts: Record<ReadinessMonetization, number> = {
    'free-tool': 6,
    'usage-or-saas': 13,
    'enterprise-acv': 18,
  };

  const raw =
    stagePts[input.stage] +
    distPts[input.distribution] +
    runwayPts[input.runway] +
    monPts[input.monetization];
  const score = Math.max(10, Math.min(100, Math.round(raw)));

  let band: ReadinessResult['band'] = 'Early Exploration';
  if (score >= 82) band = 'Scale Ready';
  else if (score >= 64) band = 'Launch Ready';
  else if (score >= 44) band = 'Validation Ready';

  let bottleneck = 'Unclear distribution wedge — line up 10 target buyer conversations before writing more code.';
  if (input.distribution === 'none') {
    bottleneck = 'Zero distribution channel yet — prioritize buyer discovery and a live intake form this week.';
  } else if (input.monetization === 'free-tool') {
    bottleneck = 'Weak monetization loop — attach a paid workflow wedge or seat-based pilot offer immediately.';
  } else if (input.stage === 'exploring') {
    bottleneck = 'Uncommitted thesis — narrow down to one focused YC track and commit to a 14-day validation sprint.';
  } else if (input.runway === 'solo-nights') {
    bottleneck = 'Limited execution bandwidth — automate intake, memos, and CRM tracking so hours compound.';
  }

  const nextSteps: string[] = [
    input.stage === 'exploring'
      ? 'Run the 60-second Matchmaker and commit to 1 primary track plus 1 runner-up.'
      : 'Open your top track dossier and generate a crisp 90-day execution memo.',
    input.distribution === 'active-pipeline'
      ? 'Import active prospects into Meridian Workspace CRM and score close probability.'
      : 'Publish a 1-page Google Form intake from Workspace and send it to 15 qualified buyers.',
    input.monetization === 'enterprise-acv'
      ? 'Export a seat-based approval quote (try YC20) and define a 30-day paid pilot scope.'
      : 'Test pricing clarity inside your intake form and claim your track in the Arena.',
  ];

  let recommendedPlan: PlanTierId = 'starter';
  let planReason = 'Starter ($39/mo annual) unlocks the full expanding YC library, steals, weekly archive dossiers, and exports to move from idea to paying pilot.';
  if (input.stage === 'scaling' || input.distribution === 'active-pipeline' || input.monetization === 'enterprise-acv') {
    recommendedPlan = 'growth';
    planReason = 'Growth ($159/mo annual) covers up to 25 seats, 24h Arena shields, unlimited Google Forms, and full CRM + workflow automation.';
  }

  return { score, band, bottleneck, nextSteps, recommendedPlan, planReason };
}

export interface BundleFeatureItem {
  id: 'all-tracks' | 'arena-steals' | 'arena-shields' | 'google-forms-crm' | 'weekly-archive' | 'team-seats';
  label: string;
  description: string;
  minTier: PlanTierId;
  monthlyValueUsd: number;
}

export const BUNDLE_FEATURES: BundleFeatureItem[] = [
  {
    id: 'all-tracks',
    label: 'Full Startup Library & Weekly Drops',
    description: 'Expanding YC index, semantic matching & side-by-side compare',
    minTier: 'starter',
    monthlyValueUsd: 49,
  },
  {
    id: 'arena-steals',
    label: 'Arena Steals & Pitching',
    description: 'Steal unshielded tracks, pitch ideas & unlock full leaderboard',
    minTier: 'starter',
    monthlyValueUsd: 29,
  },
  {
    id: 'weekly-archive',
    label: 'Weekly Drop Dossiers & Archive',
    description: 'Full buyer theses, validation playbooks & live AI memos',
    minTier: 'starter',
    monthlyValueUsd: 39,
  },
  {
    id: 'google-forms-crm',
    label: 'Google Forms & CRM Pipeline',
    description: 'Intake form creation, Kanban deals & formula-safe exports',
    minTier: 'starter',
    monthlyValueUsd: 59,
  },
  {
    id: 'arena-shields',
    label: '24h Arena Shields',
    description: 'Defend your highest-conviction claims against rival steals',
    minTier: 'growth',
    monthlyValueUsd: 49,
  },
  {
    id: 'team-seats',
    label: '25 Seats & Workflow Rules',
    description: 'Shared studio workspace, 50 automations & deep reasoning quota',
    minTier: 'growth',
    monthlyValueUsd: 149,
  },
];

export interface BundleRecommendation {
  recommendedTier: PlanTierId;
  standaloneValueMonthly: number;
  planPriceMonthly: number;
  annualSavingsUsd: number;
  discountPct: number;
  seatsIncluded: number;
  selectedCount: number;
}

export function recommendBundleTier(selectedIds: readonly BundleFeatureItem['id'][]): BundleRecommendation {
  const unique = new Set(selectedIds);
  const picked = BUNDLE_FEATURES.filter((f) => unique.has(f.id));
  const needsGrowth = picked.some((f) => f.minTier === 'growth');
  const recommendedTier: PlanTierId = needsGrowth ? 'growth' : 'starter';
  const planPriceMonthly = recommendedTier === 'growth' ? 159 : 39;
  const seatsIncluded = recommendedTier === 'growth' ? 25 : 3;
  const standaloneValueMonthly = picked.reduce((sum, f) => sum + f.monthlyValueUsd, 0);
  const annualSavingsUsd = Math.max(0, (standaloneValueMonthly - planPriceMonthly) * 12);
  const discountPct =
    standaloneValueMonthly > planPriceMonthly && standaloneValueMonthly > 0
      ? Math.round(((standaloneValueMonthly - planPriceMonthly) / standaloneValueMonthly) * 100)
      : 0;

  return {
    recommendedTier,
    standaloneValueMonthly,
    planPriceMonthly,
    annualSavingsUsd,
    discountPct,
    seatsIncluded,
    selectedCount: picked.length,
  };
}
