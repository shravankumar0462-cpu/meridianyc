import { ALL_VENTURES } from '../data/ventures';
import {
  buildResearchOpportunityRecords,
  type ResearchOpportunityRecord,
} from './researchLibrary';
import {
  EPISTEMIC_KIND_META,
  evaluateSourceFreshness,
  inferEpistemicKindFromLegacy,
  type EpistemicKind,
  type FreshnessState,
} from './researchQuality';

export type ClaimEvidenceStatus =
  | 'verified'
  | 'partial'
  | 'assumption'
  | 'disputed'
  | 'needs-check';

export type ValidationSectionId =
  | 'problem'
  | 'market'
  | 'competitors'
  | 'discovery'
  | 'wtp'
  | 'risks'
  | 'experiments'
  | 'decision';

export interface ResearchClaim {
  id: string;
  text: string;
  source: string;
  date: string; // YYYY-MM-DD (publication or retrieval date)
  status: ClaimEvidenceStatus;
  kind?: EpistemicKind;
  correctionNote?: string;
}

export interface CompetitorEntry {
  id: string;
  name: string;
  approach: string;
  strengths: string;
  weaknesses: string;
  pricingNote: string;
  source: string;
  date: string;
  status: ClaimEvidenceStatus;
  kind?: EpistemicKind;
  correctionNote?: string;
}

export interface DiscoveryQuestion {
  id: string;
  question: string;
  testsAssumption: string;
  askedStatus: 'draft' | 'asked' | 'answered';
  notes: string;
}

export interface WtpAssumption {
  id: string;
  buyerRole: string;
  pricingModel: string;
  targetPrice: string;
  evidenceNote: string;
  source: string;
  date: string;
  status: ClaimEvidenceStatus;
  kind?: EpistemicKind;
  correctionNote?: string;
}

export type RiskCategory =
  | 'Demand'
  | 'Distribution'
  | 'Technical'
  | 'Regulatory'
  | 'Unit economics';

export type RiskSeverity = 'High' | 'Medium' | 'Low';
export type RiskResolutionStatus = 'open' | 'testing' | 'resolved' | 'accepted';

export interface RiskItem {
  id: string;
  description: string;
  category: RiskCategory;
  severity: RiskSeverity;
  mitigation: string;
  resolution: RiskResolutionStatus;
  source: string;
  date: string;
  status: ClaimEvidenceStatus;
  kind?: EpistemicKind;
  correctionNote?: string;
}

export type ExperimentStatus = 'planned' | 'running' | 'passed' | 'failed' | 'inconclusive';

export interface ExperimentItem {
  id: string;
  hypothesis: string;
  method: string;
  successMetric: string;
  sampleTarget: string;
  result: string;
  status: ExperimentStatus;
  source: string;
  date: string;
  evidenceStatus: ClaimEvidenceStatus;
  kind?: EpistemicKind;
  correctionNote?: string;
}

export type DecisionVerdict = 'undecided' | 'go' | 'narrow' | 'pause' | 'kill';

export interface ValidationDecision {
  verdict: DecisionVerdict;
  date: string;
  supportingEvidence: string;
  contradictingEvidence: string;
  nextAction: string;
  confidence: 'low' | 'medium' | 'high';
}

export interface ProblemCustomerDef {
  problemStatement: string;
  targetCustomer: string;
  buyerRole: string;
  triggerMoment: string;
  currentWorkaround: string;
  claims: ResearchClaim[];
}

export interface IdeaValidationWorkspace {
  key: string; // e.g. 'venture-23' or 'custom-...'
  ventureNumber?: number;
  title: string;
  industry: string;
  updatedAtIso: string;
  problemCustomer: ProblemCustomerDef;
  marketClaims: ResearchClaim[];
  competitors: CompetitorEntry[];
  discoveryQuestions: DiscoveryQuestion[];
  wtpAssumptions: WtpAssumption[];
  risks: RiskItem[];
  experiments: ExperimentItem[];
  decision: ValidationDecision;
}

export interface ClaimAuditSummary {
  totalClaims: number;
  verified: number;
  partial: number;
  assumption: number;
  disputed: number;
  needsCheck: number;
  missingSource: number;
  missingDate: number;
  staleSources: number;
  agingSources: number;
  byKind: Record<EpistemicKind, number>;
  sectionsComplete: number;
  totalSections: number;
  completionPercent: number;
  sectionStatus: Record<ValidationSectionId, boolean>;
  decisionWarnings: string[];
}

export const VALIDATION_WORKSPACES_STORAGE_KEY = 'meridian_validation_workspaces_v1';

export const CLAIM_STATUS_META: Record<
  ClaimEvidenceStatus,
  { label: string; badgeClass: string; shortLabel: string }
