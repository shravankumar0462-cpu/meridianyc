export type DecisionOutcomeType =
  | 'pending'
  | 'go'
  | 'narrow'
  | 'pause'
  | 'pivot'
  | 'stop';

export interface DecisionRevision {
  id: string;
  date: string; // YYYY-MM-DD
  whatChanged: string;
  evidenceAdded: string;
  decisionMade: DecisionOutcomeType;
  reason: string;
  nextReviewDate: string; // YYYY-MM-DD or ''
}

export interface JournalDecision {
  id: string;
  title: string;
  ideaLabel: string;
  isExample?: boolean;
  createdDate: string; // YYYY-MM-DD
  originalAssumption: string;
  evidenceAtTime: string;
  whatChanged: string;
  decisionMade: DecisionOutcomeType;
  reason: string;
  nextReviewDate: string; // YYYY-MM-DD or ''
  revisions: DecisionRevision[];
  updatedAtIso: string;
}

export type ReviewDueState = 'overdue' | 'due-soon' | 'scheduled' | 'closed' | 'none';

export interface JournalFilters {
  query?: string;
  outcome?: DecisionOutcomeType | 'all';
  reviewFilter?: 'all' | 'due-soon' | 'overdue' | 'pending';
  nowIso?: string;
}

export interface JournalSummary {
  total: number;
  pending: number;
  overdueReview: number;
  dueSoonReview: number;
  revisionsTotal: number;
}

export const DECISION_JOURNAL_STORAGE_KEY = 'meridian_decision_journal_v1';

export const DECISION_OUTCOME_META: Record<
  DecisionOutcomeType,
  { label: string; shortLabel: string; className: string }
> = {
  pending: {
    label: 'Pending evidence',
    shortLabel: 'Pending',
    className: 'bg-[#EAECE5] text-[#364440] border-[#C6CFC7] dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700',
  },
  go: {
    label: 'Go — proceed',
    shortLabel: 'Go',
    className: 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/60',
  },
  narrow: {
    label: 'Narrow scope',
    shortLabel: 'Narrow',
    className: 'bg-sky-50 text-sky-800 border-sky-200 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-800/60',
  },
  pause: {
    label: 'Pause',
    shortLabel: 'Pause',
    className: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/60',
  },
  pivot: {
    label: 'Pivot approach',
    shortLabel: 'Pivot',
    className: 'bg-violet-50 text-violet-800 border-violet-200 dark:bg-violet-950/40 dark:text-violet-300 dark:border-violet-800/60',
  },
  stop: {
    label: 'Stop / kill idea',
    shortLabel: 'Stop',
    className: 'bg-red-50 text-red-800 border-red-200 dark:bg-red-950/40 dark:text-red-300 dark:border-red-800/60',
  },
};

export const DECISION_OUTCOME_OPTIONS: ReadonlyArray<DecisionOutcomeType> = [
  'pending',
  'go',
  'narrow',
  'pause',
  'pivot',
  'stop',
];

