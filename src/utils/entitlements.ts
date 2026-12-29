import type { DivisionId, VentureIdea } from '../data/ventures';
import type { PlanTierId } from './saas';

export type SubscriptionTier = 'free' | PlanTierId;

export type FeatureKey =
  | 'all-ventures'
  | 'compare'
  | 'exports'
  | 'semantic-search'
  | 'synergy-network'
  | 'orbital-full'
  | 'ai-reasoning'
  | 'ai-search'
  | 'ai-unlimited'
  | 'ai-memos'
  | 'workspace-forms'
  | 'workspace-crm'
  | 'workspace-automations'
  | 'workspace-backups'
  | 'arena-steals'
  | 'arena-shields'
  | 'arena-submit-idea'
  | 'arena-leaderboard'
  | 'weekly-archive';

const TIER_RANK: Record<SubscriptionTier, number> = {
  free: 0,
  starter: 1,
  growth: 2,
  enterprise: 3,
};

export const FREE_UNLOCKED_VENTURES: ReadonlySet<number> = new Set([1, 2, 3, 4, 5, 6]);
export const FREE_AI_PROMPT_LIMIT = 2;

export interface FeatureGateSpec {
  key: FeatureKey;
  minTier: PlanTierId;
  title: string;
  headline: string;
  summary: string;
  benefits: string[];
}