> = {
  verified: {
    label: 'Verified',
    shortLabel: 'Verified',
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/60',
  },
  partial: {
    label: 'Partially supported',
    shortLabel: 'Partial',
    badgeClass: 'bg-sky-50 text-sky-800 border-sky-200 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-800/60',
  },
  assumption: {
    label: 'Assumption',
    shortLabel: 'Assumption',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/60',
  },
  disputed: {
    label: 'Disputed',
    shortLabel: 'Disputed',
    badgeClass: 'bg-red-50 text-red-800 border-red-200 dark:bg-red-950/40 dark:text-red-300 dark:border-red-800/60',
  },
  'needs-check': {
    label: 'Needs verification',
    shortLabel: 'Needs check',
    badgeClass: 'bg-[#EAECE5] text-[#364440] border-[#C6CFC7] dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700',
  },
};

export const CLAIM_STATUS_OPTIONS: ReadonlyArray<ClaimEvidenceStatus> = [
  'verified',
  'partial',
  'assumption',
  'needs-check',
  'disputed',
];

export const VALIDATION_SECTIONS: ReadonlyArray<{
  id: ValidationSectionId;
  number: string;
  label: string;
  shortLabel: string;
}> = [
  { id: 'problem', number: '01', label: 'Problem & customer definition', shortLabel: 'Problem & customer' },
  { id: 'market', number: '02', label: 'Market & demand research', shortLabel: 'Market & demand' },
  { id: 'competitors', number: '03', label: 'Competitor comparison', shortLabel: 'Competitors' },
  { id: 'discovery', number: '04', label: 'Customer discovery questions', shortLabel: 'Discovery questions' },
  { id: 'wtp', number: '05', label: 'Willingness-to-pay assumptions', shortLabel: 'Willingness to pay' },
  { id: 'risks', number: '06', label: 'Risks & unresolved questions', shortLabel: 'Risks & unknowns' },
  { id: 'experiments', number: '07', label: 'Experiments to test assumptions', shortLabel: 'Experiments' },
  { id: 'decision', number: '08', label: 'Decision based on what was learned', shortLabel: 'Decision' },
];

export const RISK_CATEGORIES: readonly RiskCategory[] = [
  'Demand',
  'Distribution',
  'Technical',
  'Regulatory',
  'Unit economics',
];

export const EXPERIMENT_STATUS_OPTIONS: ReadonlyArray<{ id: ExperimentStatus; label: string }> = [
  { id: 'planned', label: 'Planned' },
  { id: 'running', label: 'Running' },
  { id: 'passed', label: 'Passed' },
  { id: 'failed', label: 'Failed' },
  { id: 'inconclusive', label: 'Inconclusive' },
];

export const DECISION_VERDICT_OPTIONS: ReadonlyArray<{ id: DecisionVerdict; label: string }> = [
  { id: 'undecided', label: 'Undecided — gathering evidence' },
  { id: 'go', label: 'Go — proceed to scoped pilot' },
  { id: 'narrow', label: 'Narrow — tighten customer wedge' },
  { id: 'pause', label: 'Pause — revisit after new signal' },
  { id: 'kill', label: 'Stop — evidence does not support building' },
];

export function makeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 7);
  return `${prefix}-${Date.now().toString(36)}-${rand}`;
}

export function todayIsoDate(nowIso?: string): string {
  return (nowIso ?? new Date().toISOString()).slice(0, 10);
}

function mapEvidenceToClaimStatus(strength: ResearchOpportunityRecord['evidenceStrength']): ClaimEvidenceStatus {
  if (strength === 'Strong') return 'verified';
  if (strength === 'Moderate') return 'partial';
  if (strength === 'Emerging') return 'assumption';
  return 'needs-check';
}

function parseCompetitorNames(raw: string): string[] {
  return raw
    .replace(/\.$/, '')
    .split(/,\s*(?:and\s+)?|\s+and\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 2)
    .slice(0, 4);
}

