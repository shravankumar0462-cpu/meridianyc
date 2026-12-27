export interface PlaybookTask {
  id: string;
  label: string;
}

export interface PlaybookStage {
  id: string;
  stepNumber: string;
  title: string;
  timeframe: string;
  goal: string;
  principle: string;
  tasks: PlaybookTask[];
  actionLabel: string;
  actionTarget: 'matchmaker' | 'arena' | 'directory' | 'workspace' | 'advisor' | 'readiness';
}

export const OFFICIAL_YC_RESOURCES: Array<{
  id: string;
  label: string;
  description: string;
  url: string;
}> = [
  {
    id: 'rfs',
    label: 'Official Request for Startups',
    description: 'Latest problem statements published by Y Combinator partners.',
    url: 'https://www.ycombinator.com/rfs',
  },
  {
    id: 'library',
    label: 'YC Startup Library',
    description: 'Essays, talks, and frameworks from YC partners and founders.',
    url: 'https://www.ycombinator.com/library',
  },
  {
    id: 'companies',
    label: 'YC Company Directory',
    description: 'Searchable archive of funded YC companies across every batch.',
    url: 'https://www.ycombinator.com/companies',
  },
  {
    id: 'school',
    label: 'Startup School',
    description: 'Free weekly founder updates, co-founder matching, and curriculum.',
    url: 'https://www.startupschool.org/',
  },
  {
    id: 'blog',
    label: 'YC Official Blog',
    description: 'Announcements, batch news, and partner essays.',
    url: 'https://www.ycombinator.com/blog',
  },
  {
    id: 'hn',
    label: 'Hacker News',
    description: 'Real-time Launch HN posts and technical founder discussions.',
    url: 'https://news.ycombinator.com/',
  },
];

export const STARTUP_PLAYBOOK_STAGES: PlaybookStage[] = [
  {
    id: 'problem',
    stepNumber: '01',
    title: 'Find a Real, Expensive Problem',
    timeframe: 'Days 1–3',
    goal: 'Choose a narrow problem buyers already spend money or hours trying to fix.',
    principle: 'Make something people urgently need — not a solution hunting for a problem.',
    tasks: [
      { id: 'p-1', label: 'Run the Matchmaker and shortlist 2 high-conviction tracks' },
      { id: 'p-2', label: 'Write a 1-sentence buyer + painful bottleneck statement' },
      { id: 'p-3', label: 'Verify 3 competitors and note what customers dislike about them' },
    ],
    actionLabel: 'Open Matchmaker',
    actionTarget: 'matchmaker',
  },
  {
    id: 'interviews',
    stepNumber: '02',
    title: 'Talk to 15 Target Users',
    timeframe: 'Days 4–7',
    goal: 'Collect evidence of frequency, current workaround cost, and buying urgency.',
    principle: 'Ask about past behavior and dollars spent — never "would you use this?"',
    tasks: [
      { id: 'i-1', label: 'Publish a 4-question Google Form intake in Workspace' },
      { id: 'i-2', label: 'Complete at least 10 live buyer calls or async interviews' },
      { id: 'i-3', label: 'Rank the top 1 pain point mentioned in 60%+ of interviews' },
    ],
    actionLabel: 'Launch Intake Form',
    actionTarget: 'workspace',
  },
  {
    id: 'mvp',
    stepNumber: '03',
    title: 'Ship a Focused MVP in 7 Days',
    timeframe: 'Week 2',
    goal: 'Deliver one working outcome that removes the buyer’s #1 manual bottleneck.',
    principle: 'Cut 80% of nice-to-haves. Solve the core painful workflow end to end.',
    tasks: [
      { id: 'm-1', label: 'Draft a crisp 90-day scope memo with Strategy Advisor' },
      { id: 'm-2', label: 'Build only the core loop needed for a real user to succeed' },
      { id: 'm-3', label: 'Post your Launch update in Community Hub for fast teardown' },
    ],
    actionLabel: 'Draft Scope Memo',
    actionTarget: 'advisor',
  },
  {
    id: 'customers',
    stepNumber: '04',
    title: 'Win First 10 Paying Customers',
    timeframe: 'Weeks 3–4',
    goal: 'Convert pilot conversations into real revenue or signed commitments.',
    principle: 'Charge early. Free praise is cheap; paid usage proves real priority.',
    tasks: [
      { id: 'c-1', label: 'Add 15 qualified leads into your Workspace CRM pipeline' },
      { id: 'c-2', label: 'Send a clear paid pilot offer with explicit onboarding scope' },
      { id: 'c-3', label: 'Do hands-on onboarding for your first 3–10 paying teams' },
    ],
    actionLabel: 'Open CRM Pipeline',
    actionTarget: 'workspace',
  },
  {
    id: 'retention',
    stepNumber: '05',
    title: 'Measure Weekly Retention & Iterate',
    timeframe: 'Month 2',
    goal: 'Watch whether users return organically every week without nudges.',
    principle: 'Retention beats signups. Fix drop-offs before spending on growth.',
    tasks: [
      { id: 'r-1', label: 'Define your single North Star weekly active outcome metric' },
      { id: 'r-2', label: 'Check in weekly with churned or inactive trial users' },
      { id: 'r-3', label: 'Claim your track in Arena and log weekly progress streaks' },
    ],
    actionLabel: 'Check In & Arena',
    actionTarget: 'arena',
  },
  {
    id: 'scale',
    stepNumber: '06',
    title: 'Automate & Scale Distribution',
    timeframe: 'Month 3+',
    goal: 'Turn repeatable wins into predictable pipeline, referrals, and revenue.',
    principle: 'Scale what already works manually with clean automations and crisp metrics.',
    tasks: [
      { id: 's-1', label: 'Enable automated weekly digest and deal-brief rules in Workspace' },
      { id: 's-2', label: 'Export your thesis & readiness report to share with advisors' },
      { id: 's-3', label: 'Run the Launch Readiness check to pinpoint the next bottleneck' },
    ],
    actionLabel: 'Run Readiness Check',
    actionTarget: 'readiness',
  },
];

