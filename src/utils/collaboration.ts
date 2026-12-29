import { safePersistJson, type SaveResult } from './workspaceBackup';

export const COLLABORATION_STORAGE_KEY = 'meridian_team_collab_v1';

export type TeamRole = 'owner' | 'editor' | 'reviewer' | 'mentor';

export interface TeamRoleMeta {
  label: string;
  shortNote: string;
  tone: string;
}

export const TEAM_ROLE_META: Record<TeamRole, TeamRoleMeta> = {
  owner: {
    label: 'Owner',
    shortNote: 'Finalizes decisions, exports packets, and manages roster.',
    tone: 'bg-[#E6F1EE] text-[#1C6055] border-[#C5DDD7]',
  },
  editor: {
    label: 'Editor',
    shortNote: 'Updates research claims, experiments, and draft briefs.',
    tone: 'bg-[#F2F3ED] text-[#172321] border-[#DCE2DC]',
  },
  reviewer: {
    label: 'Reviewer',
    shortNote: 'Leaves sourced review comments and checks unknowns.',
    tone: 'bg-[#FBF3EC] text-[#8A562B] border-[#E8D5C3]',
  },
  mentor: {
    label: 'Mentor',
    shortNote: 'Scores cohort rubrics and recommends next evidence steps.',
    tone: 'bg-[#F4F5F2] text-[#364440] border-[#D4DDD7]',
  },
};

export interface TeamMember {
  id: string;
  name: string;
  email: string;
  role: TeamRole;
  addedDate: string;
}

export type ReviewTargetType = 'opportunity' | 'experiment' | 'decision';

export const REVIEW_TARGET_META: Record<
  ReviewTargetType,
  { label: string; pillarLabel: string }
> = {
  opportunity: {
    label: 'Research & assumptions',
    pillarLabel: 'Source-linked research',
  },
  experiment: {
    label: 'Experiment',
    pillarLabel: 'Validation experiments',
  },
  decision: {
    label: 'Decision',
    pillarLabel: 'Decision history',
  },
};

export interface ReviewComment {
  id: string;
  authorName: string;
  authorRole: TeamRole;
  targetType: ReviewTargetType;
  targetLabel: string;
  body: string;
  createdAtIso: string;
  resolved: boolean;
}

export interface ProgramCohort {
  programName: string;
  cohortLabel: string;
  reviewDate: string;
  officeHoursNote: string;
}

export type MentorRecommendation =
  | 'proceed-pilot'
  | 'run-test'
  | 'narrow-wedge'
  | 'pause';

export const MENTOR_RECOMMENDATION_META: Record<
  MentorRecommendation,
  { label: string; tone: string }
> = {
  'proceed-pilot': {
    label: 'Proceed to pilot',
    tone: 'bg-[#E6F1EE] text-[#1C6055] border-[#C5DDD7]',
  },
  'run-test': {
    label: 'Run focused test first',
    tone: 'bg-[#FBF3EC] text-[#8A562B] border-[#E8D5C3]',
  },
  'narrow-wedge': {
    label: 'Narrow customer wedge',
    tone: 'bg-[#F2F3ED] text-[#172321] border-[#DCE2DC]',
  },
  pause: {
    label: 'Pause and archive',
    tone: 'bg-[#F8EDED] text-[#8A3B3B] border-[#E4C9C9]',
  },
};

export interface MentorReview {
  id: string;
  ideaLabel: string;
  mentorName: string;
  cohortLabel: string;
  date: string;
  /** 1 = Missing, 2 = Partial, 3 = Solid, 4 = Primary-verified */
  evidenceRigor: number;
  /** 1 = Untested, 2 = Planned, 3 = Observations logged, 4 = Decisive test */
  experimentRigor: number;
  /** 1 = Unlogged, 2 = Informal, 3 = Reasoned, 4 = Assumption & change preserved */
  decisionRigor: number;
  biggestUnknown: string;
  feedback: string;
  recommendation: MentorRecommendation;
}