export function seedWorkspaceFromRecord(
  record: ResearchOpportunityRecord,
  nowIso?: string
): IdeaValidationWorkspace {
  const reviewed = record.lastReviewed || todayIsoDate(nowIso);
  const baseStatus = mapEvidenceToClaimStatus(record.evidenceStrength);
  const competitorNames = parseCompetitorNames(record.competition);

  const competitors: CompetitorEntry[] =
    competitorNames.length > 0
      ? competitorNames.map((name, idx) => ({
          id: `comp-${record.id}-${idx + 1}`,
          name,
          approach: idx === 0 ? record.existingSolutions : `Incumbent alternative serving ${record.customerType.toLowerCase()} buyers.`,
          strengths: 'Existing distribution, customer trust, and established procurement fit.',
          weaknesses: 'Not yet benchmarked against this specific problem wedge — verify in discovery calls.',
          pricingNote: 'Needs direct pricing check',
          source: `Catalog note · Record #${record.id}`,
          date: reviewed,
          status: 'needs-check',
          kind: 'assumption',
        }))
      : [
          {
            id: `comp-${record.id}-1`,
            name: 'Status quo workaround',
            approach: record.existingSolutions,
            strengths: 'Zero switching cost and already familiar to the team.',
            weaknesses: 'Manual overhead and inconsistent output — quantify hours lost.',
            pricingNote: 'Internal staff time cost',
            source: `Catalog note · Record #${record.id}`,
            date: reviewed,
            status: 'assumption',
            kind: 'assumption',
          },
        ];

  return {
    key: `venture-${record.id}`,
    ventureNumber: record.id,
    title: record.title,
    industry: record.industry,
    updatedAtIso: nowIso ?? new Date().toISOString(),
    problemCustomer: {
      problemStatement: record.problem,
      targetCustomer: record.customer,
      buyerRole: `${record.customerType} budget owner — verify exact title in first 5 calls`,
      triggerMoment: 'Unverified — ask interviewees what event forced them to look for a fix this quarter.',
      currentWorkaround: record.existingSolutions,
      claims: [
        {
          id: `pc-${record.id}-1`,
          text: `${record.customerType} teams experience this problem frequently enough to allocate budget.`,
          source: `Meridian research library · Record #${record.id}`,
          date: reviewed,
          status: baseStatus === 'verified' ? 'partial' : baseStatus,
          kind: 'assumption',
        },
      ],
    },
    marketClaims: [
      {
        id: `mkt-${record.id}-1`,
        text: record.evidence,
        source: `Meridian catalog thesis · Record #${record.id}`,
        date: reviewed,
        status: baseStatus,
        kind: baseStatus === 'verified' ? 'sourced-fact' : 'estimate',
      },
      {
        id: `mkt-${record.id}-2`,
        text: `Illustrative market sizing placeholder ($${record.venture.tamBillions.toLocaleString('en-US')}B catalog figure) — replace with bottom-up buyer count × realistic annual contract value.`,
        source: `Catalog estimate · unverified bottom-up`,
        date: reviewed,
        status: 'assumption',
        kind: 'estimate',
      },
    ],
    competitors,
    discoveryQuestions: [
      {
        id: `dq-${record.id}-1`,
        question: 'Walk me through the last time you hit this workflow bottleneck. What broke and who had to fix it?',
        testsAssumption: 'Problem frequency and real pain severity',
        askedStatus: 'draft',
        notes: '',
      },
      {
        id: `dq-${record.id}-2`,
        question: `How are you handling this today (${record.existingSolutions.replace(/\.$/, '')}) and what does it cost in time or money?`,
        testsAssumption: 'Existing workaround switching friction and cost baseline',
        askedStatus: 'draft',
        notes: '',
      },
      {
        id: `dq-${record.id}-3`,
        question: 'Have you evaluated or paid for a tool to solve this in the past 12 months? Why did you keep or stop using it?',
        testsAssumption: 'Budget urgency and competitor shortcomings',
        askedStatus: 'draft',
        notes: '',
      },
      {
        id: `dq-${record.id}-4`,
        question: `Specifically on our top unknown: ${record.unknowns.replace(/\.$/, '')} — how does your team think about that?`,
        testsAssumption: 'Primary unresolved thesis risk',
        askedStatus: 'draft',
        notes: '',
      },
    ],
    wtpAssumptions: [
      {
        id: `wtp-${record.id}-1`,
        buyerRole: `${record.customerType} buyer / budget holder`,
        pricingModel: record.customerType === 'Consumers' ? 'Monthly subscription' : 'Annual subscription or paid pilot',
        targetPrice: 'Unverified — test anchored price range in interviews',
        evidenceNote: 'Do not assume willingness to pay from polite interest; look for paid pilot commitments or LOIs.',
        source: 'Pre-interview hypothesis',
        date: reviewed,
        status: 'assumption',
        kind: 'assumption',
      },
    ],
    risks: [
      {
        id: `rsk-${record.id}-1`,
        description: record.unknowns,
        category: record.customerType === 'Public sector' ? 'Regulatory' : 'Demand',
        severity: 'High',
        mitigation: 'Test directly inside the first 8 customer discovery calls and log counter-evidence.',
        resolution: 'open',
        source: `Meridian unknowns · Record #${record.id}`,
        date: reviewed,
        status: 'needs-check',
        kind: 'assumption',
      },
      {
        id: `rsk-${record.id}-2`,
        description: 'Switching costs or incumbent bundling may block standalone adoption.',
        category: 'Distribution',
        severity: 'Medium',
        mitigation: 'Map buyer procurement owners and test a narrow side-by-side pilot wedge.',
        resolution: 'open',
        source: 'Discovery checklist',
        date: reviewed,
        status: 'assumption',
        kind: 'assumption',
      },
    ],
    experiments: [
      {
        id: `exp-${record.id}-1`,
        hypothesis: `At least 4 of 10 interviewed ${record.customerType.toLowerCase()} buyers actively tried to solve this problem in the last 90 days.`,
        method: 'Structured 20-minute discovery interviews (no solution pitch in first 15 minutes)',
        successMetric: '≥4/10 cite concrete recent costs or workarounds',
        sampleTarget: '10 interviews',
        result: '',
        status: 'planned',
        source: 'Validation plan',
        date: todayIsoDate(nowIso),
        evidenceStatus: 'assumption',
        kind: 'assumption',
      },
      {
        id: `exp-${record.id}-2`,
        hypothesis: 'At least 2 target teams will commit to a time-boxed paid pilot or signed scoping call.',
        method: 'Concierge pilot offer + simple scoping one-pager',
        successMetric: '2 paid pilots or signed scoping agreements',
        sampleTarget: '5 qualified leads',
        result: '',
        status: 'planned',
        source: 'Validation plan',
        date: todayIsoDate(nowIso),
        evidenceStatus: 'assumption',
        kind: 'assumption',
      },
    ],
    decision: {
      verdict: 'undecided',
      date: todayIsoDate(nowIso),
      supportingEvidence: '',
      contradictingEvidence: '',
      nextAction: 'Run the first 5 discovery interviews and replace placeholder assumptions with dated sources.',
      confidence: 'low',
    },
  };
}

