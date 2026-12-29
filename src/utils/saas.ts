import { escapeHtml } from './economics';

export type PlanTierId = 'starter' | 'growth' | 'enterprise';
export type BillingCycle = 'monthly' | 'annual';

export interface SaaSPlanSpec {
  id: PlanTierId;
  name: string;
  audience: string;
  monthlyPriceUsd: number | null; // null = Custom
  annualPriceUsd: number | null;  // per month billed annually
  seatsIncluded: string;
  automationsLimit: string;
  formsLimit: string;
  aiQuota: string;
  storageAndSync: string;
  highlights: string[];
}

export const SAAS_PLANS: readonly SaaSPlanSpec[] = [
  {
    id: 'starter',
    name: 'Starter',
    audience: 'For solo founders & small teams',
    monthlyPriceUsd: 49,
    annualPriceUsd: 39,
    seatsIncluded: 'Up to 3 seats',
    automationsLimit: '5 active rules',
    formsLimit: '10 linked Google Forms',
    aiQuota: '250 strategy memos / mo',
    storageAndSync: 'Private Firestore sync + CSV/HTML export',
    highlights: [
      'Full growing startup matrix & unit-economics simulator',
      '3D Orbital Spatial Twin & Blueprint Studio export',
      'Semantic Smart Match search across all theses',
      'Google Forms intake creation & response lookup',
    ],
  },
  {
    id: 'growth',
    name: 'Growth',
    audience: 'For multi-venture studios & operators',
    monthlyPriceUsd: 199,
    annualPriceUsd: 159,
    seatsIncluded: 'Up to 25 seats',
    automationsLimit: '50 active rules',
    formsLimit: 'Unlimited Google Forms',
    aiQuota: '2,500 memos + deep reasoning',
    storageAndSync: 'Cloud sync, CRM Kanban & audit trail',
    highlights: [
      'Everything in Starter with priority AI throughput',
      'Kanban & table CRM pipeline with deal briefings',
      'AI-generated Google Forms intake questions',
      'Append-only executive decision & activity log',
    ],
  },
  {
    id: 'enterprise',
    name: 'Enterprise',
    audience: 'For sovereign & institutional operations',
    monthlyPriceUsd: null,
    annualPriceUsd: null,
    seatsIncluded: 'Up to 5,000 seats',
    automationsLimit: 'Unlimited rules',
    formsLimit: 'Unlimited Google Forms',
    aiQuota: 'Custom dedicated allocation',
    storageAndSync: 'Dedicated database rules & governance',
    highlights: [
      'Everything in Growth with custom compliance controls',
      'Organization slug, seat quotas & policy review',
      'Dedicated data export portability (JSON / CSV / HTML)',
      'Priority onboarding & architecture advisory',
    ],
  },
];

export function computePlanPriceDisplay(
  plan: SaaSPlanSpec,
  cycle: BillingCycle
): { amountLabel: string; cadenceLabel: string; annualSavingsPct: number } {
  if (plan.monthlyPriceUsd === null || plan.annualPriceUsd === null) {
    return { amountLabel: 'Custom', cadenceLabel: 'Annual agreement', annualSavingsPct: 0 };
  }
  const price = cycle === 'annual' ? plan.annualPriceUsd : plan.monthlyPriceUsd;
  const savings = Math.round(
    ((plan.monthlyPriceUsd - plan.annualPriceUsd) / plan.monthlyPriceUsd) * 100
  );
  return {
    amountLabel: `$${price}`,
    cadenceLabel: cycle === 'annual' ? 'per month, billed annually' : 'per month, billed monthly',
    annualSavingsPct: savings,
  };
}

export function sanitizeOrgSlug(raw: string): string {
  const cleaned = raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 80);
  return cleaned || 'meridian-org';
}

/**
 * Neutralizes spreadsheet formula injection (CSV cells starting with =, +, -, @, tab, CR)
 * and applies standard RFC 4180 quoting.
 */