export interface CollaborationState {
  teamMembers: TeamMember[];
  comments: ReviewComment[];
  cohort: ProgramCohort;
  mentorReviews: MentorReview[];
  updatedAtIso: string;
}

export interface MentorRubricSummary {
  totalScore: number;
  maxScore: number;
  averageScore: number;
  readinessLabel: string;
  weakestDimension: string;
}

export interface CollaborationTriadSnapshot {
  workspaces: number;
  claims: number;
  experiments: number;
  decisions: number;
}

export interface MutationResult {
  ok: boolean;
  state: CollaborationState;
  error?: string;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function clampRubricScore(value: number): number {
  if (!Number.isFinite(value)) return 1;
  return Math.max(1, Math.min(4, Math.round(value)));
}

function makeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now().toString(36)}-${rand}`;
}

export function todayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

export function createSeedCollaborationState(): CollaborationState {
  const nowIso = new Date().toISOString();
  return {
    teamMembers: [
      {
        id: 'tm-owner',
        name: 'Workspace Owner',
        email: 'owner@example.com',
        role: 'owner',
        addedDate: '2026-04-02',
      },
      {
        id: 'tm-research',
        name: 'Research Partner',
        email: 'partner@example.com',
        role: 'editor',
        addedDate: '2026-04-06',
      },
      {
        id: 'tm-mentor',
        name: 'Program Mentor',
        email: 'mentor@example.com',
        role: 'mentor',
        addedDate: '2026-04-10',
      },
    ],
    comments: [
      {
        id: 'rc-1',
        authorName: 'Research Partner',
        authorRole: 'editor',
        targetType: 'opportunity',
        targetLabel: 'Primary demand claim',
        body: 'Verify whether compliance teams pay annually or per audit cycle before updating the willingness-to-pay assumption.',
        createdAtIso: '2026-04-11T14:20:00.000Z',
        resolved: false,
      },
      {
        id: 'rc-2',
        authorName: 'Program Mentor',
        authorRole: 'mentor',
        targetType: 'experiment',
        targetLabel: 'Buyer discovery interviews',
        body: 'Keep the next five calls focused on how teams solved the problem last quarter, not reactions to a feature pitch.',
        createdAtIso: '2026-04-12T09:45:00.000Z',
        resolved: false,
      },
    ],
    cohort: {
      programName: 'Example Founder Cohort',
      cohortLabel: 'Spring 2026 (Draft)',
      reviewDate: '2026-05-01',
      officeHoursNote:
        'Bring one source-linked claim table, at least two dated experiment observations, and one updated decision log entry.',
    },
    mentorReviews: [
      {
        id: 'mr-1',
        ideaLabel: 'Sample review template',
        mentorName: 'Program Mentor',
        cohortLabel: 'Spring 2026 (Draft)',
        date: '2026-04-12',
        evidenceRigor: 3,
        experimentRigor: 2,
        decisionRigor: 3,
        biggestUnknown: 'Whether mid-market buyers switch off spreadsheet workflows without an implementation partner.',
        feedback:
          'Good separation between sourced quotes and guesses. Complete the planned alternative-comparison test before locking scope.',
        recommendation: 'run-test',
      },
    ],
    updatedAtIso: nowIso,
  };
}

export function loadCollaborationState(): CollaborationState {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return createSeedCollaborationState();
    }
    const raw = window.localStorage.getItem(COLLABORATION_STORAGE_KEY);
    if (!raw) return createSeedCollaborationState();
    const parsed = JSON.parse(raw) as Partial<CollaborationState>;
    if (!parsed || typeof parsed !== 'object') return createSeedCollaborationState();
    const teamMembers = Array.isArray(parsed.teamMembers)
      ? parsed.teamMembers.filter(
          (m): m is TeamMember =>
            Boolean(m && typeof m.id === 'string' && typeof m.name === 'string' && typeof m.email === 'string')
        )
      : [];
    const comments = Array.isArray(parsed.comments)
      ? parsed.comments.filter(
          (c): c is ReviewComment =>
            Boolean(c && typeof c.id === 'string' && typeof c.body === 'string' && typeof c.targetLabel === 'string')
        )
      : [];
    const mentorReviews = Array.isArray(parsed.mentorReviews)
      ? parsed.mentorReviews
          .filter(
            (r): r is MentorReview =>
              Boolean(r && typeof r.id === 'string' && typeof r.ideaLabel === 'string' && typeof r.mentorName === 'string')
          )
          .map((r) => ({
            ...r,
            evidenceRigor: clampRubricScore(r.evidenceRigor),
            experimentRigor: clampRubricScore(r.experimentRigor),
            decisionRigor: clampRubricScore(r.decisionRigor),
          }))
      : [];
    const cohort: ProgramCohort = {
      programName: typeof parsed.cohort?.programName === 'string' ? parsed.cohort.programName : '',
      cohortLabel: typeof parsed.cohort?.cohortLabel === 'string' ? parsed.cohort.cohortLabel : '',
      reviewDate: typeof parsed.cohort?.reviewDate === 'string' ? parsed.cohort.reviewDate : '',
      officeHoursNote:
        typeof parsed.cohort?.officeHoursNote === 'string' ? parsed.cohort.officeHoursNote : '',
    };
    return {
      teamMembers,
      comments,
      cohort,
      mentorReviews,
      updatedAtIso:
        typeof parsed.updatedAtIso === 'string' ? parsed.updatedAtIso : new Date().toISOString(),
    };
  } catch {
    return createSeedCollaborationState();
  }
}

export function saveCollaborationStateSafe(state: CollaborationState): SaveResult {
  return safePersistJson(COLLABORATION_STORAGE_KEY, {
    ...state,
    updatedAtIso: new Date().toISOString(),
  });
}

export function addTeamMember(
  state: CollaborationState,
  input: { name: string; email: string; role: TeamRole; addedDate?: string }
): MutationResult {
  const name = input.name.trim();
  const email = input.email.trim().toLowerCase();
  if (!name) {
    return { ok: false, state, error: 'Enter a collaborator name.' };
  }
  if (!EMAIL_RE.test(email)) {
    return { ok: false, state, error: 'Enter a valid email address.' };
  }
  if (state.teamMembers.some((m) => m.email.toLowerCase() === email)) {
    return { ok: false, state, error: 'That email is already on the team roster.' };
  }
  const member: TeamMember = {
    id: makeId('tm'),
    name,
    email,
    role: input.role,
    addedDate: input.addedDate || todayIsoDate(),
  };
  return {
    ok: true,
    state: {
      ...state,
      teamMembers: [...state.teamMembers, member],
      updatedAtIso: new Date().toISOString(),
    },
  };
}

export function updateTeamMemberRole(
  state: CollaborationState,
  memberId: string,
  role: TeamRole
): CollaborationState {
  return {
    ...state,
    teamMembers: state.teamMembers.map((m) => (m.id === memberId ? { ...m, role } : m)),
    updatedAtIso: new Date().toISOString(),
  };
}

export function removeTeamMember(
  state: CollaborationState,
  memberId: string
): CollaborationState {
  return {
    ...state,
    teamMembers: state.teamMembers.filter((m) => m.id !== memberId),
    updatedAtIso: new Date().toISOString(),
  };
}

export function addReviewComment(
  state: CollaborationState,
  input: {
    authorName: string;
    authorRole: TeamRole;
    targetType: ReviewTargetType;
    targetLabel: string;
    body: string;
  }
): MutationResult {
  const authorName = input.authorName.trim() || 'Workspace Owner';
  const targetLabel = input.targetLabel.trim();
  const body = input.body.trim();
  if (!targetLabel) {
    return { ok: false, state, error: 'Specify which research claim, experiment, or decision this references.' };
  }
  if (!body) {
    return { ok: false, state, error: 'Write a review note before posting.' };
  }
  const comment: ReviewComment = {
    id: makeId('rc'),
    authorName,
    authorRole: input.authorRole,
    targetType: input.targetType,
    targetLabel,
    body,
    createdAtIso: new Date().toISOString(),
    resolved: false,
  };
  return {
    ok: true,
    state: {
      ...state,
      comments: [comment, ...state.comments],
      updatedAtIso: comment.createdAtIso,
    },
  };
}

export function toggleReviewCommentResolved(
  state: CollaborationState,
  commentId: string
): CollaborationState {
  return {
    ...state,
    comments: state.comments.map((c) =>
      c.id === commentId ? { ...c, resolved: !c.resolved } : c
    ),
    updatedAtIso: new Date().toISOString(),
  };
}

export function removeReviewComment(
  state: CollaborationState,
  commentId: string
): CollaborationState {
  return {
    ...state,
    comments: state.comments.filter((c) => c.id !== commentId),
    updatedAtIso: new Date().toISOString(),
  };
}

export function updateProgramCohort(
  state: CollaborationState,
  patch: Partial<ProgramCohort>
): CollaborationState {
  return {
    ...state,
    cohort: {
      programName: (patch.programName ?? state.cohort.programName).trimStart(),
      cohortLabel: (patch.cohortLabel ?? state.cohort.cohortLabel).trimStart(),
      reviewDate: (patch.reviewDate ?? state.cohort.reviewDate).trim(),
      officeHoursNote: (patch.officeHoursNote ?? state.cohort.officeHoursNote).trimStart(),
    },
    updatedAtIso: new Date().toISOString(),
  };
}

export function computeMentorRubricSummary(review: Pick<
  MentorReview,
  'evidenceRigor' | 'experimentRigor' | 'decisionRigor'
>): MentorRubricSummary {
  const e = clampRubricScore(review.evidenceRigor);
  const x = clampRubricScore(review.experimentRigor);
  const d = clampRubricScore(review.decisionRigor);
  const totalScore = e + x + d;
  const maxScore = 12;
  const averageScore = Math.round((totalScore / 3) * 10) / 10;

  let readinessLabel = 'Needs evidence first';
  if (totalScore >= 10) {
    readinessLabel = 'Strong evidence loop';
  } else if (totalScore >= 7) {
    readinessLabel = 'Developing loop';
  }

  let weakestDimension = 'Balanced across all three pillars';
  const minVal = Math.min(e, x, d);
  if (minVal < Math.max(e, x, d)) {
    if (e === minVal) weakestDimension = 'Source-linked research';
    else if (x === minVal) weakestDimension = 'Validation experiments';
    else weakestDimension = 'Decision history';
  }

  return {
    totalScore,
    maxScore,
    averageScore,
    readinessLabel,
    weakestDimension,
  };
}

export function addMentorReview(
  state: CollaborationState,
  input: {
    ideaLabel: string;
    mentorName: string;
    cohortLabel?: string;
    date?: string;
    evidenceRigor: number;
    experimentRigor: number;
    decisionRigor: number;
    biggestUnknown: string;
    feedback: string;
    recommendation: MentorRecommendation;
  }
): MutationResult {
  const ideaLabel = input.ideaLabel.trim();
  const mentorName = input.mentorName.trim();
  if (!ideaLabel) {
    return { ok: false, state, error: 'Name the idea or project being reviewed.' };
  }
  if (!mentorName) {
    return { ok: false, state, error: 'Enter the mentor or reviewer name.' };
  }
  const review: MentorReview = {
    id: makeId('mr'),
    ideaLabel,
    mentorName,
    cohortLabel: (input.cohortLabel ?? state.cohort.cohortLabel).trim(),
    date: input.date || todayIsoDate(),
    evidenceRigor: clampRubricScore(input.evidenceRigor),
    experimentRigor: clampRubricScore(input.experimentRigor),
    decisionRigor: clampRubricScore(input.decisionRigor),
    biggestUnknown: input.biggestUnknown.trim(),
    feedback: input.feedback.trim(),
    recommendation: input.recommendation,
  };
  return {
    ok: true,
    state: {
      ...state,
      mentorReviews: [review, ...state.mentorReviews],
      updatedAtIso: new Date().toISOString(),
    },
  };
}

export function removeMentorReview(
  state: CollaborationState,
  reviewId: string
): CollaborationState {
  return {
    ...state,
    mentorReviews: state.mentorReviews.filter((r) => r.id !== reviewId),
    updatedAtIso: new Date().toISOString(),
  };
}

export function buildTeamMentorPacketMarkdown(
  state: CollaborationState,
  triad?: CollaborationTriadSnapshot
): string {
  const exported = new Date().toISOString().slice(0, 10);
  const lines: string[] = [
    '# Meridian Team & Mentor Review Packet',
    '',
    `- Exported: ${exported}`,
    `- Program: ${state.cohort.programName || 'Not set'}`,
    `- Cohort: ${state.cohort.cohortLabel || 'Not set'}`,
    `- Review date: ${state.cohort.reviewDate || 'Not scheduled'}`,
    '',
    '> Note: Generated from local workspace state for sharing during team reviews or cohort office hours. Does not represent live multi-user cloud synchronization.',
    '',
  ];

  if (triad) {
    lines.push(
      '## Signature Three-Part Evidence Summary',
      '',
      `- Source-linked research: ${triad.workspaces} workspace(s), ${triad.claims} tracked claim(s)`,
      `- Validation experiments: ${triad.experiments} experiment(s)`,
      `- Decision history: ${triad.decisions} journal entry(ies)`,
      ''
    );
  }

  if (state.cohort.officeHoursNote.trim()) {
    lines.push(
      '## Cohort Office Hours Brief',
      '',
      state.cohort.officeHoursNote.trim(),
      ''
    );
  }

  lines.push('## Team & Reviewer Roster', '');
  if (state.teamMembers.length === 0) {
    lines.push('_No team members listed._', '');
  } else {
    for (const member of state.teamMembers) {
      lines.push(
        `- **${member.name}** (${TEAM_ROLE_META[member.role].label}) — ${member.email} · added ${member.addedDate}`
      );
    }
    lines.push('');
  }

  lines.push('## Review Threads', '');
  if (state.comments.length === 0) {
    lines.push('_No review notes recorded._', '');
  } else {
    for (const c of state.comments) {
      const status = c.resolved ? 'Resolved' : 'Open';
      const pillar = REVIEW_TARGET_META[c.targetType].pillarLabel;
      lines.push(
        `### [${status}] ${pillar}: ${c.targetLabel}`,
        `- By: ${c.authorName} (${TEAM_ROLE_META[c.authorRole].label}) · ${c.createdAtIso.slice(0, 10)}`,
        `- Note: ${c.body}`,
        ''
      );
    }
  }

  lines.push('## Mentor Rubric Evaluations', '');
  if (state.mentorReviews.length === 0) {
    lines.push('_No mentor evaluations logged yet._', '');
  } else {
    for (const r of state.mentorReviews) {
      const summary = computeMentorRubricSummary(r);
      const rec = MENTOR_RECOMMENDATION_META[r.recommendation].label;
      lines.push(
        `### ${r.ideaLabel} (${r.date})`,
        `- Mentor: ${r.mentorName}${r.cohortLabel ? ` · ${r.cohortLabel}` : ''}`,
        `- Recommendation: **${rec}**`,
        `- Rubric total: **${summary.totalScore} / ${summary.maxScore}** (${summary.readinessLabel})`,
        `  - Source-linked research rigor: ${r.evidenceRigor}/4`,
        `  - Validation experiments rigor: ${r.experimentRigor}/4`,
        `  - Decision history rigor: ${r.decisionRigor}/4`,
        `- Weakest area: ${summary.weakestDimension}`,
        `- Biggest unknown: ${r.biggestUnknown || 'None noted'}`,
        `- Feedback: ${r.feedback || 'None noted'}`,
        ''
      );
    }
  }

  return lines.join('\n');
}