export function createCustomWorkspace(
  title: string,
  industry: string,
  nowIso?: string
): IdeaValidationWorkspace {
  const date = todayIsoDate(nowIso);
  const cleanTitle = title.trim() || 'Untitled idea';
  const key = makeId('custom');

  return {
    key,
    title: cleanTitle,
    industry: industry.trim() || 'Custom',
    updatedAtIso: nowIso ?? new Date().toISOString(),
    problemCustomer: {
      problemStatement: '',
      targetCustomer: '',
      buyerRole: '',
      triggerMoment: '',
      currentWorkaround: '',
      claims: [],
    },
    marketClaims: [
      {
        id: makeId('mkt'),
        text: 'Add your first bottom-up demand observation with a cited source.',
        source: '',
        date,
        status: 'needs-check',
      },
    ],
    competitors: [],
    discoveryQuestions: [
      {
        id: makeId('dq'),
        question: 'Tell me about the last time you ran into this problem. What did you try first?',
        testsAssumption: 'Problem urgency and current behavior',
        askedStatus: 'draft',
        notes: '',
      },
    ],
    wtpAssumptions: [],
    risks: [],
    experiments: [],
    decision: {
      verdict: 'undecided',
      date,
      supportingEvidence: '',
      contradictingEvidence: '',
      nextAction: 'Complete problem & customer definition before scheduling interviews.',
      confidence: 'low',
    },
  };
}