export const FEATURE_GATES: Record<FeatureKey, FeatureGateSpec> = {
  'all-ventures': {
    key: 'all-ventures',
    minTier: 'starter',
    title: 'Full Startup Library',
    headline: 'Unlock every Y Combinator startup thesis & weekly drop',
    summary: 'Free Preview includes starter tracks #01–#06. Subscribe to open the entire expanding library, full unit economics, and interactive modeling sliders.',
    benefits: [
      'Complete market TAM, margin, and allocation models for every track',
      'Editable conviction scores and thesis notes synced to your account',
      'Interactive domain tools (voice email, PRD builder, verification hash)',
    ],
  },
  compare: {
    key: 'compare',
    minTier: 'starter',
    title: 'Side-by-Side Comparison',
    headline: 'Compare any two startup ideas side by side',
    summary: 'Inspect market size, modeled margins, capital requirements, and overlapping synergies before committing months of engineering time.',
    benefits: [
      'Instant metric delta comparison across any two tracks',
      'Shared cross-division synergy detection',
      'Direct jump into full unit-economics modeling',
    ],
  },
  exports: {
    key: 'exports',
    minTier: 'starter',
    title: 'CSV & HTML Exports',
    headline: 'Export investor-ready CSV & standalone HTML reports',
    summary: 'Take your customized portfolio, allocations, and CRM deals anywhere with formula-safe CSV spreadsheets and standalone interactive HTML briefings.',
    benefits: [
      'Formula-safe RFC 4180 CSV exports for Excel and Sheets',
      'Self-contained interactive HTML portfolio report',
      'One-click approval-ready pricing quotes',
    ],
  },
  'semantic-search': {
    key: 'semantic-search',
    minTier: 'starter',
    title: 'Semantic Smart Match',
    headline: 'Search by problem statement using embeddings',
    summary: 'Describe any market pain or founder skill set and rank every startup track by vector similarity instead of exact keyword matches.',
    benefits: [
      'Vector-embedding ranking across the full thesis library',
      'Discover adjacent opportunities outside your initial category',
      'Pair matches directly with side-by-side comparison',
    ],
  },
  'synergy-network': {
    key: 'synergy-network',
    minTier: 'starter',
    title: 'Synergy Network Map',
    headline: 'Visualize how startup tracks compound together',
    summary: 'Inspect the interactive dependency graph connecting aerospace, robotics, silicon, AI agents, defense, and financial rails.',
    benefits: [
      'Interactive radial cluster graph across the active library',
      'Click any node to highlight direct compounding links',
      'Identify high-leverage multi-product wedges',
    ],
  },
  'orbital-full': {
    key: 'orbital-full',
    minTier: 'starter',
    title: 'Full 3D Spatial Controls',
    headline: 'Unlock every 3D camera, exploded view & laser link',
    summary: 'Free Preview shows the Overview orbit. Subscribe to inspect the Station, Swarm, Launch, and Ocean Node close-ups, exploded assembly slider, and optical data links.',
    benefits: [
      '5 cinematic camera presets with smooth damped transitions',
      'Real-time exploded assembly slider for orbital hardware',
      'Toggleable optical laser-link beams with live data pulses',
    ],
  },
  'ai-reasoning': {
    key: 'ai-reasoning',
    minTier: 'starter',
    title: 'Deep Reasoning Advisor',
    headline: 'Unlock high-depth strategy reasoning',
    summary: 'Free Preview includes 2 Fast prompts. Subscribe to Starter for high-depth reasoning, multi-turn strategy critiques, and expanded monthly quota.',
    benefits: [
      '250+ monthly strategy memos and deep reasoning prompts',
      'Six specialist lenses (Operating Partner, Aerospace, Quant, Bio)',
      'Structured trade-off analysis and GTM risk checks',
    ],
  },
  'ai-search': {
    key: 'ai-search',
    minTier: 'growth',
    title: 'Live Web-Cited Research',
    headline: 'Ground every market memo in live web citations',
    summary: 'Growth unlocks real-time search-grounded answers with clickable source links for competitive landscaping, funding news, and regulatory updates.',
    benefits: [
      'Live web citations attached directly to advisor answers',
      'Up to 2,500 monthly memos and deep reasoning turns',
      'Ideal for investor memos, diligence decks, and partner briefs',
    ],
  },
  'ai-unlimited': {
    key: 'ai-unlimited',
    minTier: 'starter',
    title: 'Strategy Advisor Quota',
    headline: 'You’ve used your 2 free preview prompts',
    summary: 'Upgrade to continue drafting startup theses, GTM plans, unit-economics critiques, and specialist memos without hitting the preview wall.',
    benefits: [
      '250–2,500+ monthly advisor turns across all 6 specialist lenses',
      'Unlock Deep Reasoning and Live Web Search citations',
      'Save drafted memos directly onto any venture track',
    ],
  },
  'ai-memos': {
    key: 'ai-memos',
    minTier: 'starter',
    title: 'One-Click Executive Memos',
    headline: 'Generate launch, risk, pitch & deal briefs in one click',
    summary: 'Turn any startup track into a crisp Series-A partner narrative, 90-day launch plan, compliance audit, or enterprise deal brief.',
    benefits: [
      'Four structured executive memo templates per venture',
      'Save memos persistently onto each venture record',
      'Fast server-side generation with zero setup',
    ],
  },
  'workspace-forms': {
    key: 'workspace-forms',
    minTier: 'starter',
    title: 'Live Google Forms Intake',
    headline: 'Create real Google Forms & track responses in Meridian',
    summary: 'Launch customer discovery or partner intake forms directly into your Google Drive and monitor response counts without leaving Workspace.',
    benefits: [
      'One-click Google Forms creation via your authorized session',
      'AI-drafted high-signal discovery questions (Growth)',
      'Live response inspection linked to venture tracks',
    ],
  },
  'workspace-crm': {
    key: 'workspace-crm',
    minTier: 'starter',
    title: 'CRM Pipeline & Kanban',
    headline: 'Turn research into a real revenue pipeline',
    summary: 'Move partner, customer, and investor leads across Prospect, Diligence, Negotiation, and Closed with weighted pipeline forecasting.',
    benefits: [
      'Kanban board and sortable table view synced to your account',
      'Weighted revenue funnel and close-rate analytics',
      'Convert inbound onboarding requests into CRM deals in 1 click',
    ],
  },
  'workspace-automations': {
    key: 'workspace-automations',
    minTier: 'growth',
    title: 'Workflow Automation Rules',
    headline: 'Automate recurring memos, digests & compliance reviews',
    summary: 'Save reusable operational prompts for weekly digests, deal-stage briefs, intake triage, and compliance audits across up to 50 active rules.',
    benefits: [
      '50 active workflow rules on Growth (Unlimited on Enterprise)',
      'Append-only executive audit log of every run',
      'Centralized governance for venture studios and teams',
    ],
  },
  'workspace-backups': {
    key: 'workspace-backups',
    minTier: 'starter',
    title: 'Cloud Backups & Org Billing',
    headline: 'Export complete JSON workspace backups anytime',
    summary: 'Maintain full portability over every venture edit, CRM deal, decision, saved form, and activity record with verified seat controls.',
    benefits: [
      'One-click full workspace JSON export',
      'Team seat management and usage meters',
      'Approval-ready HTML order quotes',
    ],
  },
  'arena-steals': {
    key: 'arena-steals',
    minTier: 'starter',
    title: 'Live Track Steals & Multi-Bidding',
    headline: 'Steal high-conviction tracks & unlock 2,500 FC',
    summary: 'Free Preview includes 1 demo bid on tracks #01–#06 (500 FC). Subscribe to Starter for 2,500 Founder Credits, instant track steals (+35%), and bidding on all flagship tracks.',
    benefits: [
      '2,500 Founder Credits (10,000 FC on Growth) to claim tracks',
      'Instant Steal actions on any unshielded startup track',
      'Bid across #23, #32, #53, #54, #61, #62 and all weekly drops',
    ],
  },
  'arena-shields': {
    key: 'arena-shields',
    minTier: 'growth',
    title: '24-Hour Steal Shields',
    headline: 'Protect your claimed tracks from rival steals',
    summary: 'Growth unlocks 24-hour claim shields so competing studios cannot steal your highest-conviction tracks while you close pilots or draft memos.',
    benefits: [
      'Lock any claimed track against steals for 24 hours',
      '10,000 Founder Credits starting pool each cycle',
      'Priority placement on weekly drop co-bidding syndicates',
    ],
  },
  'arena-submit-idea': {
    key: 'arena-submit-idea',
    minTier: 'starter',
    title: 'Submit Weekly Startup Ideas',
    headline: 'Pitch your idea into the live weekly Arena drop',
    summary: 'Publish new startup theses to the Meridian board, collect upvotes from rival founders, and climb the Weekly Contributors leaderboard.',
    benefits: [
      'Submit unlimited startup ideas to the community board',
      'Earn +150 weekly contributor points per accepted pitch',
      'Direct one-click move from pitch into your Workspace CRM',
    ],
  },
  'arena-leaderboard': {
    key: 'arena-leaderboard',
    minTier: 'starter',
    title: 'Full Studio Leaderboard',
    headline: 'Unlock the full rankings & rival track spy',
    summary: 'Free Preview shows the Top 3 and your own rank. Upgrade to inspect all competing studios, track holdings, steal histories, and one-click outbid challenges.',
    benefits: [
      'Complete Top 10+ standings across Value, Steals, and Contributors',
      'Inspect which tracks rival studios are actively accumulating',
      'Challenge top studios directly with one-click outbid jumps',
    ],
  },
  'weekly-archive': {
    key: 'weekly-archive',
    minTier: 'starter',
    title: 'Weekly Idea Drops & Archive',
    headline: 'Unlock early-access theses & every past drop pack',
    summary: 'Every Monday at 09:00 UTC Kip ships fresh YC-style startup theses. Free Preview opens Track #68; Starter unlocks Track #69, upcoming early-access briefs, and the full archive.',
    benefits: [
      'Early access to every Monday startup drop & unit economics',
      'Full archive of past weekly thesis packs & new additions',
      'Priority drop alerts & upcoming roadmap feature voting',
    ],
  },
};

