export type FreeResourceId =
  | 'opportunity-template'
  | 'validation-checklist'
  | 'interview-script'
  | 'research-example';

export interface FreeResourceItem {
  id: FreeResourceId;
  category: string;
  title: string;
  summary: string;
  filename: string;
  previewPoints: string[];
  formatLabel: string;
  content: string;
}

export const FREE_RESOURCES: FreeResourceItem[] = [
  {
    id: 'opportunity-template',
    category: 'Template',
    title: 'Opportunity evaluation template',
    summary:
      'A structured one-page brief covering problem, customer, existing workarounds, source-linked evidence, competition, unknowns, and last review date.',
    filename: 'meridian-opportunity-template.md',
    formatLabel: 'Markdown (.md) · Blank template',
    previewPoints: [
      'Problem, buyer role, and current workaround fields',
      'Evidence table with Source, Date, and Status columns',
      'Explicit Unknowns & Last Reviewed gate before building',
    ],
    content: `# Meridian Opportunity Evaluation Template

> Copy this template for each idea you evaluate. Keep facts, estimates, assumptions, and unknowns visibly separate.

## 1. Snapshot
- **Opportunity title:**
- **Industry / sector:**
- **Geography:**
- **Last reviewed (YYYY-MM-DD):**
- **Reviewer:**

## 2. Problem
- What painful, recurring job is broken today?
- What happens if the buyer ignores it for another quarter?

## 3. Customer
- **Primary buyer (who pays):**
- **Daily user (who feels the friction):**
- **Trigger event (when they look for a fix):**

## 4. Existing solutions & workarounds
- How do people solve this today (spreadsheets, agencies, incumbent software, manual email)?
- What is the main cost or failure mode of the current workaround?

## 5. Evidence table
| Claim | Label (Source / Estimate / Assumption / Unknown) | Source or Interview Ref | Date |
| --- | --- | --- | --- |
| Example: Buyers check compliance manually every month | Assumption | Needs interview check | YYYY-MM-DD |

## 6. Competition & known alternatives
- Direct tools:
- Indirect substitutes:
- Why would someone switch (or stay put)?

## 7. Unknowns (what still needs verification)
1.
2.
3.

## 8. Next validation experiment
- **Single assumption to test:**
- **Test format (interview / landing page / comparison / concierge):**
- **Due date:**
- **Clear pass / fail criterion:**
`,
  },
  {
    id: 'validation-checklist',
    category: 'Checklist',
    title: 'Validation checklist',
    summary:
      'A practical pre-build checklist separating desktop research from buyer conversations, alternative comparisons, and documented go/narrow/pause gates.',
    filename: 'meridian-validation-checklist.md',
    formatLabel: 'Markdown (.md) · 16-item checklist',
    previewPoints: [
      '4 stages: Scope, Evidence check, Buyer tests, Decision gate',
      'Interview rules focused on past behavior, not pitches',
      'Explicit stop / narrow criteria to avoid sunk-cost drift',
    ],
    content: `# Meridian Buyer Validation Checklist

> Complete each section before committing multi-week engineering or budget.

## Stage A — Define the wedge
- [ ] Written the problem in one sentence without naming a product feature.
- [ ] Named a specific customer role and trigger event (avoid "all SMBs").
- [ ] Documented how buyers currently handle the workflow today.
- [ ] Listed at least three known alternatives or manual substitutes.

## Stage B — Verify sources & label guesses
- [ ] Separated primary **Sources** from calculated **Estimates** and untested **Assumptions**.
- [ ] Recorded a source reference and date for every important market or pricing claim.
- [ ] Logged open **Unknowns** explicitly instead of filling gaps with rough guesses.
- [ ] Flagged any claim older than 60 days for re-verification.

## Stage C — Run real buyer tests
- [ ] Scheduled at least 5 interviews focused on recent past behavior (not hypothetical interest).
- [ ] Tested willingness to switch or pay using a concrete pilot fee or letter of intent.
- [ ] Recorded dated observations directly after each call or experiment.
- [ ] Marked each experiment outcome clearly as Validated, Invalidated, or Needs more data.

## Stage D — Document the decision
- [ ] Preserved the original Day 1 assumption unchanged for future comparison.
- [ ] Captured what actually changed after talking to buyers.
- [ ] Logged **Go**, **Narrow**, **Pause**, or **Stop** with written reasoning.
- [ ] Set a next review date and shared the brief with a teammate or mentor.
`,
  },
  {
    id: 'research-example',
    category: 'Worked example',
    title: 'Research example: Permit Checker',
    summary:
      'An illustrative completed brief showing how Meridian labels claims, updates an assumption after buyer calls, and records a documented narrow-and-pilot decision.',
    filename: 'meridian-research-example-permit-checker.md',
    formatLabel: 'Markdown (.md) · Illustrative sample',
    previewPoints: [
      'Shows Source vs. Estimate vs. Assumption vs. Unknown in practice',
      'Includes a dated experiment observation & rejected hunch',
      'Ends with a transparent decision entry and next review gate',
    ],
    content: `# Worked Research Example: Pre-Submission Permit Checker

> **Illustrative sample scenario:** Numbers and interview counts below demonstrate Meridian's record structure only — they are not audited market metrics.

## 1. Snapshot
- **Opportunity:** Pre-Submission Permit Checker (residential solar plan sets)
- **Customer:** Regional solar operations leads managing county resubmissions
- **Geography:** Single county pilot scope
- **Existing workaround:** Manual PDF checklist review across county web portals

## 2. Evidence record (labeled)
| Claim | Label | Source / Reference | Date |
| --- | --- | --- | --- |
| General contractors lose weeks to rejections and want full auto-filing | Assumption | Day 1 founder hunch (later rejected) | Day 1 |
| Public residential solar plan-check checklists list ~22 repeatable items | Source | Public county planning checklist PDF | Day 6 |
| Pilot pricing of $150–$250/packet × 35 packets = $5.25k–$8.75k MRR | Estimate | Explicit formula: price × monthly volume | Day 9 |
| 11 of 14 interviewed ops leads saw 1–3 resubmission cycles per month | Source | Dated buyer discovery interview notes | Day 22 |
| Does the county require a PE stamp on third-party pre-check summaries? | Unknown | Pending county planning office reply | Day 24 |

## 3. Experiment log
- **Test:** Offer automated portal filing vs. fixed-fee pre-submission error check
- **Status:** Completed
- **Observation:** 0 of 14 buyers agreed to share portal credentials on Day 1; 3 requested a paid pre-submission packet check on upcoming submissions.
- **Outcome:** Narrow wedge — catch errors before submission, do not auto-file.

## 4. Decision journal entry
- **Original assumption:** Buyers want hands-off automated permit filing across every city.
- **What changed:** Portal liability blocked auto-filing, while repeatable solar checklist errors proved painful.
- **Decision made:** Narrow scope to residential solar pre-submission checks in one county.
- **Reason:** Strongest verified pain with lower trust barrier.
- **Next review gate:** Under 10% missed correction comments across 30 reviewed packets before expanding.
`,
  },
  {
    id: 'interview-script',
    category: 'Interview kit',
    title: 'Customer interview script & scorecard',
    summary:
      'Past-behavior discovery prompts and a post-call evidence log designed to avoid leading questions and polite false positives.',
    filename: 'meridian-interview-script.md',
    formatLabel: 'Markdown (.md) · 20-min call guide',
    previewPoints: [
      '8 non-leading questions anchored to recent past events',
      'Rules for probing workarounds, budget owners & switching friction',
      'Post-call evidence table separating quotes from guesses',
    ],
    content: `# Meridian Customer Discovery Interview Script

> Goal: Learn how buyers actually solved this problem recently — do not pitch your idea until the final 2 minutes (if at all).

## Before the call
- **Hypothesis under test:**
- **Disconfirming signal (what would prove us wrong):**
- **Call date / buyer role (do not publish private contact details):**

## 8 Past-behavior prompts (15–20 min)
1. Walk me through the last time [problem] came up at work. What triggered it?
2. What did you actually do next? Who else got pulled in?
3. What tool, spreadsheet, or vendor do you use for this today?
4. What broke or took longest the last time you ran that workaround?
5. Have you looked for a replacement in the past 6 months? What happened?
6. What would make switching tools risky or not worth the effort right now?
7. Who controls the budget and security sign-off if a fix costs money?
8. Who else deals with this pain every week that I should speak with?

## Avoid these traps
- Do **not** ask: "Would you use an app that...?"
- Do **not** ask: "How much would you pay for...?" (test with a real pilot offer instead)
- Separate exact **observations** from your own **interpretation**.

## Post-call evidence scorecard
| Note | Type (Observed fact / Direct quote / Inference / Unknown) | Follow-up needed |
| --- | --- | --- |
| | | |
`,
  },
];