export function computeWorkspaceAudit(
  workspace: IdeaValidationWorkspace,
  nowIso: string = new Date().toISOString()
): ClaimAuditSummary {
  const allClaims: Array<{
    text: string;
    source: string;
    date: string;
    status: ClaimEvidenceStatus;
    kind?: EpistemicKind;
  }> = [
    ...workspace.problemCustomer.claims.map((c) => ({
      text: c.text,
      source: c.source,
      date: c.date,
      status: c.status,
      kind: c.kind,
    })),
    ...workspace.marketClaims.map((c) => ({
      text: c.text,
      source: c.source,
      date: c.date,
      status: c.status,
      kind: c.kind,
    })),
    ...workspace.competitors.map((c) => ({
      text: c.approach,
      source: c.source,
      date: c.date,
      status: c.status,
      kind: c.kind,
    })),
    ...workspace.wtpAssumptions.map((w) => ({
      text: w.evidenceNote,
      source: w.source,
      date: w.date,
      status: w.status,
      kind: w.kind,
    })),
    ...workspace.risks.map((r) => ({
      text: r.description,
      source: r.source,
      date: r.date,
      status: r.status,
      kind: r.kind,
    })),
    ...workspace.experiments.map((e) => ({
      text: e.hypothesis,
      source: e.source,
      date: e.date,
      status: e.evidenceStatus,
      kind: e.kind,
    })),
  ];

  let verified = 0;
  let partial = 0;
  let assumption = 0;
  let disputed = 0;
  let needsCheck = 0;
  let missingSource = 0;
  let missingDate = 0;
  let staleSources = 0;
  let agingSources = 0;
  const byKind: Record<EpistemicKind, number> = {
    'sourced-fact': 0,
    estimate: 0,
    assumption: 0,
    'ai-suggestion': 0,
  };

  for (const c of allClaims) {
    if (c.status === 'verified') verified += 1;
    else if (c.status === 'partial') partial += 1;
    else if (c.status === 'assumption') assumption += 1;
    else if (c.status === 'disputed') disputed += 1;
    else needsCheck += 1;

    const resolvedKind = c.kind ?? inferEpistemicKindFromLegacy(c.status, c.source, c.text);
    byKind[resolvedKind] += 1;

    if (!c.source.trim()) missingSource += 1;
    const freshness = evaluateSourceFreshness(c.date, nowIso);
    if (freshness.state === 'missing-date') missingDate += 1;
    else if (freshness.state === 'stale') staleSources += 1;
    else if (freshness.state === 'aging') agingSources += 1;
  }

  const sectionStatus: Record<ValidationSectionId, boolean> = {
    problem:
      workspace.problemCustomer.problemStatement.trim().length > 10 &&
      workspace.problemCustomer.targetCustomer.trim().length > 5 &&
      workspace.problemCustomer.currentWorkaround.trim().length > 5,
    market:
      workspace.marketClaims.length > 0 &&
      workspace.marketClaims.every((c) => c.source.trim().length > 0),
    competitors: workspace.competitors.length >= 1,
    discovery: workspace.discoveryQuestions.length >= 3,
    wtp:
      workspace.wtpAssumptions.length >= 1 &&
      workspace.wtpAssumptions.some((w) => w.targetPrice.trim().length > 0),
    risks: workspace.risks.length >= 1,
    experiments: workspace.experiments.length >= 1,
    decision:
      workspace.decision.verdict !== 'undecided' &&
      workspace.decision.nextAction.trim().length > 5,
  };

  const sectionsComplete = Object.values(sectionStatus).filter(Boolean).length;
  const totalSections = VALIDATION_SECTIONS.length;
  const completionPercent = Math.round((sectionsComplete / totalSections) * 100);

  const decisionWarnings: string[] = [];
  if (workspace.decision.verdict === 'go' && verified === 0) {
    decisionWarnings.push(
      'Decision is set to Go, but 0 claims are marked Verified. Add primary sources or narrow to a small test.'
    );
  }
  if (workspace.decision.confidence === 'high' && (missingSource > 0 || verified < 2)) {
    decisionWarnings.push(
      'High confidence is selected while claims lack verification or citations.'
    );
  }
  if (missingSource > 0) {
    decisionWarnings.push(
      `${missingSource} research claim${missingSource === 1 ? ' is' : 's are'} missing a source.`
    );
  }
  if (staleSources > 0) {
    decisionWarnings.push(
      `${staleSources} source${staleSources === 1 ? ' is' : 's are'} stale (>180 days old) — re-verify publication dates.`
    );
  }
  if (byKind['ai-suggestion'] > 0) {
    decisionWarnings.push(
      `${byKind['ai-suggestion']} item${byKind['ai-suggestion'] === 1 ? ' is' : 's are'} tagged AI-generated — verify against a primary source before citing.`
    );
  }
  if (disputed > 0) {
    decisionWarnings.push(
      `${disputed} claim${disputed === 1 ? ' is' : 's are'} marked Disputed — address before finalizing.`
    );
  }

  return {
    totalClaims: allClaims.length,
    verified,
    partial,
    assumption,
    disputed,
    needsCheck,
    missingSource,
    missingDate,
    staleSources,
    agingSources,
    byKind,
    sectionsComplete,
    totalSections,
    completionPercent,
    sectionStatus,
    decisionWarnings,
  };
}