export function hasTierAccess(currentTier: SubscriptionTier, minTier: SubscriptionTier): boolean {
  return TIER_RANK[currentTier] >= TIER_RANK[minTier];
}

export function canAccessFeature(currentTier: SubscriptionTier, feature: FeatureKey): boolean {
  const spec = FEATURE_GATES[feature];
  return hasTierAccess(currentTier, spec.minTier);
}

export function isVentureUnlocked(
  currentTier: SubscriptionTier,
  ventureNumber: number,
  bonusUnlocked: readonly number[] = []
): boolean {
  if (TIER_RANK[currentTier] >= TIER_RANK.starter) return true;
  if (FREE_UNLOCKED_VENTURES.has(ventureNumber)) return true;
  return bonusUnlocked.includes(ventureNumber);
}

export function getTierDisplayLabel(tier: SubscriptionTier): string {
  switch (tier) {
    case 'free':
      return 'Free Preview';
    case 'starter':
      return 'Starter';
    case 'growth':
      return 'Growth';
    case 'enterprise':
      return 'Enterprise';
  }
}

export function getFreePromptsRemaining(usedCount: number): number {
  return Math.max(0, FREE_AI_PROMPT_LIMIT - Math.max(0, usedCount));
}

export type FounderDomain =
  | 'ai-infra'
  | 'space-hardware'
  | 'defense-civic'
  | 'finance-saas'
  | 'science-bio'
  | 'consumer-edu';

