import { escapeHtml } from './economics';

export type EvidenceKind = 'source' | 'estimate' | 'assumption' | 'unknown';

export interface EvidenceEntry {
  id: string;
  kind: EvidenceKind;
  statement: string;
  detail: string;
  attribution: string;
  statusNote?: string;
}

export interface WalkthroughStage {
  id: 'assumption' | 'research' | 'testing' | 'decision';
  stepNumber: string;
  label: string;
  timeframe: string;
  headline: string;
  summary: string;
  beforeAfter: {
    label: string;
    value: string;
    context: string;
  };
  keyShift: string;
  evidence: EvidenceEntry[];
}

export interface EvidenceStandardRule {
  kind: EvidenceKind;
  label: string;
  shortRule: string;
  example: string;
  howToHandle: string;
  textColorClass: string;
  dotColorClass: string;
}

export const EVIDENCE_STANDARD_RULES: readonly EvidenceStandardRule[] = [
  {
    kind: 'source',
    label: 'Source',
    shortRule: 'Traceable external reference, interview note, or primary document.',
    example: '11 of 14 interviewed solar installers reported 1–3 resubmission cycles per permit packet.',
    howToHandle: 'Always link the original document, public filing, or dated interview log.',
    textColorClass: 'text-emerald-700 dark:text-emerald-400',
    dotColorClass: 'bg-emerald-600 dark:bg-emerald-400',
  },
  {
    kind: 'estimate',
    label: 'Estimate',
    shortRule: 'Calculated range derived from explicit inputs and formulas.',
    example: 'Illustrative pilot pricing: $150–$250 per packet × 35 packets/mo = $5.25k–$8.75k MRR.',
    howToHandle: 'Display the formula and assumptions next to the number — never as audited fact.',
    textColorClass: 'text-sky-700 dark:text-sky-400',
    dotColorClass: 'bg-sky-600 dark:bg-sky-400',
  },
  {
    kind: 'assumption',
    label: 'Assumption',
    shortRule: 'Working hypothesis that has not yet been tested with real buyers.',
    example: 'Installers will upload raw PDF plan sets to a browser tool before signing an MSA.',
    howToHandle: 'Flag as untested and assign the fastest interview or prototype check to disprove it.',
    textColorClass: 'text-amber-700 dark:text-amber-400',
    dotColorClass: 'bg-amber-600 dark:bg-amber-400',
  },
  {
    kind: 'unknown',
    label: 'Unknown',
    shortRule: 'Open question where evidence is missing, conflicting, or inaccessible.',
    example: 'Does the county accept third-party pre-check summaries, or require a PE stamp on revisions?',
    howToHandle: 'Leave explicitly blank rather than filling the gap with plausible-sounding guesses.',
    textColorClass: 'text-[#43504C] dark:text-[#C7CFD9]',
    dotColorClass: 'bg-[#68736F] dark:bg-[#9CA3AF]',
  },
];

export const EVIDENCE_KIND_META: Record<EvidenceKind, { label: string; badgeClass: string }> = {
  source: {
    label: 'Source',
    badgeClass: 'text-emerald-800 dark:text-emerald-300',
  },
  estimate: {
    label: 'Estimate',
    badgeClass: 'text-sky-800 dark:text-sky-300',
  },
  assumption: {
    label: 'Assumption',
    badgeClass: 'text-amber-800 dark:text-amber-300',
  },
  unknown: {
    label: 'Unknown',
    badgeClass: 'text-[#43504C] dark:text-[#C7CFD9]',
  },
};

export const SAMPLE_CASE_STUDY = {
  title: 'Pre-Submission Permit Checker',
  subtitle: 'Sample walkthrough — illustrating how one founder idea evolves from raw hunch to a documented decision.',
  disclaimer: 'Illustrative example workflow showing Meridian’s record structure. Numbers and interview counts below are sample scenario data, not verified customer metrics.',
  startingIdea: 'Software that automatically checks construction drawings against local building codes and files permits across US counties.',
  finalVerdict: 'Narrow scope & run paid pilot',
  finalDate: 'Day 28',
  nextMilestone: 'Complete 3 paid rooftop-solar pre-check pilots in Travis County before building county filing integrations.',
};