export function exportValidationWorkspaceMarkdown(workspace: IdeaValidationWorkspace): string {
  const audit = computeWorkspaceAudit(workspace);
  const verdictLabel =
    DECISION_VERDICT_OPTIONS.find((o) => o.id === workspace.decision.verdict)?.label ??
    workspace.decision.verdict;

  const fmtClaim = (c: {
    text: string;
    source: string;
    date: string;
    status: ClaimEvidenceStatus;
    kind?: EpistemicKind;
    correctionNote?: string;
  }) => {
    const resolvedKind = c.kind ?? inferEpistemicKindFromLegacy(c.status, c.source, c.text);
    const freshness = evaluateSourceFreshness(c.date);
    const staleTag = freshness.state === 'stale' ? ' [STALE >180d]' : '';
    const corr = c.correctionNote?.trim() ? `\n  - Correction note: ${c.correctionNote.trim()}` : '';
    return `- **[${EPISTEMIC_KIND_META[resolvedKind].label} · ${CLAIM_STATUS_META[c.status].label}]** ${c.text || '_(empty)_'}\n  - Source: ${c.source.trim() || '_missing source_'} · Published/Checked: ${c.date || '_missing date_'}${staleTag}${corr}`;
  };

  const lines: string[] = [
    `# ${workspace.title} — Validation Workspace`,
    '',
    `- **Industry:** ${workspace.industry}`,
    `- **Last updated:** ${workspace.updatedAtIso.slice(0, 10)}`,
    `- **Completion:** ${audit.sectionsComplete}/${audit.totalSections} sections (${audit.completionPercent}%)`,
    `- **Epistemic split:** ${audit.byKind['sourced-fact']} sourced facts · ${audit.byKind.estimate} estimates · ${audit.byKind.assumption} assumptions · ${audit.byKind['ai-suggestion']} AI suggestions`,
    `- **Evidence audit:** ${audit.verified} verified · ${audit.partial} partial · ${audit.assumption} assumptions · ${audit.needsCheck} needs check · ${audit.disputed} disputed · ${audit.missingSource} missing source · ${audit.staleSources} stale (>180d)`,
    '',
    '## 01. Problem & customer definition',
    `- **Problem:** ${workspace.problemCustomer.problemStatement || '_TBD_'}`,
    `- **Target customer:** ${workspace.problemCustomer.targetCustomer || '_TBD_'}`,
    `- **Buyer role:** ${workspace.problemCustomer.buyerRole || '_TBD_'}`,
    `- **Trigger moment:** ${workspace.problemCustomer.triggerMoment || '_TBD_'}`,
    `- **Current workaround:** ${workspace.problemCustomer.currentWorkaround || '_TBD_'}`,
    ...(workspace.problemCustomer.claims.length > 0
      ? ['', '### Claims', ...workspace.problemCustomer.claims.map(fmtClaim)]
      : []),
    '',
    '## 02. Market & demand research',
    ...(workspace.marketClaims.length > 0 ? workspace.marketClaims.map(fmtClaim) : ['_No market claims logged yet._']),
    '',
    '## 03. Competitor comparison',
    ...(workspace.competitors.length > 0
      ? workspace.competitors.map(
          (c) =>
            `- **${c.name}** — ${c.approach || '_approach TBD_'}\n  - Strengths: ${c.strengths || '_TBD_'} | Weaknesses: ${c.weaknesses || '_TBD_'} | Pricing: ${c.pricingNote || '_TBD_'}\n  - [${CLAIM_STATUS_META[c.status].label}] Source: ${c.source.trim() || '_missing source_'} · Date: ${c.date || '_missing date_'}`
        )
      : ['_No competitors logged yet._']),
    '',
    '## 04. Customer discovery questions',
    ...(workspace.discoveryQuestions.length > 0
      ? workspace.discoveryQuestions.map(
          (q, idx) =>
            `${idx + 1}. **[${q.askedStatus.toUpperCase()}]** ${q.question}\n   - Tests: ${q.testsAssumption || '_TBD_'}${q.notes ? `\n   - Notes: ${q.notes}` : ''}`
        )
      : ['_No discovery questions logged yet._']),
    '',
    '## 05. Willingness-to-pay assumptions',
    ...(workspace.wtpAssumptions.length > 0
      ? workspace.wtpAssumptions.map(
          (w) =>
            `- **${w.buyerRole}** · ${w.pricingModel} · ${w.targetPrice || '_price TBD_'}\n  - Notes: ${w.evidenceNote || '_TBD_'}\n  - [${CLAIM_STATUS_META[w.status].label}] Source: ${w.source.trim() || '_missing source_'} · Date: ${w.date || '_missing date_'}`
        )
      : ['_No willingness-to-pay assumptions logged yet._']),
    '',
    '## 06. Risks & unresolved questions',
    ...(workspace.risks.length > 0
      ? workspace.risks.map(
          (r) =>
            `- **[${r.severity} · ${r.category} · ${r.resolution}]** ${r.description}\n  - Mitigation: ${r.mitigation || '_TBD_'}\n  - [${CLAIM_STATUS_META[r.status].label}] Source: ${r.source.trim() || '_missing source_'} · Date: ${r.date || '_missing date_'}`
        )
      : ['_No risks logged yet._']),
    '',
    '## 07. Experiments to test assumptions',
    ...(workspace.experiments.length > 0
      ? workspace.experiments.map(
          (e) =>
            `- **[${e.status.toUpperCase()}]** ${e.hypothesis}\n  - Method: ${e.method} | Metric: ${e.successMetric} | Sample: ${e.sampleTarget}\n  - Result: ${e.result || '_pending_'}\n  - [${CLAIM_STATUS_META[e.evidenceStatus].label}] Source: ${e.source.trim() || '_missing source_'} · Date: ${e.date || '_missing date_'}`
        )
      : ['_No experiments logged yet._']),
    '',
    '## 08. Decision based on what was learned',
    `- **Verdict:** ${verdictLabel}`,
    `- **Date:** ${workspace.decision.date}`,
    `- **Confidence:** ${workspace.decision.confidence}`,
    `- **Supporting evidence:** ${workspace.decision.supportingEvidence || '_TBD_'}`,
    `- **Contradicting evidence:** ${workspace.decision.contradictingEvidence || '_TBD_'}`,
    `- **Next action:** ${workspace.decision.nextAction || '_TBD_'}`,
    ...(audit.decisionWarnings.length > 0
      ? ['', '### Evidence warnings', ...audit.decisionWarnings.map((w) => `- ${w}`)]
      : []),
    '',
  ];

  return lines.join('\n');
}

