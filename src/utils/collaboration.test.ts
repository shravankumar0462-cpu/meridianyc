import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addMentorReview,
  addReviewComment,
  addTeamMember,
  buildTeamMentorPacketMarkdown,
  computeMentorRubricSummary,
  createSeedCollaborationState,
  removeMentorReview,
  removeReviewComment,
  removeTeamMember,
  toggleReviewCommentResolved,
  updateProgramCohort,
  updateTeamMemberRole,
} from './collaboration';

test('team roster validates email, prevents duplicates, updates roles, and removes members', () => {
  const seed = createSeedCollaborationState();

  const badName = addTeamMember(seed, { name: '  ', email: 'new@team.co', role: 'editor' });
  assert.equal(badName.ok, false);

  const badEmail = addTeamMember(seed, { name: 'Alex', email: 'not-an-email', role: 'reviewer' });
  assert.equal(badEmail.ok, false);

  const dupEmail = addTeamMember(seed, {
    name: 'Duplicate',
    email: seed.teamMembers[0].email.toUpperCase(),
    role: 'editor',
  });
  assert.equal(dupEmail.ok, false);

  const added = addTeamMember(seed, {
    name: 'Maya Patel',
    email: 'maya@example.org',
    role: 'reviewer',
    addedDate: '2026-04-14',
  });
  assert.equal(added.ok, true);
  assert.equal(added.state.teamMembers.length, seed.teamMembers.length + 1);

  const maya = added.state.teamMembers[added.state.teamMembers.length - 1];
  const promoted = updateTeamMemberRole(added.state, maya.id, 'editor');
  assert.equal(promoted.teamMembers.find((m) => m.id === maya.id)?.role, 'editor');

  const removed = removeTeamMember(promoted, maya.id);
  assert.equal(removed.teamMembers.length, seed.teamMembers.length);
});

test('review threads add, toggle resolved, and delete accurately', () => {
  const seed = createSeedCollaborationState();

  const missingTarget = addReviewComment(seed, {
    authorName: 'Alex',
    authorRole: 'reviewer',
    targetType: 'experiment',
    targetLabel: ' ',
    body: 'Check sample size',
  });
  assert.equal(missingTarget.ok, false);

  const missingBody = addReviewComment(seed, {
    authorName: 'Alex',
    authorRole: 'reviewer',
    targetType: 'decision',
    targetLabel: 'Pause v1',
    body: '',
  });
  assert.equal(missingBody.ok, false);

  const posted = addReviewComment(seed, {
    authorName: 'Alex',
    authorRole: 'reviewer',
    targetType: 'decision',
    targetLabel: 'Pricing pivot',
    body: 'Record what quote feedback triggered this pivot.',
  });
  assert.equal(posted.ok, true);
  const created = posted.state.comments[0];
  assert.equal(created.resolved, false);

  const resolvedState = toggleReviewCommentResolved(posted.state, created.id);
  assert.equal(resolvedState.comments.find((c) => c.id === created.id)?.resolved, true);

  const deletedState = removeReviewComment(resolvedState, created.id);
  assert.equal(deletedState.comments.length, seed.comments.length);
});

test('mentor rubric summary computes deterministic score totals and weakest pillar', () => {
  const strong = computeMentorRubricSummary({
    evidenceRigor: 4,
    experimentRigor: 3,
    decisionRigor: 4,
  });
  assert.equal(strong.totalScore, 11);
  assert.equal(strong.maxScore, 12);
  assert.equal(strong.averageScore, 3.7);
  assert.equal(strong.readinessLabel, 'Strong evidence loop');
  assert.equal(strong.weakestDimension, 'Validation experiments');

  const developing = computeMentorRubricSummary({
    evidenceRigor: 3,
    experimentRigor: 2,
    decisionRigor: 2,
  });
  assert.equal(developing.totalScore, 7);
  assert.equal(developing.readinessLabel, 'Developing loop');

  const early = computeMentorRubricSummary({
    evidenceRigor: 1,
    experimentRigor: 2,
    decisionRigor: 2,
  });
  assert.equal(early.totalScore, 5);
  assert.equal(early.readinessLabel, 'Needs evidence first');
  assert.equal(early.weakestDimension, 'Source-linked research');

  const balanced = computeMentorRubricSummary({
    evidenceRigor: 3,
    experimentRigor: 3,
    decisionRigor: 3,
  });
  assert.equal(balanced.weakestDimension, 'Balanced across all three pillars');
});

test('cohort updates, mentor review validation, clamping, and markdown packet export work', () => {
  let state = createSeedCollaborationState();
  state = updateProgramCohort(state, {
    programName: 'Regional Seed Lab',
    cohortLabel: 'Fall 2026',
    reviewDate: '2026-10-15',
    officeHoursNote: 'Bring 3 customer call transcripts.',
  });

  const invalid = addMentorReview(state, {
    ideaLabel: '',
    mentorName: 'Dr. Lin',
    evidenceRigor: 3,
    experimentRigor: 3,
    decisionRigor: 3,
    biggestUnknown: '',
    feedback: '',
    recommendation: 'run-test',
  });
  assert.equal(invalid.ok, false);

  const valid = addMentorReview(state, {
    ideaLabel: 'Audit Intake Workflow',
    mentorName: 'Dr. Lin',
    evidenceRigor: 9, // clamped to 4
    experimentRigor: 0, // clamped to 1
    decisionRigor: 3,
    biggestUnknown: 'Security review timeline',
    feedback: 'Run one live procurement walkthrough.',
    recommendation: 'narrow-wedge',
  });
  assert.equal(valid.ok, true);
  assert.equal(valid.state.mentorReviews[0].evidenceRigor, 4);
  assert.equal(valid.state.mentorReviews[0].experimentRigor, 1);

  const md = buildTeamMentorPacketMarkdown(valid.state, {
    workspaces: 2,
    claims: 14,
    experiments: 5,
    decisions: 3,
  });
  assert.match(md, /Regional Seed Lab/);
  assert.match(md, /Audit Intake Workflow/);
  assert.match(md, /8 \/ 12/);
  assert.match(md, /Source-linked research: 2 workspace\(s\), 14 tracked claim\(s\)/);
  assert.match(md, /Validation experiments: 5 experiment\(s\)/);
  assert.match(md, /Decision history: 3 journal entry\(ies\)/);
  assert.match(md, /Does not represent live multi-user cloud synchronization/);

  const afterRemove = removeMentorReview(valid.state, valid.state.mentorReviews[0].id);
  assert.equal(afterRemove.mentorReviews.length, state.mentorReviews.length);
});