export const DECISION_WALKTHROUGH_STAGES: readonly WalkthroughStage[] = [
  {
    id: 'assumption',
    stepNumber: '01',
    label: 'Initial assumption',
    timeframe: 'Day 1',
    headline: 'A broad hunch with no verified buyer or county scope',
    summary:
      'The founder starts with a large, appealing thesis: build an automated permit filer for every contractor in every US city. Before writing code, Meridian records what is actually believed versus what is proven.',
    beforeAfter: {
      label: 'Confidence level',
      value: 'Unverified',
      context: '0 sources · 3 untested assumptions · 2 open unknowns',
    },
    keyShift: 'Writing the hunch down exposes how many unrelated claims are bundled into one idea.',
    evidence: [
      {
        id: 'a-1',
        kind: 'assumption',
        statement: 'General contractors lose weeks to avoidable permit rejections and want full auto-filing.',
        detail: 'Unverified intuition based on reading online forums — no direct buyer conversations yet.',
        attribution: 'Founder hypothesis (Day 1)',
      },
      {
        id: 'a-2',
        kind: 'assumption',
        statement: 'One rules engine can generalize across residential, commercial, and MEP permit types.',
        detail: 'Assumes municipal checklists overlap enough to share a single parser.',
        attribution: 'Technical hypothesis (Day 1)',
      },
      {
        id: 'a-3',
        kind: 'estimate',
        statement: 'Broad US construction permitting market is framed as a multi-billion dollar category.',
        detail: 'Top-down category framing only; does not measure reachable software spend for a new entrant.',
        attribution: 'Illustrative category sizing',
      },
      {
        id: 'a-4',
        kind: 'unknown',
        statement: 'Do buyers want software to file permits, or simply catch rejection errors before submission?',
        detail: 'Filing carries liability and portal access hurdles that may block early adoption.',
        attribution: 'Open validation question',
      },
    ],
  },
  {
    id: 'research',
    stepNumber: '02',
    label: 'Research & scoping',
    timeframe: 'Days 2–9',
    headline: 'Public checklists reveal fragmented rules — and a narrower wedge',
    summary:
      'Desk research pulls real municipal plan-check PDFs and compares competitors. Instead of tackling commercial buildings nationwide, the team isolates repeatable, checklist-driven residential solar packets in a single county.',
    beforeAfter: {
      label: 'Target scope',
      value: '1 county · 1 trade',
      context: 'Narrowed from all US trades to residential solar packets',
    },
    keyShift: 'Separating source checklists from estimates prevents mistaking total market size for day-one readiness.',
    evidence: [
      {
        id: 'r-1',
        kind: 'source',
        statement: 'Public residential solar plan-check checklists list ~22 repeatable review items (setbacks, conduit labels, rapid shutdown).',
        detail: 'Reviewable directly inside county PDF packets published for applicants.',
        attribution: 'Sample municipal checklist review',
      },
      {
        id: 'r-2',
        kind: 'source',
        statement: 'County submission portals require licensed contractor logins and manual signatures on final upload.',
        detail: 'Makes autonomous portal filing impractical for a small initial pilot.',
        attribution: 'County portal requirements doc',
      },
      {
        id: 'r-3',
        kind: 'estimate',
        statement: 'Regional installer pilot range: $150–$250 per pre-check × 30–40 filings/month.',
        detail: 'Formula: monthly packets × per-packet audit fee = $4,500–$10,000 illustrative gross revenue per account.',
        attribution: 'Bottom-up pricing model (illustrative)',
      },
      {
        id: 'r-4',
        kind: 'unknown',
        statement: 'Will operations managers pay for a standalone pre-check if it does not also stamp or submit?',
        detail: 'Requires real buyer conversations with past rejection costs documented.',
        attribution: 'Carry-over risk for customer testing',
      },
    ],
  },
  {
    id: 'testing',
    stepNumber: '03',
    label: 'Customer testing',
    timeframe: 'Days 10–24',
    headline: 'Structured interviews and a manual concierge test disprove auto-filing',
    summary:
      'Using a short intake form and 14 buyer calls, the team runs a manual audit on 8 previously rejected packets. Installers resist handing over portal credentials, but gladly pay to prevent 10-day correction loops.',
    beforeAfter: {
      label: 'Interview signal',
      value: '11 of 14 confirmed',
      context: 'Reported painful resubmission delays; 0 wanted auto-filing on day 1',
    },
    keyShift: 'Real feedback invalidated the original auto-filing assumption and surfaced a simpler paid wedge.',
    evidence: [
      {
        id: 't-1',
        kind: 'source',
        statement: '11 of 14 interviewed solar ops leads experienced 1–3 resubmission cycles per month, each delaying installation.',
        detail: 'Logged via structured Google Form intake + call transcripts in Workspace.',
        attribution: 'Sample interview cohort (n = 14)',
      },
      {
        id: 't-2',
        kind: 'source',
        statement: 'Manual pre-check audit flagged 17 of 21 historical county rejection comments across 8 sample packets.',
        detail: 'Tracked against actual county correction letters; 4 issues required site photos not in the PDF.',
        attribution: 'Sample concierge test log',
      },
      {
        id: 't-3',
        kind: 'assumption',
        statement: 'Invalidated: contractors will hand over portal credentials to an unestablished tool to auto-file.',
        detail: '0 of 14 buyers agreed to delegated filing during discovery calls due to license liability.',
        attribution: 'Marked disproven on Day 21',
        statusNote: 'Disproven',
      },
      {
        id: 't-4',
        kind: 'unknown',
        statement: 'Turnaround expectation during peak summer volume (4-hour SLA vs next-morning review).',
        detail: 'Mixed responses across small (5-person) vs mid-market (40-person) installers.',
        attribution: 'Test during paid pilots',
      },
    ],
  },
  {
    id: 'decision',
    stepNumber: '04',
    label: 'Documented decision',
    timeframe: 'Day 28',
    headline: 'Decision: Narrow scope and run 3 paid pre-check pilots — drop auto-filing',
    summary:
      'Every claim, estimate, rejected assumption, and open risk stays attached to a single dated decision entry. Anyone joining the team later understands both what was chosen and why the broader product was shelved.',
    beforeAfter: {
      label: 'Decision status',
      value: 'Narrow & pilot',
      context: '3 paid pilot targets · Auto-filing deferred · Re-review in 30 days',
    },
    keyShift: 'Instead of building a risky 6-month platform blindly, the team ships a focused 2-week paid wedge.',
    evidence: [
      {
        id: 'd-1',
        kind: 'source',
        statement: 'Go criterion met: 3 regional installers requested a fixed-fee pre-submission audit on real upcoming packets.',
        detail: 'Recorded as prospect opportunities inside Workspace CRM with target pilot pricing.',
        attribution: 'Decision log entry · Day 28',
      },
      {
        id: 'd-2',
        kind: 'assumption',
        statement: 'Working bet: a human-assisted checklist report delivered in under 24 hours retains buyers after month 1.',
        detail: 'Will be reviewed after 30 completed packets before investing in full automated parsing.',
        attribution: 'Active pilot hypothesis',
      },
      {
        id: 'd-3',
        kind: 'estimate',
        statement: 'Illustrative pilot revenue target: 3 accounts × $1,500 pilot package = $4,500 validation revenue.',
        detail: 'Formula: 3 signed pilots × flat 10-packet trial pack; excludes engineering labor costs.',
        attribution: '30-day pilot plan',
      },
      {
        id: 'd-4',
        kind: 'unknown',
        statement: 'False-positive rate when scaling beyond one county’s plan-check rules.',
        detail: 'Do not expand into a second county until Travis County packets hit <10% missed comments.',
        attribution: 'Gate for next review (Day 58)',
      },
    ],
  },
];

