import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildStarterExperiments,
  createExperiment,
  exportExperimentsCsv,
  filterExperiments,
  getDueState,
  getDueTrackedExperiments,
  markExperimentOutcome,
  summarizeExperiments,
} from './experimentTracker';

const NOW_ISO = '2026-12-29T00:00:00Z';

test('buildStarterExperiments seeds the three core example states accurately', () => {
  const items = buildStarterExperiments(NOW_ISO);
  assert.equal(items.length, 3);
  assert.equal(items[0].title, 'Interview potential customers');
  assert.equal(items[0].status, 'planned');
  assert.equal(items[0].result, 'not-yet-tested');
  assert.equal(items[1].title, 'Compare existing alternatives');
  assert.equal(items[1].status, 'in-progress');
  assert.equal(items[1].result, 'research-underway');
  assert.equal(items[2].title, 'Test a landing-page message');
  assert.equal(items[2].status, 'not-started');
  assert.equal(items[2].result, 'awaiting-results');
});

test('getDueState classifies overdue, due-soon, scheduled, and completed tests cleanly', () => {
  assert.equal(getDueState('2026-12-28', 'in-progress', NOW_ISO), 'overdue');
  assert.equal(getDueState('2027-01-03', 'planned', NOW_ISO), 'due-soon');
  assert.equal(getDueState('2027-01-20', 'not-started', NOW_ISO), 'scheduled');
  assert.equal(getDueState('2026-12-01', 'completed', NOW_ISO), 'done');
  assert.equal(getDueState('', 'planned', NOW_ISO), 'none');
});

test('markExperimentOutcome completes the experiment and updates result summary', () => {
  const created = createExperiment({
    title: 'Concierge onboarding call',
    dueDate: '2026-12-25',
    nowIso: NOW_ISO,
  });
  const staleCleared = markExperimentOutcome(created, 'validated', 'Not yet tested', NOW_ISO);
  assert.equal(staleCleared.resultSummary, 'Validated');

  const marked = markExperimentOutcome(created, 'validated', '3 of 5 agreed to paid pilot', NOW_ISO);

  assert.equal(marked.status, 'completed');
  assert.equal(marked.result, 'validated');
  assert.equal(marked.resultSummary, '3 of 5 agreed to paid pilot');

  const summary = summarizeExperiments([created, marked], NOW_ISO);
  assert.equal(summary.total, 2);
  assert.equal(summary.overdue, 1);
  assert.equal(summary.completed, 1);
  assert.equal(summary.validated, 1);
});

test('filterExperiments, getDueTrackedExperiments, and exportExperimentsCsv behave safely', () => {
  const a = createExperiment({ title: 'Price anchor test', dueDate: '2026-12-27', status: 'in-progress', nowIso: NOW_ISO });
  const b = createExperiment({ title: '=SUM(1,2) landing test', dueDate: '2027-01-02', status: 'not-started', nowIso: NOW_ISO });
  const c = markExperimentOutcome(
    createExperiment({ title: 'Old done test', dueDate: '2026-12-10', nowIso: NOW_ISO }),
    'invalidated',
    'Low urgency',
    NOW_ISO
  );

  assert.equal(filterExperiments([a, b, c], { dueFilter: 'overdue', nowIso: NOW_ISO }).length, 1);
  assert.equal(filterExperiments([a, b, c], { status: 'not-started', nowIso: NOW_ISO })[0].id, b.id);

  const upcoming = getDueTrackedExperiments([c, b, a], NOW_ISO, 2);
  assert.equal(upcoming.length, 2);
  assert.equal(upcoming[0].id, a.id);

  const csv = exportExperimentsCsv([b]);
  assert.ok(csv.includes('"\'=SUM(1,2) landing test"'));
});