export function loadValidationWorkspaces(): Record<string, IdeaValidationWorkspace> {
  try {
    if (typeof window === 'undefined') return {};
    const raw = window.localStorage.getItem(VALIDATION_WORKSPACES_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, IdeaValidationWorkspace>;
    if (!parsed || typeof parsed !== 'object') return {};
    return parsed;
  } catch {
    return {};
  }
}

export function saveValidationWorkspacesSafe(
  workspaces: Record<string, IdeaValidationWorkspace>
): { ok: boolean; savedAtIso: string; error?: string } {
  const savedAtIso = new Date().toISOString();
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return { ok: false, savedAtIso, error: 'Browser storage unavailable.' };
    }
    window.localStorage.setItem(VALIDATION_WORKSPACES_STORAGE_KEY, JSON.stringify(workspaces));
    return { ok: true, savedAtIso };
  } catch (err) {
    return {
      ok: false,
      savedAtIso,
      error: err instanceof Error ? err.message : 'Unable to save workspaces locally.',
    };
  }
}

export function saveValidationWorkspaces(
  workspaces: Record<string, IdeaValidationWorkspace>
): void {
  saveValidationWorkspacesSafe(workspaces);
}

export type AssumptionBucket = 'known' | 'guessed' | 'disputed';

export type LedgerSourceSection =
  | 'problem'
  | 'market'
  | 'competitors'
  | 'wtp'
  | 'risks'
  | 'experiments';

export interface AssumptionLedgerEntry {
  id: string;
  section: LedgerSourceSection;
  sectionLabel: string;
  text: string;
  source: string;
  date: string;
  status: ClaimEvidenceStatus;
  kind: EpistemicKind;
  bucket: AssumptionBucket;
  missingSource: boolean;
  freshness: { state: FreshnessState; ageDays: number | null; label: string };
  correctionNote?: string;
}

export function classifyClaimBucket(status: ClaimEvidenceStatus): AssumptionBucket {
  if (status === 'verified' || status === 'partial') return 'known';
  if (status === 'disputed') return 'disputed';
  return 'guessed';
}

/**
 * Flattens all research claims, competitor notes, WTP hypotheses, risks, and
 * experiment assumptions into one inspectable Known vs. Guessed ledger.
 */
export function extractAssumptionLedger(
  workspace: IdeaValidationWorkspace,
  nowIso: string = new Date().toISOString()
): AssumptionLedgerEntry[] {
  const entries: AssumptionLedgerEntry[] = [];

  const push = (
    id: string,
    section: LedgerSourceSection,
    sectionLabel: string,
    text: string,
    source: string,
    date: string,
    status: ClaimEvidenceStatus,
    kind?: EpistemicKind,
    correctionNote?: string
  ) => {
    const resolvedKind = kind ?? inferEpistemicKindFromLegacy(status, source, text);
    entries.push({
      id,
      section,
      sectionLabel,
      text,
      source,
      date,
      status,
      kind: resolvedKind,
      bucket: classifyClaimBucket(status),
      missingSource: source.trim().length === 0,
      freshness: evaluateSourceFreshness(date, nowIso),
      correctionNote,
    });
  };

  for (const c of workspace.problemCustomer.claims) {
    push(c.id, 'problem', 'Problem & customer', c.text, c.source, c.date, c.status, c.kind, c.correctionNote);
  }
  for (const c of workspace.marketClaims) {
    push(c.id, 'market', 'Market & demand', c.text, c.source, c.date, c.status, c.kind, c.correctionNote);
  }
  for (const c of workspace.competitors) {
    push(c.id, 'competitors', 'Competitors', `${c.name}: ${c.approach}`, c.source, c.date, c.status, c.kind, c.correctionNote);
  }
  for (const w of workspace.wtpAssumptions) {
    push(
      w.id,
      'wtp',
      'Willingness to pay',
      `${w.buyerRole} (${w.pricingModel}${w.targetPrice ? ` · ${w.targetPrice}` : ''})`,
      w.source,
      w.date,
      w.status,
      w.kind,
      w.correctionNote
    );
  }
  for (const r of workspace.risks) {
    push(r.id, 'risks', 'Risks & unknowns', r.description, r.source, r.date, r.status, r.kind, r.correctionNote);
  }
  for (const e of workspace.experiments) {
    push(e.id, 'experiments', 'Experiments', e.hypothesis, e.source, e.date, e.evidenceStatus, e.kind, e.correctionNote);
  }

  return entries;
}

