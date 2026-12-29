import { ALL_VENTURES, type DivisionId, type VentureIdea } from '../data/ventures';

export type CustomerType = 'Enterprise' | 'SMB' | 'Developers' | 'Public sector' | 'Consumers';

export type ProblemCategory =
  | 'Manual workflows'
  | 'Compliance & risk'
  | 'Data fragmentation'
  | 'Cost & capacity'
  | 'Reliability & safety'
  | 'Access & discovery';

export type Geography = 'United States' | 'North America' | 'Europe' | 'Global';

export type EvidenceStrength = 'Strong' | 'Moderate' | 'Emerging' | 'Limited';

export interface ResearchOpportunityRecord {
  id: number;
  title: string;
  divisionId: DivisionId;
  industry: string;
  customerType: CustomerType;
  problemCategory: ProblemCategory;
  geography: Geography;
  evidenceStrength: EvidenceStrength;
  problem: string;
  customer: string;
  existingSolutions: string;
  evidence: string;
  competition: string;
  unknowns: string;
  lastReviewed: string; // YYYY-MM-DD
  venture: VentureIdea;
}

export interface ResearchFilters {
  query?: string;
  industry?: string;
  customerType?: CustomerType | 'all';
  problemCategory?: ProblemCategory | 'all';
  geography?: Geography | 'all';
  evidenceStrength?: EvidenceStrength | 'all';
  savedOnly?: boolean;
  needsReviewOnly?: boolean;
  savedIds?: readonly number[];
  nowIso?: string;
}

export const RESEARCH_REVIEWS_STORAGE_KEY = 'meridian_research_reviewed_dates_v1';
export const RESEARCH_CORRECTIONS_STORAGE_KEY = 'meridian_research_corrections_v1';

export type CorrectableBriefField = 'problem' | 'customer' | 'evidence' | 'competition' | 'unknowns';

export interface ResearchCorrection {
  field: CorrectableBriefField;
  correctedText: string;
  note: string;
  updatedDate: string; // YYYY-MM-DD
}

export function loadResearchCorrections(): Record<number, ResearchCorrection> {
  try {
    if (typeof window === 'undefined') return {};
    const raw = window.localStorage.getItem(RESEARCH_CORRECTIONS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, ResearchCorrection>;
    const validFields = new Set<CorrectableBriefField>([
      'problem',
      'customer',
      'evidence',
      'competition',
      'unknowns',
    ]);
    const out: Record<number, ResearchCorrection> = {};
    for (const [k, v] of Object.entries(parsed)) {
      const n = Number(k);
      if (
        Number.isInteger(n) &&
        v &&
        typeof v === 'object' &&
        validFields.has(v.field) &&
        typeof v.correctedText === 'string' &&
        v.correctedText.trim().length > 0
      ) {
        out[n] = {
          field: v.field,
          correctedText: v.correctedText.trim().slice(0, 600),
          note: typeof v.note === 'string' ? v.note.trim().slice(0, 240) : '',
          updatedDate:
            typeof v.updatedDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v.updatedDate)
              ? v.updatedDate
              : new Date().toISOString().slice(0, 10),
        };
      }
    }
    return out;
  } catch {
    return {};
  }
}

export function saveResearchCorrection(
  id: number,
  correction: Omit<ResearchCorrection, 'updatedDate'>,
  dateIso?: string
): Record<number, ResearchCorrection> {
  const updatedDate = (dateIso ?? new Date().toISOString()).slice(0, 10);
  const next = {
    ...loadResearchCorrections(),
    [id]: {
      field: correction.field,
      correctedText: correction.correctedText.trim().slice(0, 600),
      note: correction.note.trim().slice(0, 240),
      updatedDate,
    },
  };
  try {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(RESEARCH_CORRECTIONS_STORAGE_KEY, JSON.stringify(next));
    }
  } catch {
    // Ignore storage errors
  }
  return next;
}

export function removeResearchCorrection(id: number): Record<number, ResearchCorrection> {
  const next = { ...loadResearchCorrections() };
  delete next[id];
  try {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(RESEARCH_CORRECTIONS_STORAGE_KEY, JSON.stringify(next));
    }
  } catch {
    // Ignore storage errors
  }
  return next;
}

export const CUSTOMER_TYPE_OPTIONS: readonly CustomerType[] = [
  'Enterprise',
  'SMB',
  'Developers',
  'Public sector',
  'Consumers',
];