export function filterEvidenceByType(
  items: readonly EvidenceEntry[],
  kind: EvidenceKind | 'all'
): EvidenceEntry[] {
  if (kind === 'all') return [...items];
  return items.filter((item) => item.kind === kind);
}

export function countEvidenceByKind(
  items: readonly EvidenceEntry[]
): Record<EvidenceKind, number> {
  return items.reduce<Record<EvidenceKind, number>>(
    (acc, item) => {
      acc[item.kind] += 1;
      return acc;
    },
    { source: 0, estimate: 0, assumption: 0, unknown: 0 }
  );
}

export interface SampleReportSummary {
  title: string;
  generatedDate: string;
  verdict: string;
  scope: string;
  keyDecision: string;
  rejectedAssumption: string;
  nextGate: string;
  stages: readonly WalkthroughStage[];
}

export function getSampleResearchReport(): SampleReportSummary {
  return {
    title: SAMPLE_CASE_STUDY.title,
    generatedDate: '2026-12-29',
    verdict: SAMPLE_CASE_STUDY.finalVerdict,
    scope: 'Residential solar plan sets · Single county pilot',
    keyDecision: SAMPLE_CASE_STUDY.nextMilestone,
    rejectedAssumption: 'Contractors will grant portal credentials for automated permit filing on day 1 (0 of 14 agreed).',
    nextGate: 'Achieve <10% missed correction comments across 30 reviewed packets before expanding to a second county.',
    stages: DECISION_WALKTHROUGH_STAGES,
  };
}

