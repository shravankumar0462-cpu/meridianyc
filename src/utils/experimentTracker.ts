import { escapeCsvCell } from './saas';

export type TrackedExperimentStatus =
  | 'not-started'
  | 'planned'
  | 'in-progress'
  | 'completed';

export type TrackedExperimentResult =
  | 'not-yet-tested'
  | 'research-underway'
  | 'awaiting-results'
  | 'validated'
  | 'invalidated'
  | 'inconclusive';

export interface TrackedExperiment {
  id: string;
  title: string;
  ideaLabel: string;
  hypothesis: string;
  status: TrackedExperimentStatus;
  dueDate: string; // YYYY-MM-DD or ''
  observations: string;
  result: TrackedExperimentResult;
  resultSummary: string;
  updatedAtIso: string;
}

export type DueState = 'overdue' | 'due-soon' | 'scheduled' | 'done' | 'none';

export interface ExperimentFilters {
  query?: string;
  status?: TrackedExperimentStatus | 'all';
  dueFilter?: 'all' | 'overdue' | 'due-soon';
  nowIso?: string;
}

export interface ExperimentSummary {
  total: number;
  notStarted: number;
  planned: number;
  inProgress: number;
  completed: number;
  overdue: number;
  dueSoon: number;
  validated: number;
  invalidated: number;
}

export const EXPERIMENT_TRACKER_STORAGE_KEY = 'meridian_experiment_tracker_v1';

export const EXPERIMENT_STATUS_META: Record<
  TrackedExperimentStatus,
  { label: string; className: string }
> = {
  'not-started': {
    label: 'Not started',
    className: 'bg-[#EAECE5] text-[#364440] border-[#C6CFC7] dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700',
  },
  planned: {
    label: 'Planned',
    className: 'bg-sky-50 text-sky-800 border-sky-200 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-800/60',
  },
  'in-progress': {
    label: 'In progress',
    className: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/60',
  },
  completed: {
    label: 'Completed',
    className: 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/60',
  },
};

export const EXPERIMENT_RESULT_META: Record<
  TrackedExperimentResult,
  { label: string; className: string }
> = {
  'not-yet-tested': {
    label: 'Not yet tested',
    className: 'text-[#68736F]',
  },
  'research-underway': {
    label: 'Research underway',
    className: 'text-[#8A562B]',
  },
  'awaiting-results': {
    label: 'Awaiting results',
    className: 'text-[#43504C]',
  },
  validated: {
    label: 'Validated',
    className: 'text-emerald-700 font-semibold',
  },
  invalidated: {
    label: 'Invalidated',
    className: 'text-red-700 font-semibold',
  },
  inconclusive: {
    label: 'Inconclusive',
    className: 'text-sky-700 font-semibold',
  },
};

export const TRACKED_STATUS_OPTIONS: ReadonlyArray<TrackedExperimentStatus> = [
  'not-started',
  'planned',
  'in-progress',
  'completed',
];

export const TRACKED_RESULT_OPTIONS: ReadonlyArray<TrackedExperimentResult> = [
  'not-yet-tested',
  'research-underway',
  'awaiting-results',
  'validated',
  'invalidated',
  'inconclusive',
];