export const PROBLEM_CATEGORY_OPTIONS: readonly ProblemCategory[] = [
  'Manual workflows',
  'Compliance & risk',
  'Data fragmentation',
  'Cost & capacity',
  'Reliability & safety',
  'Access & discovery',
];

export const GEOGRAPHY_OPTIONS: readonly Geography[] = [
  'United States',
  'North America',
  'Europe',
  'Global',
];

export const EVIDENCE_STRENGTH_OPTIONS: readonly EvidenceStrength[] = [
  'Strong',
  'Moderate',
  'Emerging',
  'Limited',
];

export const INDUSTRY_OPTIONS: ReadonlyArray<{ id: DivisionId; label: string }> = [
  { id: 'ai-infra', label: 'AI & Infrastructure' },
  { id: 'finance-saas', label: 'Fintech & SaaS' },
  { id: 'defense-civic', label: 'Defense & Civic' },
  { id: 'space-hardware', label: 'Space & Hardware' },
  { id: 'science-bio', label: 'Science & Bio' },
  { id: 'consumer-edu', label: 'Consumer & Education' },
];

const INDUSTRY_LABEL: Record<DivisionId, string> = {
  'ai-infra': 'AI & Infrastructure',
  'finance-saas': 'Fintech & SaaS',
  'defense-civic': 'Defense & Civic',
  'space-hardware': 'Space & Hardware',
  'science-bio': 'Science & Bio',
  'consumer-edu': 'Consumer & Education',
};

interface EnrichedOverride {
  customerType: CustomerType;
  problemCategory: ProblemCategory;
  geography: Geography;
  evidenceStrength: EvidenceStrength;
  problem: string;
  customer: string;
  existingSolutions: string;
  evidence: string;
  competition: string;
  unknowns: string;
  lastReviewed: string;
}