export function buildSampleResearchReportHtml(report: SampleReportSummary = getSampleResearchReport()): string {
  const stageSections = report.stages
    .map((stage) => {
      const rows = stage.evidence
        .map(
          (ev) => `<tr>
            <td class="kind kind-${escapeHtml(ev.kind)}">${escapeHtml(EVIDENCE_KIND_META[ev.kind].label)}</td>
            <td><strong>${escapeHtml(ev.statement)}</strong><div class="sub">${escapeHtml(ev.detail)}</div></td>
            <td class="attr">${escapeHtml(ev.attribution)}${ev.statusNote ? ` · ${escapeHtml(ev.statusNote)}` : ''}</td>
          </tr>`
        )
        .join('\n');
      return `
  <section class="card">
    <div class="eyebrow">Step ${escapeHtml(stage.stepNumber)} · ${escapeHtml(stage.timeframe)}</div>
    <h2>${escapeHtml(stage.label)}: ${escapeHtml(stage.headline)}</h2>
    <p class="body">${escapeHtml(stage.summary)}</p>
    <table>
      <thead><tr><th>Label</th><th>Record</th><th>Basis</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
    <p class="shift"><strong>What changed:</strong> ${escapeHtml(stage.keyShift)}</p>
  </section>`;
    })
    .join('\n');

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>Meridian — Sample Research &amp; Decision Report</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; color: #172321; background: #F2F3ED; margin: 0; padding: 32px 16px; line-height: 1.5; }
    .wrap { max-width: 860px; margin: 0 auto; display: flex; flex-direction: column; gap: 20px; }
    header { border-bottom: 2px solid #172321; padding-bottom: 16px; display: flex; justify-content: space-between; align-items: flex-end; gap: 16px; flex-wrap: wrap; }
    h1 { margin: 4px 0 0; font-size: 26px; letter-spacing: -0.02em; }
    h2 { margin: 4px 0 8px; font-size: 18px; }
    .eyebrow { font-family: ui-monospace, monospace; font-size: 11px; color: #24786A; font-weight: 600; text-transform: uppercase; letter-spacing: 0.04em; }
    .meta { font-family: ui-monospace, monospace; font-size: 12px; color: #43504C; }
    .card { background: #FFFFFF; border: 1px solid #DCE2DC; border-radius: 12px; padding: 22px; }
    .summary-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 12px; margin-top: 12px; }
    .summary-cell { background: #F2F3ED; border: 1px solid #DCE2DC; border-radius: 8px; padding: 12px; font-size: 13px; }
    .lbl { font-size: 11px; color: #68736F; margin-bottom: 4px; font-weight: 600; }
    .body { font-size: 14px; color: #364440; margin: 0 0 14px; }
    table { width: 100%; border-collapse: collapse; font-size: 13px; }
    th, td { text-align: left; padding: 10px 8px; border-bottom: 1px solid #DCE2DC; vertical-align: top; }
    th { font-size: 11px; color: #68736F; font-weight: 600; }
    .kind { font-family: ui-monospace, monospace; font-size: 11px; font-weight: 700; white-space: nowrap; }
    .kind-source { color: #047857; }
    .kind-estimate { color: #0369A1; }
    .kind-assumption { color: #8A562B; }
    .kind-unknown { color: #43504C; }
    .sub { font-size: 12px; color: #68736F; margin-top: 3px; }
    .attr { font-size: 12px; color: #43504C; white-space: nowrap; }
    .shift { font-size: 13px; color: #172321; margin: 12px 0 0; }
    .note { font-size: 12px; color: #68736F; text-align: center; }
  </style>
</head>
<body>
  <div class="wrap">
    <header>
      <div>
        <div class="eyebrow">Meridian · Sample Research &amp; Decision Report</div>
        <h1>${escapeHtml(report.title)}</h1>
      </div>
      <div class="meta">Illustrative Example · ${escapeHtml(report.generatedDate)}</div>
    </header>
    <section class="card">
      <div class="eyebrow">Decision Summary</div>
      <h2>Verdict: ${escapeHtml(report.verdict)}</h2>
      <div class="summary-grid">
        <div class="summary-cell"><div class="lbl">Focused Scope</div>${escapeHtml(report.scope)}</div>
        <div class="summary-cell"><div class="lbl">Rejected Assumption</div>${escapeHtml(report.rejectedAssumption)}</div>
        <div class="summary-cell"><div class="lbl">Next Review Gate</div>${escapeHtml(report.nextGate)}</div>
      </div>
      <p class="body" style="margin-top:12px;margin-bottom:0;"><strong>Next action:</strong> ${escapeHtml(report.keyDecision)}</p>
    </section>
    ${stageSections}
    <p class="note">${escapeHtml(SAMPLE_CASE_STUDY.disclaimer)} Independent workspace — not affiliated with Y Combinator.</p>
  </div>
</body>
</html>`;
}
