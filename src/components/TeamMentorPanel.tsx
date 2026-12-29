import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Circle,
  Download,
  FileText,
  GraduationCap,
  MessageSquare,
  Plus,
  Trash2,
  Users,
} from 'lucide-react';
import {
  MENTOR_RECOMMENDATION_META,
  REVIEW_TARGET_META,
  TEAM_ROLE_META,
  addMentorReview,
  addReviewComment,
  addTeamMember,
  buildTeamMentorPacketMarkdown,
  computeMentorRubricSummary,
  loadCollaborationState,
  removeMentorReview,
  removeReviewComment,
  removeTeamMember,
  saveCollaborationStateSafe,
  toggleReviewCommentResolved,
  updateProgramCohort,
  updateTeamMemberRole,
  type CollaborationState,
  type CollaborationTriadSnapshot,
  type MentorRecommendation,
  type ReviewTargetType,
  type TeamRole,
} from '../utils/collaboration';
import { formatSaveClock } from '../utils/workspaceBackup';
import { computeWorkspaceAudit, loadValidationWorkspaces } from '../utils/validationWorkspace';
import { loadTrackedExperiments } from '../utils/experimentTracker';
import { loadJournalEntries } from '../utils/decisionJournal';
import { EDITORIAL_MEDIA } from '../utils/editorialMedia';

type CollabSubTab = 'team' | 'mentor';

const ROLE_OPTIONS: TeamRole[] = ['owner', 'editor', 'reviewer', 'mentor'];
const TARGET_OPTIONS: ReviewTargetType[] = ['opportunity', 'experiment', 'decision'];
const RECOMMENDATION_OPTIONS: MentorRecommendation[] = [
  'proceed-pilot',
  'run-test',
  'narrow-wedge',
  'pause',
];

const RUBRIC_LABELS = [
  { key: 'evidenceRigor' as const, label: 'Source-linked research', hint: 'Claims tied to sources, dates & unknowns' },
  { key: 'experimentRigor' as const, label: 'Validation experiments', hint: 'Assumptions converted to dated buyer tests' },
  { key: 'decisionRigor' as const, label: 'Decision history', hint: 'Original assumption, shift & rationale saved' },
];