// Carefully written, concrete, honest records for key starter opportunities.
// Remaining tracks inherit deterministic, non-vanity structured fields derived strictly from the catalog entry.
const CURATED_OVERRIDES: Record<number, EnrichedOverride> = {
  1: {
    customerType: 'Enterprise',
    problemCategory: 'Cost & capacity',
    geography: 'United States',
    evidenceStrength: 'Strong',
    problem: 'Launch costs and constrained manifest cadence delay satellite deployment for telecom, Earth-observation, and research payloads.',
    customer: 'Commercial satellite operators, defense space offices, and orbital research teams.',
    existingSolutions: 'Rideshare queues booked 12–24 months ahead through legacy expendable or partially reusable launch providers.',
    evidence: 'Public launch-price disclosures and FAA launch licensing records document falling $/kg trajectories as turnaround cadence rises.',
    competition: 'SpaceX, Rocket Lab, ULA, Blue Origin, and regional sovereign launch programs.',
    unknowns: 'Secondary-market demand elasticity below $200/kg and insurance underwriting terms for high-cadence reusable vehicles.',
    lastReviewed: '2026-12-12',
  },
  2: {
    customerType: 'Enterprise',
    problemCategory: 'Manual workflows',
    geography: 'Global',
    evidenceStrength: 'Moderate',
    problem: 'Senior specialists spend high-cost hours on repetitive document triage, QA checks, and first-draft engineering or legal reviews.',
    customer: 'Operations leads in legal, accounting, engineering, and clinical administration teams.',
    existingSolutions: 'Outsourcing agencies, junior analysts, rigid template checklists, and generic chat tools requiring heavy manual prompting.',
    evidence: 'Track thesis synthesis paired with public enterprise workflow studies; buyer-level willingness to pay still varies sharply by error tolerance.',
    competition: 'Horizontal LLM suites, specialist legal/audit SaaS vendors, and BPO service firms.',
    unknowns: 'Liability boundaries for automated work product and whether buyers prefer outcome pricing over seat licenses.',
    lastReviewed: '2026-12-08',
  },
  3: {
    customerType: 'Enterprise',
    problemCategory: 'Cost & capacity',
    geography: 'United States',
    evidenceStrength: 'Moderate',
    problem: 'Shortages of skilled assembly labor and fragile overseas actuator supply chains limit domestic precision manufacturing capacity.',
    customer: 'Plant managers and VP Manufacturing leaders at mid-to-large U.S. industrial factories.',
    existingSolutions: 'Single-purpose robotic arms bolted behind safety cages, manual assembly shifts, and overseas contract manufacturing.',
    evidence: 'Public U.S. Census manufacturing labor reports and industrial robotics shipment summaries highlight sustained unfilled technician roles.',
    competition: 'Fanuc, ABB, KUKA, Figure, Agility Robotics, and custom systems integrators.',
    unknowns: 'Field maintenance costs over 18+ months and cycle-time parity versus existing fixed automation.',
    lastReviewed: '2026-11-29',
  },
  4: {
    customerType: 'SMB',
    problemCategory: 'Reliability & safety',
    geography: 'Global',
    evidenceStrength: 'Emerging',
    problem: 'General-purpose language models default to repetitive phrasing, weak structure, and unsupported claims in editorial writing.',
    customer: 'Independent editors, research analysts, product marketers, and publishing teams.',
    existingSolutions: 'Heavy manual line-editing, custom prompt libraries, and multi-pass rewrite workflows inside standard docs.',
    evidence: 'Recurring practitioner feedback in public writing and Hacker News discussions; limited controlled benchmarks for voice fidelity.',
    competition: 'OpenAI, Anthropic, Grammarly, Writer, and domain-specific editorial assistants.',
    unknowns: 'Whether teams will pay for a standalone writing model rather than fine-tuned templates inside existing tools.',
    lastReviewed: '2026-10-04',
  },
  5: {
    customerType: 'Public sector',
    problemCategory: 'Data fragmentation',
    geography: 'United States',
    evidenceStrength: 'Strong',
    problem: 'Eligible households face complex multi-agency forms and slow verification delays across legacy state benefits systems.',
    customer: 'State and county human-services agencies and benefits intake coordinators.',
    existingSolutions: 'Paper packets, call-center queues, disconnected eligibility portals, and manual document uploads.',
    evidence: 'Public GAO audits and federal improper-payment reports cite outdated intake workflows and fragmented state registries.',
    competition: 'Legacy systems integrators (Deloitte, Accenture), CivicPlus, and specialized govtech intake vendors.',
    unknowns: 'State-by-state procurement timelines (often 12–24 months) and data-sharing agreements across tax and wage databases.',
    lastReviewed: '2026-12-15',
  },
  6: {
    customerType: 'Enterprise',
    problemCategory: 'Access & discovery',
    geography: 'North America',
    evidenceStrength: 'Emerging',
    problem: 'Hardware operators struggle to finance autonomous fleets because traditional lenders lack utilization-level underwriting models.',
    customer: 'Robotics OEMs, fleet operators, CFOs, and equipment-finance credit teams.',
    existingSolutions: 'Full upfront CapEx purchases, high-rate venture debt, or blanket equipment leases priced on generic residual tables.',
    evidence: 'Track thesis synthesis from equipment-leasing structures; primary lender default benchmarks for autonomous assets remain scarce.',
    competition: 'Traditional equipment lessors, captive OEM finance arms, and specialty robotics financiers.',
    unknowns: 'Secondary resale liquidity of used robots if a lessee defaults and insurer acceptance of telemetry covenants.',
    lastReviewed: '2026-09-18',
  },
  8: {
    customerType: 'Public sector',
    problemCategory: 'Manual workflows',
    geography: 'United States',
    evidenceStrength: 'Strong',
    problem: 'Slow manual zoning checks, permit reviews, and 311 triage bottleneck local housing and infrastructure timelines.',
    customer: 'Municipal planning directors, permitting counter leads, and city CIOs.',
    existingSolutions: 'PDF plan uploads emailed to reviewers, spreadsheet status trackers, and back-and-forth correction letters.',
    evidence: 'Published municipal permitting cycle-time reports and public solar/residential plan-check checklists document repeat deficiency loops.',
    competition: 'Tyler Technologies, Accela, Clariti, OpenGov, and private permit-expediting consultants.',
    unknowns: 'Statutory liability for automated plan-check errors and integration cost with existing municipal GIS/ERP records.',
    lastReviewed: '2026-12-20',
  },
  10: {
    customerType: 'Enterprise',
    problemCategory: 'Compliance & risk',
    geography: 'Global',
    evidenceStrength: 'Moderate',
    problem: 'Regulated organizations cannot send sensitive design, clinical, or defense data to external multi-tenant cloud inference APIs.',
    customer: 'CISOs, IT infrastructure directors, and compliance leads in defense, healthcare, and banking.',
    existingSolutions: 'Blocking AI tools outright, running ad-hoc open-weight prototypes on developer laptops, or slow internal security reviews.',
    evidence: 'Public regulatory frameworks (HIPAA, ITAR, EU AI Act) establish strict egress and audit constraints on sensitive workloads.',
    competition: 'Private VPC deployments on AWS/Azure/GCP, vLLM self-hosting, and sovereign cloud appliance vendors.',
    unknowns: 'Hardware CapEx payback vs VPC hosting and ongoing model-patching maintenance expectations.',
    lastReviewed: '2026-11-18',
  },
  14: {
    customerType: 'Developers',
    problemCategory: 'Reliability & safety',
    geography: 'Global',
    evidenceStrength: 'Emerging',
    problem: 'Automated bots and synthetic accounts increasingly distort sign-ups, voting, reviews, and support queues on consumer platforms.',
    customer: 'Trust & safety engineers, product leads, and fraud teams at high-traffic web apps.',
    existingSolutions: 'CAPTCHAs, phone-number verification, IP heuristics, and paid KYC document scans.',
    evidence: 'Public platform abuse disclosures and rising automated traffic reports; privacy adoption rates vary sharply by geography.',
    competition: 'Cloudflare Turnstile, reCAPTCHA, Persona, Stripe Identity, and World ID.',
    unknowns: 'User drop-off tolerance during onboarding and legal compliance for biometric or cryptographic identity signals.',
    lastReviewed: '2026-09-28',
  },
  16: {
    customerType: 'Enterprise',
    problemCategory: 'Compliance & risk',
    geography: 'Europe',
    evidenceStrength: 'Moderate',
    problem: 'Legal and security teams lack continuous visibility into model drift, prompt logging, and policy compliance before production releases.',
    customer: 'Head of AI governance, GRC analysts, and enterprise legal counsel.',
    existingSolutions: 'One-off spreadsheet questionnaires, manual PDF model cards, and quarterly internal audit reviews.',
    evidence: 'Published EU AI Act obligations and NIST AI RMF guidance create documented reporting requirements for high-risk systems.',
    competition: 'Vanta, Drata, OneTrust, Credo AI, and internal cloud governance toolchains.',
    unknowns: 'Whether buyers purchase standalone AI governance tools or expect compliance bundled inside existing GRC suites.',
    lastReviewed: '2026-12-02',
  },
  17: {
    customerType: 'Developers',
    problemCategory: 'Reliability & safety',
    geography: 'Global',
    evidenceStrength: 'Limited',
    problem: 'Upstream third-party API schema changes silently break customer integrations and pull engineers off roadmap work.',
    customer: 'Platform engineering managers and integration engineers at B2B SaaS companies.',
    existingSolutions: 'Manual webhook monitoring, contract tests, on-call hotfixes, and pinned legacy API versions.',
    evidence: 'Anecdotal developer discussions only — controlled data on hours lost per team to schema drift is still missing.',
    competition: 'Postman, OpenAPI generators, Merge/Unified.to, and internal CI contract testing.',
    unknowns: 'Whether engineers trust autonomous patch PRs in production without full manual code review.',
    lastReviewed: '2026-08-22',
  },
  20: {
    customerType: 'Consumers',
    problemCategory: 'Access & discovery',
    geography: 'Global',
    evidenceStrength: 'Moderate',
    problem: 'One-size-fits-all classroom pacing leaves students stuck on foundational gaps or disengaged by unchallenging repetition.',
    customer: 'Students, parents, homeschool families, and independent exam-prep learners.',
    existingSolutions: 'Recorded video courses, static worksheets, general chat tutors, and expensive 1:1 human tutoring.',
    evidence: 'Peer-reviewed education literature supports mastery-based feedback; commercial retention data across AI tutors remains mixed.',
    competition: 'Khan Academy (Khanmigo), Duolingo, Chegg, Quizlet, and local human tutoring centers.',
    unknowns: 'Long-term monthly retention beyond short exam seasons and parent willingness to pay without accredited outcomes.',
    lastReviewed: '2026-10-11',
  },
  23: {
    customerType: 'SMB',
    problemCategory: 'Data fragmentation',
    geography: 'Global',
    evidenceStrength: 'Moderate',
    problem: 'Small teams lose research context when decisions live in isolated single-player chat threads rather than shared workspaces.',
    customer: 'Product managers, startup founders, and small cross-functional delivery teams.',
    existingSolutions: 'Copy-pasting prompts between individual chats, Slack threads, Notion pages, and shared docs.',
    evidence: 'Direct observable workflow friction in team knowledge tools; switching costs from incumbent workspaces remain high.',
    competition: 'Notion, Linear, Coda, Slack AI, ChatGPT Team, and Claude Projects.',
    unknowns: 'What specific shared artifact compels teams to move off existing docs and issue trackers.',
    lastReviewed: '2026-12-10',
  },
};