export function escapeCsvCell(value: unknown): string {
  let text = String(value ?? '');
  if (/^[=+\-@\t\r]/.test(text)) {
    text = `'${text}`;
  }
  if (/[",\n\r]/.test(text)) {
    text = `"${text.replaceAll('"', '""')}"`;
  }
  return text;
}

export function buildPortfolioCsv(
  ventures: ReadonlyArray<{
    number: number;
    title: string;
    division: string;
    tamBillions: number;
    allocatedMillions: number;
    convictionScore: number;
    status: string;
    summary: string;
  }>
): string {
  const header = ['Number', 'Title', 'Division', 'TAM ($B)', 'Allocated ($M)', 'Conviction (%)', 'Stage', 'Summary']
    .map(escapeCsvCell)
    .join(',');
  const rows = ventures.map((v) =>
    [
      v.number,
      v.title,
      v.division,
      v.tamBillions,
      v.allocatedMillions,
      v.convictionScore,
      v.status,
      v.summary,
    ]
      .map(escapeCsvCell)
      .join(',')
  );
  return [header, ...rows].join('\n');
}

export function buildDealsCsv(
  deals: ReadonlyArray<{
    company: string;
    contactName: string;
    ventureNumber: number;
    stage: string;
    valueMillions: number;
    notes: string;
  }>
): string {
  const header = ['Company', 'Contact', 'Venture #', 'Stage', 'Value ($M)', 'Notes']
    .map(escapeCsvCell)
    .join(',');
  const rows = deals.map((d) =>
    [d.company, d.contactName, d.ventureNumber, d.stage, d.valueMillions, d.notes]
      .map(escapeCsvCell)
      .join(',')
  );
  return [header, ...rows].join('\n');
}

export interface StageBucket {
  stage: 'research' | 'building' | 'scaling' | 'active';
  label: string;
  count: number;
  allocatedMillions: number;
  sharePct: number;
}

export function computeStageBreakdown(
  ventures: ReadonlyArray<{ status: 'research' | 'building' | 'scaling' | 'active'; allocatedMillions: number }>
): StageBucket[] {
  const order: Array<{ stage: StageBucket['stage']; label: string }> = [
    { stage: 'research', label: 'Research' },
    { stage: 'building', label: 'Building' },
    { stage: 'scaling', label: 'Scaling' },
    { stage: 'active', label: 'Active' },
  ];
  const totalCount = ventures.length || 1;
  return order.map(({ stage, label }) => {
    const items = ventures.filter((v) => v.status === stage);
    return {
      stage,
      label,
      count: items.length,
      allocatedMillions: items.reduce((s, i) => s + i.allocatedMillions, 0),
      sharePct: Math.round((items.length / totalCount) * 1000) / 10,
    };
  });
}

export interface GraphNodePosition {
  number: number;
  x: number;
  y: number;
  divisionIndex: number;
}

/**
 * Deterministic radial division-clustered layout for all 67 ventures inside a 960x560 SVG viewBox.
 * Pure math with zero DOM or randomization jitter.
 */
export function computeSynergyGraphLayout(
  ventures: ReadonlyArray<{ number: number; divisionId: string }>,
  divisionOrder: readonly string[],
  width = 960,
  height = 560
): GraphNodePosition[] {
  const cx = width / 2;
  const cy = height / 2;
  const clusterOrbitX = width * 0.31;
  const clusterOrbitY = height * 0.31;
  const positions: GraphNodePosition[] = [];

  divisionOrder.forEach((divId, divIdx) => {
    const group = ventures.filter((v) => v.divisionId === divId);
    const angle = (divIdx / divisionOrder.length) * Math.PI * 2 - Math.PI / 2;
    const gcx = cx + Math.cos(angle) * clusterOrbitX;
    const gcy = cy + Math.sin(angle) * clusterOrbitY;
    const innerR = group.length > 14 ? 76 : group.length > 10 ? 60 : 48;

    group.forEach((v, i) => {
      const subAngle = (i / Math.max(1, group.length)) * Math.PI * 2 + divIdx * 0.35;
      const ringScale = group.length > 14 && i % 2 === 1 ? 0.62 : 1;
      positions.push({
        number: v.number,
        x: Math.round((gcx + Math.cos(subAngle) * innerR * ringScale) * 10) / 10,
        y: Math.round((gcy + Math.sin(subAngle) * innerR * ringScale) * 10) / 10,
        divisionIndex: divIdx,
      });
    });
  });

  return positions;
}

export function validateAutomationInput(input: {
  name: string;
  actionPrompt: string;
  ventureNumber: number;
}): { ok: true } | { ok: false; error: string } {
  const cleanName = input.name.trim();
  const cleanPrompt = input.actionPrompt.trim();
  if (cleanName.length < 2 || cleanName.length > 160) {
    return { ok: false, error: 'Automation name must be between 2 and 160 characters.' };
  }
  if (cleanPrompt.length < 5 || cleanPrompt.length > 1200) {
    return { ok: false, error: 'Action instruction must be between 5 and 1,200 characters.' };
  }
  if (!Number.isInteger(input.ventureNumber) || input.ventureNumber < 1 || input.ventureNumber > 67) {
    return { ok: false, error: 'Select a valid venture between #01 and #67.' };
  }
  return { ok: true };
}

export const AUTOMATION_TRIGGER_LABELS: Record<
  'deal-stage' | 'weekly-digest' | 'form-intake' | 'compliance-audit' | 'venture-memo',
  string
> = {
  'deal-stage': 'CRM deal stage advance',
  'weekly-digest': 'Weekly portfolio digest',
  'form-intake': 'New Google Form intake',
  'compliance-audit': 'AI compliance review',
  'venture-memo': 'On-demand strategy memo',
};

export interface PlanNumericCaps {
  seatsIncluded: number;
  extraSeatMonthlyUsd: number;
  extraSeatAnnualUsd: number;
  automationsMax: number | null; // null = unlimited
  formsMax: number | null;
}

export const PLAN_CAPS: Record<PlanTierId, PlanNumericCaps> = {
  starter: {
    seatsIncluded: 3,
    extraSeatMonthlyUsd: 19,
    extraSeatAnnualUsd: 15,
    automationsMax: 5,
    formsMax: 10,
  },
  growth: {
    seatsIncluded: 25,
    extraSeatMonthlyUsd: 14,
    extraSeatAnnualUsd: 11,
    automationsMax: 50,
    formsMax: null,
  },
  enterprise: {
    seatsIncluded: 5000,
    extraSeatMonthlyUsd: 0,
    extraSeatAnnualUsd: 0,
    automationsMax: null,
    formsMax: null,
  },
};

export const PROMO_CODES: Record<string, { discountPct: number; label: string }> = {
  YC20: { discountPct: 20, label: 'YC Founder Discount (20% off)' },
  LAUNCH10: { discountPct: 10, label: 'Launch Offer (10% off)' },
};

export interface CheckoutQuoteResult {
  planId: PlanTierId;
  planName: string;
  cycle: BillingCycle;
  seats: number;
  isCustom: boolean;
  baseMonthlyUsd: number;
  extraSeats: number;
  extraSeatsMonthlyUsd: number;
  subtotalPeriodUsd: number;
  annualSavingsUsd: number;
  promoApplied: { code: string; discountPct: number; label: string; amountUsd: number } | null;
  promoError: string | null;
  totalDueUsd: number;
  effectiveMonthlyUsd: number;
  periodLabel: string;
}

export function computeCheckoutQuote(input: {
  planId: PlanTierId;
  cycle: BillingCycle;
  seats: number;
  promoCode?: string;
}): CheckoutQuoteResult {
  const plan = SAAS_PLANS.find((p) => p.id === input.planId) ?? SAAS_PLANS[1];
  const caps = PLAN_CAPS[plan.id];
  const seats = Math.max(1, Math.min(5000, Math.round(Number.isFinite(input.seats) ? input.seats : 1)));
  const rawPromo = (input.promoCode ?? '').trim().toUpperCase();

  if (plan.monthlyPriceUsd === null || plan.annualPriceUsd === null) {
    return {
      planId: plan.id,
      planName: plan.name,
      cycle: input.cycle,
      seats,
      isCustom: true,
      baseMonthlyUsd: 0,
      extraSeats: 0,
      extraSeatsMonthlyUsd: 0,
      subtotalPeriodUsd: 0,
      annualSavingsUsd: 0,
      promoApplied: null,
      promoError: rawPromo && !PROMO_CODES[rawPromo] ? `Code "${rawPromo}" is not recognized.` : null,
      totalDueUsd: 0,
      effectiveMonthlyUsd: 0,
      periodLabel: 'Custom annual agreement',
    };
  }

  const months = input.cycle === 'annual' ? 12 : 1;
  const baseMonthlyUsd = input.cycle === 'annual' ? plan.annualPriceUsd : plan.monthlyPriceUsd;
  const extraSeats = Math.max(0, seats - caps.seatsIncluded);
  const extraSeatUnit = input.cycle === 'annual' ? caps.extraSeatAnnualUsd : caps.extraSeatMonthlyUsd;
  const extraSeatsMonthlyUsd = extraSeats * extraSeatUnit;

  const monthlyListTotal = plan.monthlyPriceUsd + extraSeats * caps.extraSeatMonthlyUsd;
  const periodListTotal = monthlyListTotal * months;
  const subtotalPeriodUsd = (baseMonthlyUsd + extraSeatsMonthlyUsd) * months;
  const annualSavingsUsd = input.cycle === 'annual' ? Math.max(0, periodListTotal - subtotalPeriodUsd) : 0;

  let promoApplied: CheckoutQuoteResult['promoApplied'] = null;
  let promoError: string | null = null;

  if (rawPromo) {
    const spec = PROMO_CODES[rawPromo];
    if (spec) {
      const amountUsd = Math.round((subtotalPeriodUsd * spec.discountPct) / 100);
      promoApplied = { code: rawPromo, discountPct: spec.discountPct, label: spec.label, amountUsd };
    } else {
      promoError = `Code "${rawPromo}" is not valid. Try YC20 or LAUNCH10.`;
    }
  }

  const totalDueUsd = Math.max(0, subtotalPeriodUsd - (promoApplied?.amountUsd ?? 0));
  const effectiveMonthlyUsd = Math.round((totalDueUsd / months) * 100) / 100;

  return {
    planId: plan.id,
    planName: plan.name,
    cycle: input.cycle,
    seats,
    isCustom: false,
    baseMonthlyUsd,
    extraSeats,
    extraSeatsMonthlyUsd,
    subtotalPeriodUsd,
    annualSavingsUsd,
    promoApplied,
    promoError,
    totalDueUsd,
    effectiveMonthlyUsd,
    periodLabel: input.cycle === 'annual' ? 'billed annually' : 'billed monthly',
  };
}

export interface RoiEstimate {
  hoursSavedPerMonth: number;
  hoursSavedPerYear: number;
  monthlyValueUsd: number;
  annualValueUsd: number;
  recommendedPlan: PlanTierId;
  recommendedMonthlyCostUsd: number | null;
  paybackDays: number | null;
}

export function computeRoiEstimate(input: {
  teamSize: number;
  researchHoursPerWeek: number;
  hourlyRateUsd: number;
}): RoiEstimate {
  const teamSize = Math.max(1, Math.min(500, Math.round(input.teamSize || 1)));
  const weeklyHours = Math.max(1, Math.min(40, input.researchHoursPerWeek || 1));
  const hourlyRate = Math.max(25, Math.min(500, input.hourlyRateUsd || 75));

  // Conservative 35% time recovery consolidating spreadsheets, briefs, forms & CRM
  const hoursSavedPerMonth = Math.round(teamSize * weeklyHours * 4.33 * 0.35);
  const hoursSavedPerYear = hoursSavedPerMonth * 12;
  const monthlyValueUsd = hoursSavedPerMonth * hourlyRate;
  const annualValueUsd = monthlyValueUsd * 12;

  const recommendedPlan: PlanTierId =
    teamSize <= 3 ? 'starter' : teamSize <= 25 ? 'growth' : 'enterprise';
  const planSpec = SAAS_PLANS.find((p) => p.id === recommendedPlan)!;
  const recommendedMonthlyCostUsd = planSpec.annualPriceUsd;
  const paybackDays =
    recommendedMonthlyCostUsd !== null && monthlyValueUsd > 0
      ? Math.max(1, Math.round((recommendedMonthlyCostUsd / monthlyValueUsd) * 30))
      : null;

  return {
    hoursSavedPerMonth,
    hoursSavedPerYear,
    monthlyValueUsd,
    annualValueUsd,
    recommendedPlan,
    recommendedMonthlyCostUsd,
    paybackDays,
  };
}

export interface PipelineStageMetric {
  stage: 'prospect' | 'diligence' | 'negotiation' | 'closed';
  label: string;
  count: number;
  valueMillions: number;
  shareOfPipelinePct: number;
}

export interface PipelineFunnelMetrics {
  stages: PipelineStageMetric[];
  totalDeals: number;
  totalValueMillions: number;
  weightedValueMillions: number;
  closedValueMillions: number;
  closeRatePct: number;
}

const STAGE_WEIGHTS: Record<PipelineStageMetric['stage'], number> = {
  prospect: 0.15,
  diligence: 0.4,
  negotiation: 0.75,
  closed: 1.0,
};

export function computePipelineFunnel(
  deals: ReadonlyArray<{ stage: PipelineStageMetric['stage']; valueMillions: number }>
): PipelineFunnelMetrics {
  const order: Array<{ stage: PipelineStageMetric['stage']; label: string }> = [
    { stage: 'prospect', label: 'Prospect' },
    { stage: 'diligence', label: 'Diligence' },
    { stage: 'negotiation', label: 'Negotiation' },
    { stage: 'closed', label: 'Closed' },
  ];
  const totalValueMillions = deals.reduce((s, d) => s + Math.max(0, d.valueMillions || 0), 0);
  const weightedValueMillions = Math.round(
    deals.reduce((s, d) => s + Math.max(0, d.valueMillions || 0) * STAGE_WEIGHTS[d.stage], 0) * 10
  ) / 10;
  const closedDeals = deals.filter((d) => d.stage === 'closed');
  const closedValueMillions = closedDeals.reduce((s, d) => s + Math.max(0, d.valueMillions || 0), 0);
  const closeRatePct =
    deals.length > 0 ? Math.round((closedDeals.length / deals.length) * 1000) / 10 : 0;

  const stages = order.map(({ stage, label }) => {
    const items = deals.filter((d) => d.stage === stage);
    const val = items.reduce((s, d) => s + Math.max(0, d.valueMillions || 0), 0);
    return {
      stage,
      label,
      count: items.length,
      valueMillions: Math.round(val * 10) / 10,
      shareOfPipelinePct:
        totalValueMillions > 0 ? Math.round((val / totalValueMillions) * 1000) / 10 : 0,
    };
  });

  return {
    stages,
    totalDeals: deals.length,
    totalValueMillions: Math.round(totalValueMillions * 10) / 10,
    weightedValueMillions,
    closedValueMillions: Math.round(closedValueMillions * 10) / 10,
    closeRatePct,
  };
}

export interface DemoRequestInput {
  id: string;
  fullName: string;
  workEmail: string;
  company: string;
  teamSize: string;
  useCase: string;
  createdAtIso: string;
}

export function validateDemoRequest(input: {
  fullName: string;
  workEmail: string;
  company: string;
}): { ok: true } | { ok: false; error: string } {
  const name = input.fullName.trim();
  const email = input.workEmail.trim();
  const company = input.company.trim();
  if (name.length < 2) {
    return { ok: false, error: 'Enter your full name.' };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { ok: false, error: 'Enter a valid work email address.' };
  }
  if (company.length < 2) {
    return { ok: false, error: 'Enter your company or team name.' };
  }
  return { ok: true };
}

export function buildInvoiceQuoteHtml(
  quote: CheckoutQuoteResult,
  org: { orgName: string; email?: string; paymentMethod?: string }
): string {
  const issued = new Date().toISOString().slice(0, 10);
  const safeOrg = escapeHtml(org.orgName.trim() || 'Meridian Customer');
  const safeEmail = escapeHtml(org.email?.trim() || '—');
  const safeMethod = escapeHtml(org.paymentMethod?.trim() || 'Invoice / Preview Quote');
  const quoteRef = `MRD-${issued.replaceAll('-', '')}-${quote.planId.slice(0, 3).toUpperCase()}${quote.seats}`;
  const priceLine = quote.isCustom
    ? 'Custom annual agreement'
    : `$${quote.subtotalPeriodUsd.toLocaleString('en-US')}`;
  const totalLine = quote.isCustom
    ? 'Custom Quote'
    : `$${quote.totalDueUsd.toLocaleString('en-US')}`;

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>Meridian Order Quote — ${escapeHtml(quoteRef)}</title>
<style>
  body { margin:0; font-family:system-ui,-apple-system,sans-serif; background:#F2F3ED; color:#172321; line-height:1.5; padding:40px 20px; }
  .sheet { max-width:720px; margin:0 auto; background:#FFFFFF; border:1px solid #DCE2DC; border-radius:12px; padding:40px; }
  .top { display:flex; justify-content:space-between; align-items:flex-start; gap:20px; border-bottom:1px solid #DCE2DC; padding-bottom:24px; margin-bottom:24px; }
  .brand { font-size:20px; font-weight:700; letter-spacing:-0.02em; }
  .accent { color:#24786A; }
  .muted { color:#68736F; font-size:12px; }
  .meta { display:grid; grid-template-columns:1fr 1fr; gap:16px; margin-bottom:28px; font-size:13px; }
  table { width:100%; border-collapse:collapse; margin-bottom:24px; }
  th, td { text-align:left; padding:12px 0; border-bottom:1px solid #DCE2DC; font-size:13px; }
  th { color:#68736F; font-weight:600; font-size:12px; }
  .num { text-align:right; font-family:ui-monospace,monospace; font-variant-numeric:tabular-nums; }
  .total td { font-size:16px; font-weight:700; border-bottom:none; padding-top:16px; }
  .note { background:#F2F3ED; border:1px solid #DCE2DC; border-radius:8px; padding:14px; font-size:12px; color:#43504C; }
</style>
</head>
<body>
<div class="sheet">
  <div class="top">
    <div>
      <div class="brand">Meridian</div>
      <div class="muted">Subscription Order Quote · Preview Document</div>
    </div>
    <div style="text-align:right">
      <div style="font-family:ui-monospace,monospace;font-size:13px;font-weight:600">${escapeHtml(quoteRef)}</div>
      <div class="muted">Issued ${escapeHtml(issued)}</div>
    </div>
  </div>
  <div class="meta">
    <div><div class="muted">Prepared for</div><strong>${safeOrg}</strong><div class="muted">${safeEmail}</div></div>
    <div><div class="muted">Payment Method</div><strong>${safeMethod}</strong><div class="muted">Cycle: ${escapeHtml(quote.periodLabel)}</div></div>
  </div>
  <table>
    <thead><tr><th>Line Item</th><th class="num">Qty</th><th class="num">Amount</th></tr></thead>
    <tbody>
      <tr><td>Meridian ${escapeHtml(quote.planName)} Plan (${escapeHtml(quote.periodLabel)})</td><td class="num">1</td><td class="num">${priceLine}</td></tr>
      ${quote.extraSeats > 0 ? `<tr><td>Additional team seats beyond base tier</td><td class="num">${quote.extraSeats}</td><td class="num">Included above</td></tr>` : ''}
      ${quote.annualSavingsUsd > 0 ? `<tr><td>Annual billing savings (vs. monthly)</td><td class="num">—</td><td class="num">-$${quote.annualSavingsUsd.toLocaleString('en-US')}</td></tr>` : ''}
      ${quote.promoApplied ? `<tr><td>Promo code ${escapeHtml(quote.promoApplied.code)} (${quote.promoApplied.discountPct}%)</td><td class="num">—</td><td class="num">-$${quote.promoApplied.amountUsd.toLocaleString('en-US')}</td></tr>` : ''}
      <tr class="total"><td>Estimated Total</td><td></td><td class="num accent">${totalLine}</td></tr>
    </tbody>
  </table>
  <div class="note"><strong>Preview Notice:</strong> No external payment processor is connected in this preview environment. No credit card or bank account has been charged. Use this document for internal budgeting and approval.</div>
</div>
</body>
</html>`;
}

/**
 * Allows only absolute http(s) URLs to prevent unsafe schemes such as javascript: or data:.
 */
export function safeExternalUrl(raw: string | null | undefined): string | null {
  const trimmed = (raw ?? '').trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Maps common Firebase Auth error codes into clear, actionable plain-English guidance.
 */
export function formatAuthError(error: unknown, hostname?: string): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code ?? '')
      : '';
  const msg = error instanceof Error ? error.message : String(error ?? '');
  const combined = `${code} ${msg}`;

  if (combined.includes('auth/unauthorized-domain')) {
    const hostLabel = hostname ? ` (${hostname})` : '';
    return `This domain${hostLabel} is not yet allowlisted in Firebase Authentication. Add it under Authentication → Settings → Authorized domains in the Firebase Console.`;
  }
  if (combined.includes('auth/operation-not-allowed')) {
    return 'This sign-in method is not enabled in Firebase Authentication yet. Enable Email/Password and Google under Authentication → Sign-in method in the Firebase Console.';
  }
  if (
    combined.includes('auth/invalid-credential') ||
    combined.includes('auth/wrong-password') ||
    combined.includes('auth/user-not-found')
  ) {
    return 'Email or password was not recognized. Check your details or use Forgot password to reset access.';
  }
  if (combined.includes('auth/email-already-in-use')) {
    return 'An account already exists with this email address. Switch to Sign in or reset your password.';
  }
  if (combined.includes('auth/weak-password')) {
    return 'Choose a stronger password with at least 8 characters including letters and numbers.';
  }
  if (combined.includes('auth/invalid-email')) {
    return 'Enter a valid email address to continue.';
  }
  if (combined.includes('auth/too-many-requests')) {
    return 'Too many attempts in a short window. Please wait a few minutes and try again, or reset your password.';
  }
  if (combined.includes('auth/user-disabled')) {
    return 'This account has been disabled. Contact the workspace administrator for assistance.';
  }
  if (combined.includes('auth/requires-recent-login')) {
    return 'For your security, please sign out and sign back in right before deleting your account or changing sensitive credentials.';
  }
  if (combined.includes('auth/popup-blocked')) {
    return 'Your browser blocked the Google sign-in pop-up. Allow pop-ups for this site and click Sign in again.';
  }
  if (combined.includes('auth/popup-closed-by-user')) {
    return 'The Google sign-in window was closed before completing. Click Sign in to try again.';
  }
  if (combined.includes('auth/cancelled-popup-request')) {
    return 'Another sign-in window was already open. Complete that window or click Sign in again.';
  }
  if (combined.includes('auth/network-request-failed')) {
    return 'Network error reaching authentication services. Check your connection and try again.';
  }
  if (combined.includes('auth/access-denied') || combined.includes('access_denied')) {
    return 'Access was not granted for the requested permissions. Try signing in again and confirming the prompt.';
  }
  return 'Could not complete authentication. Check your details and connection, then try again.';
}