export type JourneyStepStatus = 'done' | 'in-progress' | 'ready';

export interface JourneyProgressInput {
  savedOpportunities: number;
  validationWorkspaces: number;
  experimentsTotal: number;
  experimentsCompleted: number;
  decisionsLogged: number;
  reportsOrExportsReady: boolean;
}

export interface JourneyStepState {
  id: 'resources' | 'workspace' | 'result' | 'share' | 'upgrade';
  index: string;
  title: string;
  description: string;
  actionLabel: string;
  status: JourneyStepStatus;
  statusLabel: string;
}

export function evaluateJourneyProgress(input: JourneyProgressInput): JourneyStepState[] {
  const hasWorkspaceStart = input.savedOpportunities > 0 || input.validationWorkspaces > 0;
  const hasResult =
    input.validationWorkspaces > 0 && (input.experimentsTotal > 0 || input.decisionsLogged > 0);
  const hasShareOrReturn = input.experimentsCompleted > 0;

  return [
    {
      id: 'resources',
      index: '01',
      title: 'Useful free resources',
      description: 'Opportunity templates, validation checklists, and worked research examples — free with no account required.',
      actionLabel: 'Browse free templates',
      status: 'ready',
      statusLabel: 'No sign-in',
    },
    {
      id: 'workspace',
      index: '02',
      title: 'Start a free workspace',
      description: 'Save an opportunity from the Research library and create your first structured validation task.',
      actionLabel: 'Save & validate an idea',
      status: hasWorkspaceStart ? 'done' : 'ready',
      statusLabel: hasWorkspaceStart
        ? `${input.savedOpportunities} saved · ${input.validationWorkspaces} brief(s)`
        : 'Free tier',
    },
    {
      id: 'result',
      index: '03',
      title: 'Get a useful result',
      description: 'Build a source-linked report and concrete action plan separating verified sources from guesses.',
      actionLabel: 'Open Reports',
      status: hasResult ? 'done' : hasWorkspaceStart ? 'in-progress' : 'ready',
      statusLabel: hasResult
        ? 'Report ready'
        : input.reportsOrExportsReady
          ? 'Sample ready'
          : 'Next step',
    },
    {
      id: 'share',
      index: '04',
      title: 'Share or return',
      description: 'Share a review packet with teammates or mentors, revisit aging evidence, and complete an experiment.',
      actionLabel: 'Open Experiments',
      status: hasShareOrReturn ? 'done' : input.experimentsTotal > 0 ? 'in-progress' : 'ready',
      statusLabel:
        input.experimentsCompleted > 0
          ? `${input.experimentsCompleted} completed`
          : `${input.experimentsTotal} active`,
    },
    {
      id: 'upgrade',
      index: '05',
      title: 'Upgrade when the value is clear',
      description: 'Keep the core loop free; pay only when you need deeper analysis, full library access, or ongoing team work.',
      actionLabel: 'Compare free vs. paid',
      status: 'ready',
      statusLabel: 'Quotes only',
    },
  ];
}

export function downloadFreeResource(resource: FreeResourceItem): void {
  const blob = new Blob([resource.content], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = resource.filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