export function addDaysIso(baseIso: string, days: number): string {
  const ms = Date.parse(`${baseIso.slice(0, 10)}T00:00:00Z`);
  if (!Number.isFinite(ms)) return baseIso.slice(0, 10);
  return new Date(ms + days * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

export function buildStarterExperiments(
  nowIso: string = new Date().toISOString()
): TrackedExperiment[] {
  const stamp = nowIso;
  return [
    {
      id: 'exp-seed-interviews',
      title: 'Interview potential customers',
      ideaLabel: 'Collaborative AI Workspaces',
      hypothesis: 'At least 4 of 10 target buyers experienced this workflow breakdown in the last 90 days.',
      status: 'planned',
      dueDate: addDaysIso(nowIso, 7),
      observations: '',
      result: 'not-yet-tested',
      resultSummary: 'Not yet tested',
      updatedAtIso: stamp,
    },
    {
      id: 'exp-seed-alternatives',
      title: 'Compare existing alternatives',
      ideaLabel: 'Collaborative AI Workspaces',
      hypothesis: 'Incumbent tools leave a repeatable manual gap teams actively pay to work around.',
      status: 'in-progress',
      dueDate: addDaysIso(nowIso, 4),
      observations: `[${nowIso.slice(0, 10)}] Comparing Notion, Slack threads, and manual copy-paste workflows across pricing and setup friction.`,
      result: 'research-underway',
      resultSummary: 'Research underway',
      updatedAtIso: stamp,
    },
    {
      id: 'exp-seed-landing',
      title: 'Test a landing-page message',
      ideaLabel: 'Collaborative AI Workspaces',
      hypothesis: 'Problem-focused headline earns more qualified waitlist replies than a feature-list headline.',
      status: 'not-started',
      dueDate: addDaysIso(nowIso, 14),
      observations: '',
      result: 'awaiting-results',
      resultSummary: 'Awaiting results',
      updatedAtIso: stamp,
    },
  ];
}

export function getDueState(
  dueDate: string,
  status: TrackedExperimentStatus,
  nowIso: string = new Date().toISOString()
): DueState {
  if (status === 'completed') return 'done';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dueDate)) return 'none';
  const dueMs = Date.parse(`${dueDate}T00:00:00Z`);
  const nowMs = Date.parse(`${nowIso.slice(0, 10)}T00:00:00Z`);
  if (!Number.isFinite(dueMs) || !Number.isFinite(nowMs)) return 'none';
  const diffDays = (dueMs - nowMs) / (1000 * 60 * 60 * 24);
  if (diffDays < 0) return 'overdue';
  if (diffDays <= 7) return 'due-soon';
  return 'scheduled';
}

export function summarizeExperiments(
  items: readonly TrackedExperiment[],
  nowIso: string = new Date().toISOString()
): ExperimentSummary {
  const summary: ExperimentSummary = {
    total: items.length,
    notStarted: 0,
    planned: 0,
    inProgress: 0,
    completed: 0,
    overdue: 0,
    dueSoon: 0,
    validated: 0,
    invalidated: 0,
  };

  for (const item of items) {
    if (item.status === 'not-started') summary.notStarted += 1;
    else if (item.status === 'planned') summary.planned += 1;
    else if (item.status === 'in-progress') summary.inProgress += 1;
    else summary.completed += 1;

    const due = getDueState(item.dueDate, item.status, nowIso);
    if (due === 'overdue') summary.overdue += 1;
    if (due === 'due-soon') summary.dueSoon += 1;

    if (item.result === 'validated') summary.validated += 1;
    if (item.result === 'invalidated') summary.invalidated += 1;
  }

  return summary;
}