export function TeamMentorPanel() {
  const [subTab, setSubTab] = useState<CollabSubTab>('team');
  const [state, setState] = useState<CollaborationState>(() => loadCollaborationState());
  const [saveClock, setSaveClock] = useState<string>(() =>
    formatSaveClock(new Date().toISOString())
  );
  const [saveError, setSaveError] = useState<string | null>(null);
  const [exportNotice, setExportNotice] = useState<string | null>(null);

  // Team roster form
  const [memberName, setMemberName] = useState('');
  const [memberEmail, setMemberEmail] = useState('');
  const [memberRole, setMemberRole] = useState<TeamRole>('reviewer');
  const [memberError, setMemberError] = useState<string | null>(null);

  // Review thread form
  const [commentAuthor, setCommentAuthor] = useState(
    () => state.teamMembers[0]?.name || 'Workspace Owner'
  );
  const [commentRole, setCommentRole] = useState<TeamRole>(
    () => state.teamMembers[0]?.role || 'owner'
  );
  const [commentTargetType, setCommentTargetType] = useState<ReviewTargetType>('opportunity');
  const [commentTargetLabel, setCommentTargetLabel] = useState('');
  const [commentBody, setCommentBody] = useState('');
  const [commentError, setCommentError] = useState<string | null>(null);
  const [commentFilter, setCommentFilter] = useState<'all' | 'open' | 'resolved'>('all');

  // Mentor review form
  const [reviewIdea, setReviewIdea] = useState('');
  const [reviewMentor, setReviewMentor] = useState(
    () => state.teamMembers.find((m) => m.role === 'mentor')?.name || 'Program Mentor'
  );
  const [evidenceRigor, setEvidenceRigor] = useState(3);
  const [experimentRigor, setExperimentRigor] = useState(2);
  const [decisionRigor, setDecisionRigor] = useState(3);
  const [biggestUnknown, setBiggestUnknown] = useState('');
  const [mentorFeedback, setMentorFeedback] = useState('');
  const [recommendation, setRecommendation] = useState<MentorRecommendation>('run-test');
  const [reviewError, setReviewError] = useState<string | null>(null);

  const triadSnapshot = useMemo<CollaborationTriadSnapshot>(() => {
    try {
      const workspacesMap = loadValidationWorkspaces();
      const workspacesList = Object.values(workspacesMap);
      const claims = workspacesList.reduce(
        (sum, ws) => sum + computeWorkspaceAudit(ws).totalClaims,
        0
      );
      const experiments = loadTrackedExperiments().length;
      const decisions = loadJournalEntries().length;
      return {
        workspaces: workspacesList.length,
        claims,
        experiments,
        decisions,
      };
    } catch {
      return { workspaces: 0, claims: 0, experiments: 0, decisions: 0 };
    }
  }, []);

  const commit = (next: CollaborationState) => {
    setState(next);
    const result = saveCollaborationStateSafe(next);
    if (result.ok) {
      setSaveClock(formatSaveClock(result.savedAtIso));
      setSaveError(null);
    } else {
      setSaveError(result.error || 'Could not save locally.');
    }
  };

  const handleAddMember = (e: React.FormEvent) => {
    e.preventDefault();
    const res = addTeamMember(state, {
      name: memberName,
      email: memberEmail,
      role: memberRole,
    });
    if (!res.ok) {
      setMemberError(res.error || 'Check collaborator details.');
      return;
    }
    commit(res.state);
    setMemberName('');
    setMemberEmail('');
    setMemberRole('reviewer');
    setMemberError(null);
  };

  const handleAddComment = (e: React.FormEvent) => {
    e.preventDefault();
    const res = addReviewComment(state, {
      authorName: commentAuthor,
      authorRole: commentRole,
      targetType: commentTargetType,
      targetLabel: commentTargetLabel,
      body: commentBody,
    });
    if (!res.ok) {
      setCommentError(res.error || 'Unable to post review note.');
      return;
    }
    commit(res.state);
    setCommentTargetLabel('');
    setCommentBody('');
    setCommentError(null);
  };

  const handleAddMentorReview = (e: React.FormEvent) => {
    e.preventDefault();
    const res = addMentorReview(state, {
      ideaLabel: reviewIdea,
      mentorName: reviewMentor,
      cohortLabel: state.cohort.cohortLabel,
      evidenceRigor,
      experimentRigor,
      decisionRigor,
      biggestUnknown,
      feedback: mentorFeedback,
      recommendation,
    });
    if (!res.ok) {
      setReviewError(res.error || 'Unable to log mentor review.');
      return;
    }
    commit(res.state);
    setReviewIdea('');
    setBiggestUnknown('');
    setMentorFeedback('');
    setReviewError(null);
  };

  const handleExportPacket = () => {
    const md = buildTeamMentorPacketMarkdown(state, triadSnapshot);
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `meridian-team-mentor-packet-${new Date().toISOString().slice(0, 10)}.md`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    setExportNotice('Exported review packet (.md)');
    window.setTimeout(() => setExportNotice(null), 3000);
  };

  const filteredComments = useMemo(() => {
    if (commentFilter === 'open') return state.comments.filter((c) => !c.resolved);
    if (commentFilter === 'resolved') return state.comments.filter((c) => c.resolved);
    return state.comments;
  }, [commentFilter, state.comments]);

  const draftSummary = useMemo(
    () =>
      computeMentorRubricSummary({
        evidenceRigor,
        experimentRigor,
        decisionRigor,
      }),
    [evidenceRigor, experimentRigor, decisionRigor]
  );

  const openCommentsCount = state.comments.filter((c) => !c.resolved).length;

  return (
    <div className="space-y-6">
      {/* Top Workspace Strip */}
      <div className="rounded-2xl border border-[#DCE2DC] bg-white overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-8 p-6 sm:p-7 flex flex-col justify-between gap-5">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#68736F]">
                <span className="font-medium text-[#8A562B]">
                  Collaborative workspaces &amp; mentor workflows
                </span>
                <span>·</span>
                <span>{saveError ? 'Save issue' : `Saved locally · ${saveClock}`}</span>
              </div>
              <h2 className="text-2xl sm:text-3xl text-[#172321]">
                Small team reviews &amp; cohort rubrics
              </h2>
              <p className="text-sm text-[#43504C] leading-relaxed max-w-2xl">
                Coordinate roles, leave review notes directly on Meridian&apos;s three signature pillars, and run structured mentor office-hour evaluations with portable Markdown packets.
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#F2F3ED] border border-[#DCE2DC]">
                <button
                  type="button"
                  onClick={() => setSubTab('team')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                    subTab === 'team'
                      ? 'bg-white text-[#172321] border border-[#DCE2DC]'
                      : 'text-[#43504C] hover:text-[#172321] border border-transparent'
                  }`}
                >
                  <Users className="w-3.5 h-3.5" />
                  Small team ({state.teamMembers.length})
                </button>
                <button
                  type="button"
                  onClick={() => setSubTab('mentor')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                    subTab === 'mentor'
                      ? 'bg-white text-[#172321] border border-[#DCE2DC]'
                      : 'text-[#43504C] hover:text-[#172321] border border-transparent'
                  }`}
                >
                  <GraduationCap className="w-3.5 h-3.5" />
                  Mentor &amp; cohort ({state.mentorReviews.length})
                </button>
              </div>

              <div className="flex items-center gap-2">
                {exportNotice && (
                  <span className="text-xs font-medium text-[#24786A]">{exportNotice}</span>
                )}
                <button
                  type="button"
                  onClick={handleExportPacket}
                  className="h-9 px-4 rounded-xl bg-[#24786A] hover:bg-[#1C6055] text-white text-xs font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  Export Review Packet (.md)
                </button>
              </div>
            </div>
          </div>

          <div className="lg:col-span-4 relative h-[180px] lg:h-auto lg:min-h-[210px] border-t lg:border-t-0 lg:border-l border-[#DCE2DC] bg-[#EAECE5] overflow-hidden">
            <img
              src={
                subTab === 'team'
                  ? EDITORIAL_MEDIA.smallTeams.src
                  : EDITORIAL_MEDIA.workflowExecute.src
              }
              alt={
                subTab === 'team'
                  ? EDITORIAL_MEDIA.smallTeams.alt
                  : EDITORIAL_MEDIA.workflowExecute.alt
              }
              referrerPolicy="no-referrer"
              className="w-full h-full lg:absolute lg:inset-0 object-cover object-center"
            />
          </div>
        </div>
      </div>

      {/* Save error banner if storage fails */}
      {saveError && (
        <div className="rounded-xl border border-[#E4C9C9] bg-[#F8EDED] px-4 py-3 text-xs text-[#8A3B3B]">
          {saveError}
        </div>
      )}

      {/* Honest Scope & Signature Triad Strip */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
        <div className="rounded-xl border border-[#DCE2DC] bg-white p-4 space-y-1">
          <div className="text-[11px] font-medium text-[#68736F]">Source-linked research</div>
          <div className="text-lg font-semibold text-[#172321] tabular-nums">
            {triadSnapshot.claims} claims
          </div>
          <div className="text-[11px] text-[#68736F]">
            Across {triadSnapshot.workspaces} idea workspace(s)
          </div>
        </div>
        <div className="rounded-xl border border-[#DCE2DC] bg-white p-4 space-y-1">
          <div className="text-[11px] font-medium text-[#68736F]">Validation experiments</div>
          <div className="text-lg font-semibold text-[#172321] tabular-nums">
            {triadSnapshot.experiments} tests
          </div>
          <div className="text-[11px] text-[#68736F]">Dated hypotheses &amp; observations</div>
        </div>
        <div className="rounded-xl border border-[#DCE2DC] bg-white p-4 space-y-1">
          <div className="text-[11px] font-medium text-[#68736F]">Decision history</div>
          <div className="text-lg font-semibold text-[#172321] tabular-nums">
            {triadSnapshot.decisions} logged
          </div>
          <div className="text-[11px] text-[#68736F]">Assumptions &amp; rationale preserved</div>
        </div>
        <div className="rounded-xl border border-[#DCE2DC] bg-[#F2F3ED] p-4 space-y-1">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#8A562B]">
            <FileText className="w-3.5 h-3.5" />
            Local-first preview scope
          </div>
          <p className="text-[11px] text-[#43504C] leading-relaxed">
            Records save on this device and export as Markdown packets for review. Live multi-seat cloud sync is planned for institutional plans.
          </p>
        </div>
      </div>

      {subTab === 'team' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Team Roster Column */}
          <section className="lg:col-span-5 rounded-2xl border border-[#DCE2DC] bg-white p-6 space-y-5">
            <div className="space-y-1">
              <h3 className="text-xl text-[#172321]">Team &amp; reviewer roster</h3>
              <p className="text-xs text-[#68736F]">
                Assign clear responsibilities across research editors, reviewers, and mentors. Sample rows are editable or removable.
              </p>
            </div>

            <div className="space-y-2.5">
              {state.teamMembers.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[#DCE2DC] bg-[#F7F6F1] p-4 text-xs text-[#68736F]">
                  No collaborators added yet. Add a teammate, advisor, or mentor below.
                </div>
              ) : (
                state.teamMembers.map((member) => (
                  <div
                    key={member.id}
                    className="rounded-xl border border-[#DCE2DC] bg-[#FAFAF7] p-3.5 flex items-start justify-between gap-3"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="text-sm font-semibold text-[#172321] truncate">
                        {member.name}
                      </div>
                      <div className="text-xs text-[#68736F] truncate">{member.email}</div>
                      <div className="text-[11px] text-[#68736F] pt-0.5">
                        {TEAM_ROLE_META[member.role].shortNote}
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-1.5 shrink-0">
                      <select
                        aria-label={`Role for ${member.name}`}
                        value={member.role}
                        onChange={(e) =>
                          commit(
                            updateTeamMemberRole(
                              state,
                              member.id,
                              e.target.value as TeamRole
                            )
                          )
                        }
                        className={`text-[11px] font-medium px-2 py-1 rounded-lg border outline-none cursor-pointer ${
                          TEAM_ROLE_META[member.role].tone
                        }`}
                      >
                        {ROLE_OPTIONS.map((r) => (
                          <option key={r} value={r}>
                            {TEAM_ROLE_META[r].label}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => commit(removeTeamMember(state, member.id))}
                        aria-label={`Remove ${member.name}`}
                        className="text-[11px] text-[#68736F] hover:text-[#8A3B3B] inline-flex items-center gap-1 transition-colors"
                      >
                        <Trash2 className="w-3 h-3" />
                        Remove
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            <form
              onSubmit={handleAddMember}
              className="rounded-xl border border-[#DCE2DC] bg-[#F7F6F1] p-4 space-y-3"
            >
              <div className="text-xs font-semibold text-[#172321]">Add collaborator</div>
              <div className="grid grid-cols-1 gap-2.5">
                <input
                  type="text"
                  value={memberName}
                  onChange={(e) => setMemberName(e.target.value)}
                  placeholder="Full name"
                  className="h-9 px-3 rounded-lg border border-[#C6CFC7] bg-white text-xs text-[#172321] placeholder:text-[#68736F] outline-none focus:border-[#24786A]"
                />
                <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
                  <input
                    type="email"
                    value={memberEmail}
                    onChange={(e) => setMemberEmail(e.target.value)}
                    placeholder="name@team.org"
                    className="sm:col-span-3 h-9 px-3 rounded-lg border border-[#C6CFC7] bg-white text-xs text-[#172321] placeholder:text-[#68736F] outline-none focus:border-[#24786A]"
                  />
                  <select
                    aria-label="New member role"
                    value={memberRole}
                    onChange={(e) => setMemberRole(e.target.value as TeamRole)}
                    className="sm:col-span-2 h-9 px-2.5 rounded-lg border border-[#C6CFC7] bg-white text-xs text-[#172321] outline-none focus:border-[#24786A]"
                  >
                    {ROLE_OPTIONS.map((r) => (
                      <option key={r} value={r}>
                        {TEAM_ROLE_META[r].label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              {memberError && <p className="text-xs text-[#8A3B3B]">{memberError}</p>}
              <button
                type="submit"
                className="h-9 px-3.5 rounded-lg bg-[#172321] hover:bg-[#2A3A37] text-white text-xs font-medium inline-flex items-center gap-1.5 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                Add to roster
              </button>
            </form>
          </section>

          {/* Review Threads Column */}
          <section className="lg:col-span-7 rounded-2xl border border-[#DCE2DC] bg-white p-6 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1">
                <h3 className="text-xl text-[#172321]">Review threads</h3>
                <p className="text-xs text-[#68736F]">
                  Keep peer feedback anchored to research claims, validation experiments, or logged decisions. {openCommentsCount} open.
                </p>
              </div>
              <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#F2F3ED] border border-[#DCE2DC]">
                {(['all', 'open', 'resolved'] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setCommentFilter(f)}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-medium capitalize transition-colors ${
                      commentFilter === f
                        ? 'bg-white text-[#172321] border border-[#DCE2DC]'
                        : 'text-[#43504C] hover:text-[#172321] border border-transparent'
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>

            <form
              onSubmit={handleAddComment}
              className="rounded-xl border border-[#DCE2DC] bg-[#F7F6F1] p-4 space-y-3"
            >
              <div className="flex items-center gap-2 text-xs font-semibold text-[#172321]">
                <MessageSquare className="w-3.5 h-3.5 text-[#24786A]" />
                Log a review note
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <input
                  type="text"
                  value={commentAuthor}
                  onChange={(e) => setCommentAuthor(e.target.value)}
                  placeholder="Reviewer name"
                  className="h-9 px-3 rounded-lg border border-[#C6CFC7] bg-white text-xs text-[#172321] placeholder:text-[#68736F] outline-none focus:border-[#24786A]"
                />
                <select
                  aria-label="Reviewer role"
                  value={commentRole}
                  onChange={(e) => setCommentRole(e.target.value as TeamRole)}
                  className="h-9 px-2.5 rounded-lg border border-[#C6CFC7] bg-white text-xs text-[#172321] outline-none focus:border-[#24786A]"
                >
                  {ROLE_OPTIONS.map((r) => (
                    <option key={r} value={r}>
                      {TEAM_ROLE_META[r].label}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Linked pillar"
                  value={commentTargetType}
                  onChange={(e) => setCommentTargetType(e.target.value as ReviewTargetType)}
                  className="h-9 px-2.5 rounded-lg border border-[#C6CFC7] bg-white text-xs text-[#172321] outline-none focus:border-[#24786A]"
                >
                  {TARGET_OPTIONS.map((t) => (
                    <option key={t} value={t}>
                      {REVIEW_TARGET_META[t].pillarLabel}
                    </option>
                  ))}
                </select>
              </div>
              <input
                type="text"
                value={commentTargetLabel}
                onChange={(e) => setCommentTargetLabel(e.target.value)}
                placeholder="Which claim, experiment, or decision? (e.g. Pricing assumption #2)"
                className="w-full h-9 px-3 rounded-lg border border-[#C6CFC7] bg-white text-xs text-[#172321] placeholder:text-[#68736F] outline-none focus:border-[#24786A]"
              />
              <textarea
                rows={2}
                value={commentBody}
                onChange={(e) => setCommentBody(e.target.value)}
                placeholder="Ask a specific evidence question, flag an unknown, or record sign-off..."
                className="w-full p-3 rounded-lg border border-[#C6CFC7] bg-white text-xs text-[#172321] placeholder:text-[#68736F] outline-none focus:border-[#24786A] resize-y"
              />
              {commentError && <p className="text-xs text-[#8A3B3B]">{commentError}</p>}
              <button
                type="submit"
                className="h-9 px-3.5 rounded-lg bg-[#24786A] hover:bg-[#1C6055] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                Post review note
              </button>
            </form>

            <div className="space-y-2.5">
              {filteredComments.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[#DCE2DC] bg-[#F7F6F1] p-5 text-xs text-[#68736F]">
                  No {commentFilter === 'all' ? '' : `${commentFilter} `}review notes in this view.
                </div>
              ) : (
                filteredComments.map((comment) => {
                  const target = REVIEW_TARGET_META[comment.targetType];
                  return (
                    <article
                      key={comment.id}
                      className={`rounded-xl border p-4 space-y-2 transition-colors ${
                        comment.resolved
                          ? 'border-[#DCE2DC] bg-[#F7F6F1]'
                          : 'border-[#DCE2DC] bg-white'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="font-semibold text-[#172321]">
                            {comment.authorName}
                          </span>
                          <span
                            className={`text-[11px] font-medium px-2 py-0.5 rounded-md border ${
                              TEAM_ROLE_META[comment.authorRole].tone
                            }`}
                          >
                            {TEAM_ROLE_META[comment.authorRole].label}
                          </span>
                          <span className="text-[#68736F]">·</span>
                          <span className="text-[11px] font-medium text-[#24786A]">
                            {target.pillarLabel}
                          </span>
                          <span className="text-[11px] text-[#68736F]">
                            {comment.createdAtIso.slice(0, 10)}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              commit(toggleReviewCommentResolved(state, comment.id))
                            }
                            className="inline-flex items-center gap-1 text-[11px] font-medium text-[#43504C] hover:text-[#24786A] transition-colors"
                          >
                            {comment.resolved ? (
                              <>
                                <CheckCircle2 className="w-3.5 h-3.5 text-[#24786A]" />
                                Resolved
                              </>
                            ) : (
                              <>
                                <Circle className="w-3.5 h-3.5" />
                                Mark resolved
                              </>
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => commit(removeReviewComment(state, comment.id))}
                            aria-label="Delete review note"
                            className="text-[#68736F] hover:text-[#8A3B3B] transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                      <div className="text-xs font-medium text-[#172321]">
                        Ref: {comment.targetLabel}
                      </div>
                      <p
                        className={`text-xs leading-relaxed ${
                          comment.resolved ? 'text-[#68736F] line-through' : 'text-[#43504C]'
                        }`}
                      >
                        {comment.body}
                      </p>
                    </article>
                  );
                })
              )}
            </div>
          </section>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Cohort Context & Form */}
          <section className="lg:col-span-5 space-y-5">
            <div className="rounded-2xl border border-[#DCE2DC] bg-white p-6 space-y-4">
              <div className="space-y-1">
                <h3 className="text-xl text-[#172321]">Program &amp; cohort context</h3>
                <p className="text-xs text-[#68736F]">
                  Attached to the top of every exported mentor review packet.
                </p>
              </div>
              <div className="space-y-3">
                <label className="block space-y-1">
                  <span className="text-[11px] font-medium text-[#43504C]">
                    Program or accelerator name
                  </span>
                  <input
                    type="text"
                    value={state.cohort.programName}
                    onChange={(e) =>
                      commit(updateProgramCohort(state, { programName: e.target.value }))
                    }
                    placeholder="e.g. Campus Venture Lab"
                    className="w-full h-9 px-3 rounded-lg border border-[#C6CFC7] bg-white text-xs text-[#172321] outline-none focus:border-[#24786A]"
                  />
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <label className="block space-y-1">
                    <span className="text-[11px] font-medium text-[#43504C]">Cohort</span>
                    <input
                      type="text"
                      value={state.cohort.cohortLabel}
                      onChange={(e) =>
                        commit(updateProgramCohort(state, { cohortLabel: e.target.value }))
                      }
                      placeholder="Spring 2026"
                      className="w-full h-9 px-3 rounded-lg border border-[#C6CFC7] bg-white text-xs text-[#172321] outline-none focus:border-[#24786A]"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-[11px] font-medium text-[#43504C]">
                      Next review date
                    </span>
                    <input
                      type="date"
                      value={state.cohort.reviewDate}
                      onChange={(e) =>
                        commit(updateProgramCohort(state, { reviewDate: e.target.value }))
                      }
                      className="w-full h-9 px-3 rounded-lg border border-[#C6CFC7] bg-white text-xs text-[#172321] outline-none focus:border-[#24786A]"
                    />
                  </label>
                </div>
                <label className="block space-y-1">
                  <span className="text-[11px] font-medium text-[#43504C]">
                    Office hours preparation brief
                  </span>
                  <textarea
                    rows={3}
                    value={state.cohort.officeHoursNote}
                    onChange={(e) =>
                      commit(updateProgramCohort(state, { officeHoursNote: e.target.value }))
                    }
                    placeholder="What evidence should founders bring to the next review?"
                    className="w-full p-3 rounded-lg border border-[#C6CFC7] bg-white text-xs text-[#172321] outline-none focus:border-[#24786A] resize-y"
                  />
                </label>
              </div>
            </div>

            <form
              onSubmit={handleAddMentorReview}
              className="rounded-2xl border border-[#DCE2DC] bg-white p-6 space-y-4"
            >
              <div className="space-y-1">
                <h3 className="text-xl text-[#172321]">Log mentor rubric review</h3>
                <p className="text-xs text-[#68736F]">
                  Score the exact three pillars from 1 (missing) to 4 (primary-verified). Totals are simple sums out of 12.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  type="text"
                  value={reviewIdea}
                  onChange={(e) => setReviewIdea(e.target.value)}
                  placeholder="Idea or project name"
                  className="h-9 px-3 rounded-lg border border-[#C6CFC7] bg-white text-xs text-[#172321] outline-none focus:border-[#24786A]"
                />
                <input
                  type="text"
                  value={reviewMentor}
                  onChange={(e) => setReviewMentor(e.target.value)}
                  placeholder="Mentor name"
                  className="h-9 px-3 rounded-lg border border-[#C6CFC7] bg-white text-xs text-[#172321] outline-none focus:border-[#24786A]"
                />
              </div>

              <div className="space-y-2.5 rounded-xl border border-[#DCE2DC] bg-[#F7F6F1] p-3.5">
                {RUBRIC_LABELS.map((item) => {
                  const val =
                    item.key === 'evidenceRigor'
                      ? evidenceRigor
                      : item.key === 'experimentRigor'
                        ? experimentRigor
                        : decisionRigor;
                  const setter =
                    item.key === 'evidenceRigor'
                      ? setEvidenceRigor
                      : item.key === 'experimentRigor'
                        ? setExperimentRigor
                        : setDecisionRigor;
                  return (
                    <div
                      key={item.key}
                      className="flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-medium text-[#172321]">
                          {item.label}
                        </div>
                        <div className="text-[11px] text-[#68736F]">{item.hint}</div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        {[1, 2, 3, 4].map((score) => (
                          <button
                            key={score}
                            type="button"
                            onClick={() => setter(score)}
                            className={`w-7 h-7 rounded-lg text-xs font-semibold border transition-colors ${
                              val === score
                                ? 'bg-[#24786A] text-white border-[#24786A]'
                                : 'bg-white text-[#43504C] border-[#C6CFC7] hover:border-[#24786A]'
                            }`}
                          >
                            {score}
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}
                <div className="pt-2 border-t border-[#DCE2DC] flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-[#172321] tabular-nums">
                    Total: {draftSummary.totalScore} / {draftSummary.maxScore}
                  </span>
                  <span className="text-[#43504C]">{draftSummary.readinessLabel}</span>
                </div>
              </div>

              <select
                aria-label="Mentor recommendation"
                value={recommendation}
                onChange={(e) =>
                  setRecommendation(e.target.value as MentorRecommendation)
                }
                className="w-full h-9 px-3 rounded-lg border border-[#C6CFC7] bg-white text-xs text-[#172321] outline-none focus:border-[#24786A]"
              >
                {RECOMMENDATION_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    Recommendation: {MENTOR_RECOMMENDATION_META[opt].label}
                  </option>
                ))}
              </select>

              <input
                type="text"
                value={biggestUnknown}
                onChange={(e) => setBiggestUnknown(e.target.value)}
                placeholder="Biggest unresolved unknown"
                className="w-full h-9 px-3 rounded-lg border border-[#C6CFC7] bg-white text-xs text-[#172321] outline-none focus:border-[#24786A]"
              />
              <textarea
                rows={2}
                value={mentorFeedback}
                onChange={(e) => setMentorFeedback(e.target.value)}
                placeholder="Actionable mentor feedback before the next review date..."
                className="w-full p-3 rounded-lg border border-[#C6CFC7] bg-white text-xs text-[#172321] outline-none focus:border-[#24786A] resize-y"
              />
              {reviewError && <p className="text-xs text-[#8A3B3B]">{reviewError}</p>}
              <button
                type="submit"
                className="h-9 px-4 rounded-lg bg-[#24786A] hover:bg-[#1C6055] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                Save mentor review
              </button>
            </form>
          </section>

          {/* Saved Mentor Reviews Column */}
          <section className="lg:col-span-7 rounded-2xl border border-[#DCE2DC] bg-white p-6 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="space-y-1">
                <h3 className="text-xl text-[#172321]">Mentor evaluation log</h3>
                <p className="text-xs text-[#68736F]">
                  Consistent rubric records help accelerators and advisors track rigor over time without vanity scores.
                </p>
              </div>
              <span className="text-xs font-medium text-[#68736F] tabular-nums">
                {state.mentorReviews.length} review(s)
              </span>
            </div>

            <div className="space-y-3">
              {state.mentorReviews.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[#DCE2DC] bg-[#F7F6F1] p-5 text-xs text-[#68736F]">
                  No mentor evaluations logged yet. Record one using the rubric on the left.
                </div>
              ) : (
                state.mentorReviews.map((review) => {
                  const summary = computeMentorRubricSummary(review);
                  const rec = MENTOR_RECOMMENDATION_META[review.recommendation];
                  return (
                    <article
                      key={review.id}
                      className="rounded-xl border border-[#DCE2DC] bg-[#FAFAF7] p-5 space-y-3"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="space-y-0.5">
                          <h4 className="text-base font-semibold text-[#172321]">
                            {review.ideaLabel}
                          </h4>
                          <p className="text-xs text-[#68736F]">
                            {review.mentorName}
                            {review.cohortLabel ? ` · ${review.cohortLabel}` : ''} ·{' '}
                            {review.date}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <span
                            className={`text-[11px] font-medium px-2.5 py-1 rounded-md border ${rec.tone}`}
                          >
                            {rec.label}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              commit(removeMentorReview(state, review.id))
                            }
                            aria-label={`Delete review for ${review.ideaLabel}`}
                            className="text-[#68736F] hover:text-[#8A3B3B] transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        <div className="rounded-lg border border-[#DCE2DC] bg-white px-3 py-2">
                          <div className="text-[10px] text-[#68736F]">Rubric total</div>
                          <div className="text-sm font-semibold text-[#172321] tabular-nums">
                            {summary.totalScore} / {summary.maxScore}
                          </div>
                        </div>
                        <div className="rounded-lg border border-[#DCE2DC] bg-white px-3 py-2">
                          <div className="text-[10px] text-[#68736F]">Research</div>
                          <div className="text-sm font-semibold text-[#172321] tabular-nums">
                            {review.evidenceRigor} / 4
                          </div>
                        </div>
                        <div className="rounded-lg border border-[#DCE2DC] bg-white px-3 py-2">
                          <div className="text-[10px] text-[#68736F]">Experiments</div>
                          <div className="text-sm font-semibold text-[#172321] tabular-nums">
                            {review.experimentRigor} / 4
                          </div>
                        </div>
                        <div className="rounded-lg border border-[#DCE2DC] bg-white px-3 py-2">
                          <div className="text-[10px] text-[#68736F]">Decisions</div>
                          <div className="text-sm font-semibold text-[#172321] tabular-nums">
                            {review.decisionRigor} / 4
                          </div>
                        </div>
                      </div>

                      <div className="text-xs text-[#43504C] space-y-1.5">
                        <p>
                          <span className="font-semibold text-[#172321]">
                            Readiness:{' '}
                          </span>
                          {summary.readinessLabel} · Focus area:{' '}
                          <span className="text-[#8A562B] font-medium">
                            {summary.weakestDimension}
                          </span>
                        </p>
                        {review.biggestUnknown && (
                          <p>
                            <span className="font-semibold text-[#172321]">
                              Biggest unknown:{' '}
                            </span>
                            {review.biggestUnknown}
                          </p>
                        )}
                        {review.feedback && (
                          <p>
                            <span className="font-semibold text-[#172321]">
                              Feedback:{' '}
                            </span>
                            {review.feedback}
                          </p>
                        )}
                      </div>
                    </article>
                  );
                })
              )}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