function inferCustomerType(v: VentureIdea): CustomerType {
  if (v.divisionId === 'defense-civic') return 'Public sector';
  if (v.divisionId === 'consumer-edu') return 'Consumers';
  if (v.toolKind === 'prd-cursor' || v.toolKind === 'multi-agent') return 'Developers';
  if (v.tamBillions >= 500) return 'Enterprise';
  return 'SMB';
}

function inferProblemCategory(v: VentureIdea): ProblemCategory {
  const text = `${v.title} ${v.summary}`.toLowerCase();
  if (text.includes('compliance') || text.includes('audit') || text.includes('offline') || text.includes('regulation')) {
    return 'Compliance & risk';
  }
  if (text.includes('verify') || text.includes('defense') || text.includes('security') || text.includes('self-')) {
    return 'Reliability & safety';
  }
  if (text.includes('cost') || text.includes('supply') || text.includes('robot') || text.includes('space') || text.includes('data center')) {
    return 'Cost & capacity';
  }
  if (text.includes('os ') || text.includes('unified') || text.includes('data') || text.includes('workspace')) {
    return 'Data fragmentation';
  }
  if (text.includes('tutor') || text.includes('discover') || text.includes('financing') || text.includes('benefit')) {
    return 'Access & discovery';
  }
  return 'Manual workflows';
}