export const AUTOMATION_BLUEPRINTS: Array<{
  id: string;
  name: string;
  triggerLabel: string;
  outputLabel: string;
  description: string;
  tierLabel: 'Starter+' | 'Growth';
}> = [
  {
    id: 'auto-weekly-rfs',
    name: 'Weekly YC Track Digest',
    triggerLabel: 'Every Monday 09:00 UTC',
    outputLabel: 'Scored thesis summary + top 3 buyer wedges',
    description: 'Summarizes new weekly drops against your saved focus area and sends a crisp executive brief.',
    tierLabel: 'Starter+',
  },
  {
    id: 'auto-form-crm',
    name: 'Form Intake → CRM Brief',
    triggerLabel: 'On new Google Form response',
    outputLabel: 'Structured lead card + discovery questions',
    description: 'Turns raw buyer responses into prioritized pipeline deals ready for outbound or calls.',
    tierLabel: 'Starter+',
  },
  {
    id: 'auto-deal-stage',
    name: 'Deal Stage Execution Brief',
    triggerLabel: 'When deal moves to Diligence',
    outputLabel: 'Objection matrix + 30-day pilot scope',
    description: 'Generates buyer-specific risk counters and onboarding scope the instant a prospect warms up.',
    tierLabel: 'Growth',
  },
  {
    id: 'auto-compliance',
    name: 'Risk & Security Gate Audit',
    triggerLabel: 'Before pilot launch',
    outputLabel: 'Checklist covering privacy, billing & controls',
    description: 'Flags data-handling, regulatory, and security prerequisites before onboarding paid customers.',
    tierLabel: 'Growth',
  },
];

export function computePlaybookProgress(completedTaskIds: readonly string[]): {
  completedCount: number;
  totalCount: number;
  percent: number;
  stageCompletion: Record<string, { done: number; total: number }>;
} {
  const doneSet = new Set(completedTaskIds);
  let completedCount = 0;
  let totalCount = 0;
  const stageCompletion: Record<string, { done: number; total: number }> = {};

  for (const stage of STARTUP_PLAYBOOK_STAGES) {
    let stageDone = 0;
    for (const task of stage.tasks) {
      totalCount += 1;
      if (doneSet.has(task.id)) {
        completedCount += 1;
        stageDone += 1;
      }
    }
    stageCompletion[stage.id] = { done: stageDone, total: stage.tasks.length };
  }

  const percent = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;
  return { completedCount, totalCount, percent, stageCompletion };
}