export function filterExperiments(
  items: readonly TrackedExperiment[],
  filters: ExperimentFilters
): TrackedExperiment[] {
  const q = (filters.query ?? '').trim().toLowerCase();
  const nowIso = filters.nowIso ?? new Date().toISOString();

  return items.filter((item) => {
    if (filters.status && filters.status !== 'all' && item.status !== filters.status) {
      return false;
    }
    if (filters.dueFilter && filters.dueFilter !== 'all') {
      const due = getDueState(item.dueDate, item.status, nowIso);
      if (filters.dueFilter === 'overdue' && due !== 'overdue') return false;
      if (filters.dueFilter === 'due-soon' && due !== 'overdue' && due !== 'due-soon') {
        return false;
      }
    }
    if (q) {
      const hay = `${item.title} ${item.ideaLabel} ${item.hypothesis} ${item.observations} ${item.resultSummary} ${EXPERIMENT_STATUS_META[item.status].label} ${EXPERIMENT_RESULT_META[item.result].label}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

export function createExperiment(input: {
  title: string;
  ideaLabel?: string;
  hypothesis?: string;
  dueDate?: string;
  status?: TrackedExperimentStatus;
  nowIso?: string;
}): TrackedExperiment {
  const nowIso = input.nowIso ?? new Date().toISOString();
  const status = input.status ?? 'planned';
  const defaultResult: TrackedExperimentResult =
    status === 'in-progress'
      ? 'research-underway'
      : status === 'not-started'
        ? 'awaiting-results'
        : 'not-yet-tested';

  return {
    id: `exp-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    title: input.title.trim(),
    ideaLabel: (input.ideaLabel ?? '').trim(),
    hypothesis: (input.hypothesis ?? '').trim(),
    status,
    dueDate: input.dueDate ?? addDaysIso(nowIso, 7),
    observations: '',
    result: defaultResult,
    resultSummary: EXPERIMENT_RESULT_META[defaultResult].label,
    updatedAtIso: nowIso,
  };
}

const DEFAULT_RESULT_LABELS = new Set(
  Object.values(EXPERIMENT_RESULT_META).map((m) => m.label.toLowerCase())
);

export function markExperimentOutcome(
  item: TrackedExperiment,
  result: 'validated' | 'invalidated' | 'inconclusive',
  summaryNote?: string,
  nowIso: string = new Date().toISOString()
): TrackedExperiment {
  const trimmed = summaryNote?.trim() ?? '';
  const isStaleDefault = !trimmed || DEFAULT_RESULT_LABELS.has(trimmed.toLowerCase());
  return {
    ...item,
    status: 'completed',
    result,
    resultSummary: isStaleDefault ? EXPERIMENT_RESULT_META[result].label : trimmed,
    updatedAtIso: nowIso,
  };
}

export function exportExperimentsCsv(items: readonly TrackedExperiment[]): string {
  const header = [
    'Experiment',
    'Idea',
    'Status',
    'Due Date',
    'Result',
    'Result Summary',
    'Hypothesis',
    'Observations',
  ]
    .map(escapeCsvCell)
    .join(',');

  const rows = items.map((item) =>
    [
      item.title,
      item.ideaLabel,
      EXPERIMENT_STATUS_META[item.status].label,
      item.dueDate,
      EXPERIMENT_RESULT_META[item.result].label,
      item.resultSummary,
      item.hypothesis,
      item.observations.replace(/\n+/g, ' | '),
    ]
      .map(escapeCsvCell)
      .join(',')
  );

  return [header, ...rows].join('\n');
}

export function loadTrackedExperiments(): TrackedExperiment[] {
  try {
    if (typeof window === 'undefined') return buildStarterExperiments();
    const raw = window.localStorage.getItem(EXPERIMENT_TRACKER_STORAGE_KEY);
    if (!raw) return buildStarterExperiments();
    const parsed = JSON.parse(raw) as TrackedExperiment[];
    if (!Array.isArray(parsed)) return buildStarterExperiments();
    return parsed.filter(
      (item) => item && typeof item.id === 'string' && typeof item.title === 'string'
    );
  } catch {
    return buildStarterExperiments();
  }
}

export function saveTrackedExperimentsSafe(
  items: readonly TrackedExperiment[]
): { ok: boolean; savedAtIso: string; error?: string } {
  const savedAtIso = new Date().toISOString();
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return { ok: false, savedAtIso, error: 'Browser storage unavailable.' };
    }
    window.localStorage.setItem(EXPERIMENT_TRACKER_STORAGE_KEY, JSON.stringify(items));
    return { ok: true, savedAtIso };
  } catch (err) {
    return {
      ok: false,
      savedAtIso,
      error: err instanceof Error ? err.message : 'Unable to save experiments locally.',
    };
  }
}

export function saveTrackedExperiments(items: readonly TrackedExperiment[]): void {
  saveTrackedExperimentsSafe(items);
}

export function getDueTrackedExperiments(
  items: readonly TrackedExperiment[],
  nowIso: string = new Date().toISOString(),
  limit = 3
): TrackedExperiment[] {
  return items
    .filter((item) => item.status !== 'completed')
    .sort((a, b) => {
      if (!a.dueDate && !b.dueDate) return 0;
      if (!a.dueDate) return 1;
      if (!b.dueDate) return -1;
      return a.dueDate.localeCompare(b.dueDate);
    })
    .slice(0, limit);
}
