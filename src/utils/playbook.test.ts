import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AUTOMATION_BLUEPRINTS,
  OFFICIAL_YC_RESOURCES,
  STARTUP_PLAYBOOK_STAGES,
  computePlaybookProgress,
} from './playbook.ts';

test('OFFICIAL_YC_RESOURCES only exposes valid https official URLs', () => {
  assert.ok(OFFICIAL_YC_RESOURCES.length >= 5);
  for (const res of OFFICIAL_YC_RESOURCES) {
    assert.ok(res.url.startsWith('https://'));
    assert.ok(res.label.length > 3);
  }
});

test('computePlaybookProgress calculates exact completion counts and percentage', () => {
  const empty = computePlaybookProgress([]);
  assert.equal(empty.completedCount, 0);
  assert.equal(empty.percent, 0);
  assert.equal(empty.totalCount, STARTUP_PLAYBOOK_STAGES.reduce((s, st) => s + st.tasks.length, 0));

  const partial = computePlaybookProgress(['p-1', 'p-2', 'i-1']);
  assert.equal(partial.completedCount, 3);
  assert.equal(partial.stageCompletion.problem.done, 2);
  assert.equal(partial.stageCompletion.problem.total, 3);
  assert.equal(partial.stageCompletion.interviews.done, 1);
  assert.ok(partial.percent > 0 && partial.percent < 100);

  const allIds = STARTUP_PLAYBOOK_STAGES.flatMap((s) => s.tasks.map((t) => t.id));
  const full = computePlaybookProgress(allIds);
  assert.equal(full.completedCount, full.totalCount);
  assert.equal(full.percent, 100);
});

test('AUTOMATION_BLUEPRINTS includes actionable Starter+ and Growth workflows', () => {
  assert.ok(AUTOMATION_BLUEPRINTS.length >= 4);
  assert.ok(AUTOMATION_BLUEPRINTS.some((b) => b.tierLabel === 'Starter+'));
  assert.ok(AUTOMATION_BLUEPRINTS.some((b) => b.tierLabel === 'Growth'));
});