export function updateAssumptionLedgerItem(
  workspace: IdeaValidationWorkspace,
  target: Pick<AssumptionLedgerEntry, 'id' | 'section'>,
  patch: Partial<{
    text: string;
    source: string;
    date: string;
    status: ClaimEvidenceStatus;
    kind: EpistemicKind;
    correctionNote: string;
  }>
): IdeaValidationWorkspace {
  switch (target.section) {
    case 'problem':
      return {
        ...workspace,
        problemCustomer: {
          ...workspace.problemCustomer,
          claims: workspace.problemCustomer.claims.map((c) =>
            c.id === target.id ? { ...c, ...patch } : c
          ),
        },
      };
    case 'market':
      return {
        ...workspace,
        marketClaims: workspace.marketClaims.map((c) =>
          c.id === target.id ? { ...c, ...patch } : c
        ),
      };
    case 'competitors':
      return {
        ...workspace,
        competitors: workspace.competitors.map((c) =>
          c.id === target.id
            ? {
                ...c,
                ...(patch.text !== undefined ? { approach: patch.text } : {}),
                ...(patch.source !== undefined ? { source: patch.source } : {}),
                ...(patch.date !== undefined ? { date: patch.date } : {}),
                ...(patch.status !== undefined ? { status: patch.status } : {}),
                ...(patch.kind !== undefined ? { kind: patch.kind } : {}),
                ...(patch.correctionNote !== undefined ? { correctionNote: patch.correctionNote } : {}),
              }
            : c
        ),
      };
    case 'wtp':
      return {
        ...workspace,
        wtpAssumptions: workspace.wtpAssumptions.map((w) =>
          w.id === target.id
            ? {
                ...w,
                ...(patch.text !== undefined ? { evidenceNote: patch.text } : {}),
                ...(patch.source !== undefined ? { source: patch.source } : {}),
                ...(patch.date !== undefined ? { date: patch.date } : {}),
                ...(patch.status !== undefined ? { status: patch.status } : {}),
                ...(patch.kind !== undefined ? { kind: patch.kind } : {}),
                ...(patch.correctionNote !== undefined ? { correctionNote: patch.correctionNote } : {}),
              }
            : w
        ),
      };
    case 'risks':
      return {
        ...workspace,
        risks: workspace.risks.map((r) =>
          r.id === target.id
            ? {
                ...r,
                ...(patch.text !== undefined ? { description: patch.text } : {}),
                ...(patch.source !== undefined ? { source: patch.source } : {}),
                ...(patch.date !== undefined ? { date: patch.date } : {}),
                ...(patch.status !== undefined ? { status: patch.status } : {}),
                ...(patch.kind !== undefined ? { kind: patch.kind } : {}),
                ...(patch.correctionNote !== undefined ? { correctionNote: patch.correctionNote } : {}),
              }
            : r
        ),
      };
    case 'experiments':
      return {
        ...workspace,
        experiments: workspace.experiments.map((e) =>
          e.id === target.id
            ? {
                ...e,
                ...(patch.text !== undefined ? { hypothesis: patch.text } : {}),
                ...(patch.source !== undefined ? { source: patch.source } : {}),
                ...(patch.date !== undefined ? { date: patch.date } : {}),
                ...(patch.status !== undefined ? { evidenceStatus: patch.status } : {}),
                ...(patch.kind !== undefined ? { kind: patch.kind } : {}),
                ...(patch.correctionNote !== undefined ? { correctionNote: patch.correctionNote } : {}),
              }
            : e
        ),
      };
  }
}

export function removeAssumptionLedgerItem(
  workspace: IdeaValidationWorkspace,
  target: Pick<AssumptionLedgerEntry, 'id' | 'section'>
): IdeaValidationWorkspace {
  switch (target.section) {
    case 'problem':
      return {
        ...workspace,
        problemCustomer: {
          ...workspace.problemCustomer,
          claims: workspace.problemCustomer.claims.filter((c) => c.id !== target.id),
        },
      };
    case 'market':
      return {
        ...workspace,
        marketClaims: workspace.marketClaims.filter((c) => c.id !== target.id),
      };
    case 'competitors':
      return {
        ...workspace,
        competitors: workspace.competitors.filter((c) => c.id !== target.id),
      };
    case 'wtp':
      return {
        ...workspace,
        wtpAssumptions: workspace.wtpAssumptions.filter((w) => w.id !== target.id),
      };
    case 'risks':
      return {
        ...workspace,
        risks: workspace.risks.filter((r) => r.id !== target.id),
      };
    case 'experiments':
      return {
        ...workspace,
        experiments: workspace.experiments.filter((e) => e.id !== target.id),
      };
  }
}

export function getOrSeedCatalogWorkspace(
  ventureNumber: number,
  existing: Record<string, IdeaValidationWorkspace>
): IdeaValidationWorkspace {
  const key = `venture-${ventureNumber}`;
  if (existing[key]) return existing[key];
  const records = buildResearchOpportunityRecords(ALL_VENTURES);
  const record = records.find((r) => r.id === ventureNumber) ?? records[0];
  return seedWorkspaceFromRecord(record);
}