function addDays(baseIso: string, days: number): string {
  const ms = Date.parse(`${baseIso.slice(0, 10)}T00:00:00Z`);
  if (!Number.isFinite(ms)) return baseIso.slice(0, 10);
  return new Date(ms + days * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

export function buildStarterJournalEntries(
  nowIso: string = new Date().toISOString()
): JournalDecision[] {
  const today = nowIso.slice(0, 10);
  return [
    {
      id: 'dec-example-permit-wedge',
      title: 'Narrow municipal permitting wedge to residential solar',
      ideaLabel: 'AI for Municipal Governments',
      isExample: true,
      createdDate: addDays(nowIso, -18),
      originalAssumption:
        'Mid-sized cities would buy a single platform covering all zoning, building, and commercial permits simultaneously.',
      evidenceAtTime:
        'Initial thesis notes and public permitting cycle-time reports flagged broad multi-week review backlogs.',
      whatChanged:
        'After 6 planning-director interviews, commercial reviews required custom GIS integrations while residential solar followed standardized checklists.',
      decisionMade: 'narrow',
      reason:
        'Focusing on residential solar plan checks cuts procurement risk and lets a small team validate accuracy against public checklists in 30 days.',
      nextReviewDate: addDays(nowIso, 21),
      revisions: [
        {
          id: 'rev-seed-1',
          date: addDays(nowIso, -18),
          whatChanged: 'Logged initial thesis before buyer calls.',
          evidenceAdded: 'Public permitting cycle-time PDFs.',
          decisionMade: 'pending',
          reason: 'Need primary planning-office interviews before committing build scope.',
          nextReviewDate: addDays(nowIso, -4),
        },
      ],
      updatedAtIso: nowIso,
    },
    {
      id: 'dec-example-editorial-plugin',
      title: 'Standalone writing model vs. workflow plugin',
      ideaLabel: 'Better-Writing LLMs',
      isExample: true,
      createdDate: addDays(nowIso, -9),
      originalAssumption:
        'Editorial teams will switch into a dedicated writing app if prose quality is noticeably cleaner.',
      evidenceAtTime:
        'Anecdotal complaints about repetitive AI phrasing in Hacker News threads; zero controlled retention tests yet.',
      whatChanged:
        'First 3 editor chats revealed strong friction leaving Google Docs / Notion even when drafts were better.',
      decisionMade: 'pending',
      reason:
        'Waiting on 5 more buyer conversations and a lightweight plugin test before committing to standalone editor infrastructure.',
      nextReviewDate: addDays(nowIso, 5),
      revisions: [],
      updatedAtIso: `${today}T00:00:00.000Z`,
    },
  ];
}

export function getReviewDueState(
  nextReviewDate: string,
  decisionMade: DecisionOutcomeType,
  nowIso: string = new Date().toISOString()
): ReviewDueState {
  if (decisionMade === 'stop') return 'closed';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(nextReviewDate)) return 'none';
  const dueMs = Date.parse(`${nextReviewDate}T00:00:00Z`);
  const nowMs = Date.parse(`${nowIso.slice(0, 10)}T00:00:00Z`);
  if (!Number.isFinite(dueMs) || !Number.isFinite(nowMs)) return 'none';
  const diffDays = (dueMs - nowMs) / (1000 * 60 * 60 * 24);
  if (diffDays < 0) return 'overdue';
  if (diffDays <= 7) return 'due-soon';
  return 'scheduled';
}

export function summarizeJournal(
  entries: readonly JournalDecision[],
  nowIso: string = new Date().toISOString()
): JournalSummary {
  let pending = 0;
  let overdueReview = 0;
  let dueSoonReview = 0;
  let revisionsTotal = 0;

  for (const entry of entries) {
    if (entry.decisionMade === 'pending') pending += 1;
    const due = getReviewDueState(entry.nextReviewDate, entry.decisionMade, nowIso);
    if (due === 'overdue') overdueReview += 1;
    if (due === 'due-soon') dueSoonReview += 1;
    revisionsTotal += entry.revisions.length;
  }

  return {
    total: entries.length,
    pending,
    overdueReview,
    dueSoonReview,
    revisionsTotal,
  };
}

export function filterJournalEntries(
  entries: readonly JournalDecision[],
  filters: JournalFilters
): JournalDecision[] {
  const q = (filters.query ?? '').trim().toLowerCase();
  const nowIso = filters.nowIso ?? new Date().toISOString();

  return entries.filter((entry) => {
    if (filters.outcome && filters.outcome !== 'all' && entry.decisionMade !== filters.outcome) {
      return false;
    }
    if (filters.reviewFilter && filters.reviewFilter !== 'all') {
      const due = getReviewDueState(entry.nextReviewDate, entry.decisionMade, nowIso);
      if (filters.reviewFilter === 'pending' && entry.decisionMade !== 'pending') return false;
      if (filters.reviewFilter === 'overdue' && due !== 'overdue') return false;
      if (filters.reviewFilter === 'due-soon' && due !== 'overdue' && due !== 'due-soon') {
        return false;
      }
    }
    if (q) {
      const hay = `${entry.title} ${entry.ideaLabel} ${entry.originalAssumption} ${entry.evidenceAtTime} ${entry.whatChanged} ${entry.reason} ${DECISION_OUTCOME_META[entry.decisionMade].label}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

export function createJournalDecision(input: {
  title: string;
  ideaLabel?: string;
  originalAssumption: string;
  evidenceAtTime: string;
  whatChanged?: string;
  decisionMade: DecisionOutcomeType;
  reason: string;
  nextReviewDate: string;
  nowIso?: string;
}): JournalDecision {
  const nowIso = input.nowIso ?? new Date().toISOString();
  const today = nowIso.slice(0, 10);
  return {
    id: `dec-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    title: input.title.trim(),
    ideaLabel: (input.ideaLabel ?? '').trim(),
    createdDate: today,
    originalAssumption: input.originalAssumption.trim(),
    evidenceAtTime: input.evidenceAtTime.trim(),
    whatChanged: (input.whatChanged ?? '').trim() || 'Initial decision record — no changes logged yet.',
    decisionMade: input.decisionMade,
    reason: input.reason.trim(),
    nextReviewDate: input.nextReviewDate,
    revisions: [],
    updatedAtIso: nowIso,
  };
}

/**
 * Preserves the original assumption and appends the previous decision state into revisions
 * before recording what changed, the updated decision, reason, and next review date.
 */
export function appendDecisionReview(
  entry: JournalDecision,
  update: {
    whatChanged: string;
    evidenceAdded?: string;
    decisionMade: DecisionOutcomeType;
    reason: string;
    nextReviewDate: string;
    nowIso?: string;
  }
): JournalDecision {
  const nowIso = update.nowIso ?? new Date().toISOString();
  const today = nowIso.slice(0, 10);

  const priorSnapshot: DecisionRevision = {
    id: `rev-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
    date: entry.updatedAtIso.slice(0, 10) || entry.createdDate,
    whatChanged: entry.whatChanged,
    evidenceAdded: update.evidenceAdded?.trim() || entry.evidenceAtTime,
    decisionMade: entry.decisionMade,
    reason: entry.reason,
    nextReviewDate: entry.nextReviewDate,
  };

  return {
    ...entry,
    // originalAssumption is intentionally preserved unchanged
    whatChanged: update.whatChanged.trim(),
    evidenceAtTime: update.evidenceAdded?.trim()
      ? `${entry.evidenceAtTime}\n[${today}] ${update.evidenceAdded.trim()}`
      : entry.evidenceAtTime,
    decisionMade: update.decisionMade,
    reason: update.reason.trim(),
    nextReviewDate: update.nextReviewDate,
    revisions: [priorSnapshot, ...entry.revisions],
    updatedAtIso: nowIso,
  };
}

export function exportDecisionJournalMarkdown(entries: readonly JournalDecision[]): string {
  const lines: string[] = [
    '# Meridian — Decision Journal',
    '',
    `Exported ${new Date().toISOString().slice(0, 10)} · ${entries.length} recorded decision${entries.length === 1 ? '' : 's'}`,
    '',
  ];

  for (const entry of entries) {
    lines.push(
      `## ${entry.title}`,
      `- **Idea:** ${entry.ideaLabel || 'General'} · **Logged:** ${entry.createdDate}`,
      `- **Decision made:** ${DECISION_OUTCOME_META[entry.decisionMade].label}`,
      `- **Next review date:** ${entry.nextReviewDate || '_none set_'}`,
      '',
      `**Original assumption:** ${entry.originalAssumption || '_not recorded_'}`,
      '',
      `**Evidence available at the time:**\n${entry.evidenceAtTime || '_not recorded_'}`,
      '',
      `**What changed:** ${entry.whatChanged || '_nothing recorded_'}`,
      '',
      `**Reason for decision:** ${entry.reason || '_not recorded_'}`
    );

    if (entry.revisions.length > 0) {
      lines.push('', '### Earlier snapshots');
      for (const rev of entry.revisions) {
        lines.push(
          `- **${rev.date} · ${DECISION_OUTCOME_META[rev.decisionMade].shortLabel}** — ${rev.reason} _(Changed: ${rev.whatChanged})_`
        );
      }
    }

    lines.push('', '---', '');
  }

  return lines.join('\n');
}

export function loadJournalEntries(): JournalDecision[] {
  try {
    if (typeof window === 'undefined') return buildStarterJournalEntries();
    const raw = window.localStorage.getItem(DECISION_JOURNAL_STORAGE_KEY);
    if (!raw) return buildStarterJournalEntries();
    const parsed = JSON.parse(raw) as JournalDecision[];
    if (!Array.isArray(parsed)) return buildStarterJournalEntries();
    return parsed.filter(
      (e) => e && typeof e.id === 'string' && typeof e.title === 'string'
    );
  } catch {
    return buildStarterJournalEntries();
  }
}

export function saveJournalEntriesSafe(
  entries: readonly JournalDecision[]
): { ok: boolean; savedAtIso: string; error?: string } {
  const savedAtIso = new Date().toISOString();
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return { ok: false, savedAtIso, error: 'Browser storage unavailable.' };
    }
    window.localStorage.setItem(DECISION_JOURNAL_STORAGE_KEY, JSON.stringify(entries));
    return { ok: true, savedAtIso };
  } catch (err) {
    return {
      ok: false,
      savedAtIso,
      error: err instanceof Error ? err.message : 'Unable to save decision journal locally.',
    };
  }
}

export function saveJournalEntries(entries: readonly JournalDecision[]): void {
  saveJournalEntriesSafe(entries);
}

export function getDecisionsDueForReview(
  entries: readonly JournalDecision[],
  nowIso: string = new Date().toISOString(),
  limit = 4
): JournalDecision[] {
  return entries
    .filter((entry) => {
      if (entry.decisionMade === 'stop') return false;
      const due = getReviewDueState(entry.nextReviewDate, entry.decisionMade, nowIso);
      return entry.decisionMade === 'pending' || due === 'overdue' || due === 'due-soon';
    })
    .sort((a, b) => (a.nextReviewDate || '9999-99-99').localeCompare(b.nextReviewDate || '9999-99-99'))
    .slice(0, limit);
}