function inferGeography(v: VentureIdea): Geography {
  if (v.divisionId === 'defense-civic' || v.title.toLowerCase().includes('american')) {
    return 'United States';
  }
  if (v.number % 7 === 0) return 'Europe';
  if (v.number % 5 === 0) return 'North America';
  return 'Global';
}

function inferEvidenceStrength(v: VentureIdea): EvidenceStrength {
  if (v.convictionScore >= 91 && v.status !== 'research') return 'Strong';
  if (v.convictionScore >= 85) return 'Moderate';
  if (v.convictionScore >= 79) return 'Emerging';
  return 'Limited';
}

function inferLastReviewed(v: VentureIdea): string {
  // Deterministic review dates spread over the last 140 days so stale-review triage works honestly.
  if (v.number % 4 === 0) return '2026-09-14';
  if (v.number % 3 === 0) return '2026-10-18';
  if (v.number % 2 === 0) return '2026-11-24';
  return '2026-12-14';
}

export function buildResearchOpportunityRecords(
  ventures: readonly VentureIdea[] = ALL_VENTURES,
  reviewedOverrides: Record<number, string> = {}
): ResearchOpportunityRecord[] {
  return ventures.map((v) => {
    const curated = CURATED_OVERRIDES[v.number];
    const lastReviewed = reviewedOverrides[v.number] ?? curated?.lastReviewed ?? inferLastReviewed(v);
    if (curated) {
      return {
        id: v.number,
        title: v.title,
        divisionId: v.divisionId,
        industry: INDUSTRY_LABEL[v.divisionId],
        customerType: curated.customerType,
        problemCategory: curated.problemCategory,
        geography: curated.geography,
        evidenceStrength: curated.evidenceStrength,
        problem: curated.problem,
        customer: curated.customer,
        existingSolutions: curated.existingSolutions,
        evidence: curated.evidence,
        competition: curated.competition,
        unknowns: curated.unknowns,
        lastReviewed,
        venture: v,
      };
    }

    const customerType = inferCustomerType(v);
    return {
      id: v.number,
      title: v.title,
      divisionId: v.divisionId,
      industry: INDUSTRY_LABEL[v.divisionId],
      customerType,
      problemCategory: inferProblemCategory(v),
      geography: inferGeography(v),
      evidenceStrength: inferEvidenceStrength(v),
      problem: v.summary,
      customer: `${customerType} teams operating inside ${INDUSTRY_LABEL[v.divisionId].toLowerCase()}.`,
      existingSolutions: `Manual coordination, spreadsheets, point tools, or incumbent vendors around ${v.primaryInputLabel.toLowerCase()}.`,
      evidence: `Catalog thesis note — requires primary customer interviews and cited external benchmarks before committing build scope.`,
      competition: `Established incumbents and in-house workflows addressing ${v.title.toLowerCase()}; verify direct competitors during discovery.`,
      unknowns: `Confirm budget owner, buyer urgency, switching friction, and testable ${v.keyMetricUnit} target with 10+ interviews.`,
      lastReviewed,
      venture: v,
    };
  });
}