export type TeamProfile = 'solo' | 'small' | 'scaled';
export type GoalProfile = 'fast-revenue' | 'deep-moat' | 'enterprise';

export const FOUNDER_FIT_FORMULA_SUMMARY =
  'Fit Score = clamp(62 + Domain Edge (+20 or 0) + round((Conviction − 75) × 0.35) + Goal Fit (0–10) + Team Feasibility (−5 to +5), 72, 97)';

export interface FitScoreBreakdown {
  base: number;
  domainBonus: number;
  convictionBonus: number;
  goalBonus: number;
  teamBonus: number;
  rawScore: number;
  fitScore: number;
  reasons: string[];
}

export interface MatchmakerResult {
  topMatch: {
    venture: VentureIdea;
    fitScore: number;
    timeToFirstRevenue: string;
    first30DayPlaybook: string[];
    breakdown: FitScoreBreakdown;
  };
  runnersUp: Array<{
    venture: VentureIdea;
    fitScore: number;
    breakdown: FitScoreBreakdown;
  }>;
}

const DOMAIN_TO_DIVISION: Record<FounderDomain, DivisionId> = {
  'ai-infra': 'ai-infra',
  'space-hardware': 'space-hardware',
  'defense-civic': 'defense-civic',
  'finance-saas': 'finance-saas',
  'science-bio': 'science-bio',
  'consumer-edu': 'consumer-edu',
};

function buildTailored30DayPlaybook(
  venture: VentureIdea,
  input: { domain: FounderDomain; team: TeamProfile; goal: GoalProfile }
): string[] {
  const interviewTarget = input.team === 'solo' ? 10 : input.team === 'small' ? 15 : 20;
  const buyerLabel =
    input.goal === 'enterprise'
      ? 'budget-holding enterprise buyers'
      : input.goal === 'deep-moat'
      ? 'technical design partners'
      : 'early-adopter paying teams';

  const step1 = `Days 1–7: Run ${interviewTarget} interviews with ${buyerLabel} facing the ${venture.division.toLowerCase()} bottleneck behind ${venture.title} (#${String(venture.number).padStart(2, '0')}).`;

  const step2 =
    input.team === 'solo'
      ? `Days 8–18: Publish a focused Google Form waitlist + manual concierge offer for ${venture.title} to validate paid urgency before writing heavy infrastructure.`
      : input.team === 'small'
      ? `Days 8–18: Split into discovery + build — ship a 1-workflow MVP for ${venture.title} and route Google Forms intake responses straight into Workspace CRM.`
      : `Days 8–18: Assign dedicated pilot engineering and GTM owners to stand up a repeatable ${venture.title} sandbox across 3+ target design partners.`;

  const step3 =
    input.goal === 'fast-revenue'
      ? `Days 19–30: Close 2–3 paid pilot letters or monthly retainers targeting an initial wedge inside the illustrative $${venture.tamBillions.toLocaleString('en-US')}B ${venture.division} market.`
      : input.goal === 'enterprise'
      ? `Days 19–30: Deliver security/SOC2 readiness checklist + ROI pilot scope tied to ${venture.title} ($${venture.tamBillions.toLocaleString('en-US')}B illustrative market) to unlock procurement.`
      : `Days 19–30: Document the core technical benchmark and defensibility proof-point for ${venture.title} ($${venture.tamBillions.toLocaleString('en-US')}B illustrative market) with 2 design partners.`;

  return [step1, step2, step3];
}

