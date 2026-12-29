import assert from 'node:assert/strict';
import test from 'node:test';
import {
  appendDecisionReview,
  buildStarterJournalEntries,
  createJournalDecision,
  exportDecisionJournalMarkdown,
  filterJournalEntries,
  getDecisionsDueForReview,
  getReviewDueState,
  summarizeJournal,
} from './decisionJournal';

const NOW_ISO = '2026-12-29T00:00:00Z';

test('buildStarterJournalEntries populates all 6 core decision record fields', () => {
  const entries = buildStarterJournalEntries(NOW_ISO);
  assert.equal(entries.length, 2);
  for (const e of entries) {
    assert.ok(e.originalAssumption.length > 10);
    assert.ok(e.evidenceAtTime.length > 10);
    assert.ok(e.whatChanged.length > 10);
    assert.ok(e.decisionMade.length > 0);
    assert.ok(e.reason.length > 10);
    assert.match(e.nextReviewDate, /^\d{4}-\d{2}-\d{2}$/);
  }
});

test('appendDecisionReview preserves originalAssumption verbatim and archives prior state into revisions', () => {
  const created = createJournalDecision({
    title: 'Launch concierge billing audit',
    ideaLabel: 'Clinic Ops',
    originalAssumption: 'Clinics want self-serve automation on day one.',
    evidenceAtTime: '3 initial clinic discovery notes.',
    decisionMade: 'pending',
    reason: 'Need willingness-to-pay signal before building automation.',
    nextReviewDate: '2027-01-05',
    nowIso: NOW_ISO,
  });

  const reviewed = appendDecisionReview(created, {
    whatChanged: '5 of 6 clinics preferred us reviewing PDFs manually first.',
    evidenceAdded: '2 signed paid concierge pilots ($800/mo each).',
    decisionMade: 'narrow',
    reason: 'Deliver manual audit service first to learn edge cases before automating.',
    nextReviewDate: '2027-02-01',
    nowIso: '2027-01-06T00:00:00Z',
  });

  assert.equal(reviewed.originalAssumption, created.originalAssumption);
  assert.equal(reviewed.decisionMade, 'narrow');
  assert.equal(reviewed.nextReviewDate, '2027-02-01');
  assert.equal(reviewed.revisions.length, 1);
  assert.equal(reviewed.revisions[0].decisionMade, 'pending');
  assert.ok(reviewed.evidenceAtTime.includes('2 signed paid concierge pilots'));
});

test('getReviewDueState, summarizeJournal, filters, and Markdown export work accurately', () => {
  const entries = buildStarterJournalEntries(NOW_ISO);
  assert.equal(getReviewDueState('2026-12-20', 'narrow', NOW_ISO), 'overdue');
  assert.equal(getReviewDueState('2027-01-03', 'pending', NOW_ISO), 'due-soon');
  assert.equal(getReviewDueState('2026-12-20', 'stop', NOW_ISO), 'closed');

  const summary = summarizeJournal(entries, NOW_ISO);
  assert.equal(summary.total, 2);
  assert.equal(summary.pending, 1);
  assert.equal(summary.dueSoonReview, 1);
  assert.equal(summary.revisionsTotal, 1);

  assert.equal(filterJournalEntries(entries, { outcome: 'narrow', nowIso: NOW_ISO }).length, 1);
  assert.equal(getDecisionsDueForReview(entries, NOW_ISO, 4).length, 1);

  const md = exportDecisionJournalMarkdown(entries);
  assert.ok(md.includes('# Meridian — Decision Journal'));
  assert.ok(md.includes('**Original assumption:**'));
  assert.ok(md.includes('**Evidence available at the time:**'));
  assert.ok(md.includes('**What changed:**'));
  assert.ok(md.includes('**Reason for decision:**'));
  assert.ok(md.includes('**Next review date:**'));
  assert.ok(md.includes('### Earlier snapshots'));
});