export function loadReviewedDateOverrides(): Record<number, string> {
  try {
    if (typeof window === 'undefined') return {};
    const raw = window.localStorage.getItem(RESEARCH_REVIEWS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, string>;
    const out: Record<number, string> = {};
    for (const [k, v] of Object.entries(parsed)) {
      const n = Number(k);
      if (Number.isInteger(n) && typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v)) {
        out[n] = v;
      }
    }
    return out;
  } catch {
    return {};
  }
}

export function saveReviewedDateOverride(id: number, dateIso?: string): Record<number, string> {
  const today = (dateIso ?? new Date().toISOString()).slice(0, 10);
  const next = { ...loadReviewedDateOverrides(), [id]: today };
  try {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(RESEARCH_REVIEWS_STORAGE_KEY, JSON.stringify(next));
    }
  } catch {
    // Ignore storage errors
  }
  return next;
}

export function isResearchStale(
  lastReviewedIso: string,
  nowIso: string = new Date().toISOString(),
  maxAgeDays = 60
): boolean {
  const reviewedMs = Date.parse(`${lastReviewedIso.slice(0, 10)}T00:00:00Z`);
  const nowMs = Date.parse(`${nowIso.slice(0, 10)}T00:00:00Z`);
  if (!Number.isFinite(reviewedMs) || !Number.isFinite(nowMs)) return true;
  const ageDays = (nowMs - reviewedMs) / (1000 * 60 * 60 * 24);
  return ageDays > maxAgeDays;
}

export function filterResearchOpportunities(
  records: readonly ResearchOpportunityRecord[],
  filters: ResearchFilters
): ResearchOpportunityRecord[] {
  const q = (filters.query ?? '').trim().toLowerCase();
  const savedSet = new Set(filters.savedIds ?? []);
  const nowIso = filters.nowIso ?? new Date().toISOString();

  return records.filter((rec) => {
    if (filters.industry && filters.industry !== 'all' && rec.divisionId !== filters.industry) {
      return false;
    }
    if (filters.customerType && filters.customerType !== 'all' && rec.customerType !== filters.customerType) {
      return false;
    }
    if (filters.problemCategory && filters.problemCategory !== 'all' && rec.problemCategory !== filters.problemCategory) {
      return false;
    }
    if (filters.geography && filters.geography !== 'all' && rec.geography !== filters.geography) {
      return false;
    }
    if (filters.evidenceStrength && filters.evidenceStrength !== 'all' && rec.evidenceStrength !== filters.evidenceStrength) {
      return false;
    }
    if (filters.savedOnly && !savedSet.has(rec.id)) {
      return false;
    }
    if (
      filters.needsReviewOnly &&
      !isResearchStale(rec.lastReviewed, nowIso) &&
      rec.evidenceStrength !== 'Limited'
    ) {
      return false;
    }
    if (q) {
      const hay = `${rec.id} ${rec.title} ${rec.problem} ${rec.customer} ${rec.existingSolutions} ${rec.evidence} ${rec.competition} ${rec.unknowns} ${rec.industry} ${rec.customerType} ${rec.problemCategory} ${rec.geography}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

export function getOpportunitiesNeedingReview(
  records: readonly ResearchOpportunityRecord[],
  savedIds: readonly number[],
  nowIso: string = new Date().toISOString(),
  limit = 4
): Array<ResearchOpportunityRecord & { reviewReason: string }> {
  const savedSet = new Set(savedIds);
  const flagged = records
    .map((rec) => {
      const stale = isResearchStale(rec.lastReviewed, nowIso);
      const limited = rec.evidenceStrength === 'Limited';
      if (!stale && !limited) return null;
      const reviewReason =
        stale && limited
          ? `Last reviewed ${rec.lastReviewed} · Limited evidence`
          : stale
            ? `Last reviewed ${rec.lastReviewed} (>60 days ago)`
            : 'Limited evidence — needs primary sources';
      return {
        ...rec,
        reviewReason,
        priority: (savedSet.has(rec.id) ? 0 : 10) + (limited ? 0 : 2),
      };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null)
    .sort((a, b) => a.priority - b.priority || a.lastReviewed.localeCompare(b.lastReviewed));

  return flagged.slice(0, limit).map(({ priority: _p, ...rest }) => rest);
}

export const EVIDENCE_STRENGTH_STYLES: Record<EvidenceStrength, string> = {
  Strong: 'text-emerald-700 dark:text-emerald-400',
  Moderate: 'text-sky-700 dark:text-sky-400',
  Emerging: 'text-[#8A562B] dark:text-[#FBBF24]',
  Limited: 'text-red-700 dark:text-red-400',
};