export function computeStartupMatch(
  ventures: readonly VentureIdea[],
  input: { domain: FounderDomain; team: TeamProfile; goal: GoalProfile }
): MatchmakerResult {
  const targetDivision = DOMAIN_TO_DIVISION[input.domain];

  const scored = ventures.map((v) => {
    const base = 62;
    const reasons: string[] = [];

    const domainBonus = v.divisionId === targetDivision ? 20 : 0;
    if (domainBonus > 0) {
      reasons.push(`Direct edge match in ${v.division} (+${domainBonus})`);
    } else {
      reasons.push(`Outside primary edge division (+0)`);
    }

    const convictionBonus = Math.round((v.convictionScore - 75) * 0.35);
    reasons.push(
      `Track conviction input ${v.convictionScore} → (${v.convictionScore} − 75) × 0.35 rounded (${convictionBonus >= 0 ? `+${convictionBonus}` : convictionBonus})`
    );

    let goalBonus = 0;
    if (input.goal === 'fast-revenue') {
      if (v.allocatedMillions <= 45) {
        goalBonus += 6;
        reasons.push(`Lower capital benchmark ($${v.allocatedMillions}M ≤ $45M) fits fast revenue (+6)`);
      }
      if (v.divisionId === 'finance-saas' || v.divisionId === 'ai-infra' || v.divisionId === 'consumer-edu') {
        goalBonus += 4;
        reasons.push(`Software/AI sales cycle aligns with fast revenue (+4)`);
      }
    } else if (input.goal === 'deep-moat') {
      if (v.tamBillions >= 500) {
        goalBonus += 5;
        reasons.push(`Large illustrative TAM ($${v.tamBillions}B ≥ $500B) supports deep moat (+5)`);
      }
      if (v.divisionId === 'space-hardware' || v.divisionId === 'science-bio' || v.divisionId === 'defense-civic') {
        goalBonus += 5;
        reasons.push(`Hard-tech/regulated category rewards moat depth (+5)`);
      }
    } else if (input.goal === 'enterprise') {
      if (v.status === 'active' || v.status === 'scaling') {
        goalBonus += 5;
        reasons.push(`Track maturity (${v.status}) fits enterprise adoption (+5)`);
      }
      if (v.tamBillions >= 300) {
        goalBonus += 4;
        reasons.push(`Illustrative TAM ($${v.tamBillions}B ≥ $300B) supports enterprise ACV (+4)`);
      }
    }

    let teamBonus = 0;
    if (input.team === 'solo') {
      if (v.allocatedMillions <= 35) {
        teamBonus = 5;
        reasons.push(`Solo-feasible capital intensity ($${v.allocatedMillions}M ≤ $35M) (+5)`);
      } else if (v.allocatedMillions >= 120) {
        teamBonus = -5;
        reasons.push(`Capital-heavy track ($${v.allocatedMillions}M ≥ $120M) penalizes solo team (−5)`);
      }
    } else if (input.team === 'small') {
      if (v.allocatedMillions <= 75) {
        teamBonus = 3;
        reasons.push(`Small-team fit ($${v.allocatedMillions}M ≤ $75M) (+3)`);
      }
    } else {
      if (v.allocatedMillions >= 70) {
        teamBonus = 5;
        reasons.push(`Scaled team (6+) unlocks larger scope ($${v.allocatedMillions}M ≥ $70M) (+5)`);
      }
    }

    const rawScore = base + domainBonus + convictionBonus + goalBonus + teamBonus;
    const fitScore = Math.max(72, Math.min(97, rawScore));

    return {
      venture: v,
      fitScore,
      breakdown: {
        base,
        domainBonus,
        convictionBonus,
        goalBonus,
        teamBonus,
        rawScore,
        fitScore,
        reasons,
      },
    };
  });

  scored.sort((a, b) => b.fitScore - a.fitScore || b.venture.tamBillions - a.venture.tamBillions);
  const top = scored[0];

  const timeToFirstRevenue =
    input.goal === 'fast-revenue'
      ? '3–6 weeks'
      : input.goal === 'enterprise'
      ? '8–14 weeks'
      : '4–9 months';

  const first30DayPlaybook = buildTailored30DayPlaybook(top.venture, input);

  return {
    topMatch: {
      venture: top.venture,
      fitScore: top.fitScore,
      timeToFirstRevenue,
      first30DayPlaybook,
      breakdown: top.breakdown,
    },
    runnersUp: scored.slice(1, 3),
  };
}

export function generateReferralCode(seed?: string): string {
  const base = (seed ?? 'founder').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 6) || 'mrd';
  let hash = 0;
  const full = `${base}:${Date.now()}`;
  for (let i = 0; i < full.length; i++) {
    hash = (hash * 31 + full.charCodeAt(i)) >>> 0;
  }
  return `${base}-${hash.toString(36).slice(0, 4)}`;
}
