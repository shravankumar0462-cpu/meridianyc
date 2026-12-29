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

test('computePlaybookProgress tracks all 18 unique milestones accurately and ignores duplicates', () => {
  const allIds = STARTUP_PLAYBOOK_STAGES.flatMap((s) => s.tasks.map((t) => t.id));
  assert.equal(STARTUP_PLAYBOOK_STAGES.length, 6);
  assert.equal(allIds.length, 18);
  assert.equal(new Set(allIds).size, 18);

  const empty = computePlaybookProgress([]);
  assert.equal(empty.completedCount, 0);
  assert.equal(empty.percent, 0);
  assert.equal(empty.totalCount, 18);

  const one = computePlaybookProgress(['p-1', 'p-1']);
  assert.equal(one.completedCount, 1);
  assert.equal(one.percent, 6);

  const partial = computePlaybookProgress(['p-1', 'p-2', 'i-1']);
  assert.equal(partial.completedCount, 3);
  assert.equal(partial.stageCompletion.problem.done, 2);
  assert.equal(partial.stageCompletion.problem.total, 3);
  assert.equal(partial.stageCompletion.interviews.done, 1);
  assert.equal(partial.percent, 17);

  const half = computePlaybookProgress(allIds.slice(0, 9));
  assert.equal(half.completedCount, 9);
  assert.equal(half.percent, 50);

  const full = computePlaybookProgress([...allIds, 'p-1', 's-3']);
  assert.equal(full.completedCount, 18);
  assert.equal(full.percent, 100);
});

test('AUTOMATION_BLUEPRINTS includes actionable Starter+ and Growth workflows', () => {
  assert.ok(AUTOMATION_BLUEPRINTS.length >= 4);
  assert.ok(AUTOMATION_BLUEPRINTS.some((b) => b.tierLabel === 'Starter+'));
  assert.ok(AUTOMATION_BLUEPRINTS.some((b) => b.tierLabel === 'Growth'));
});
