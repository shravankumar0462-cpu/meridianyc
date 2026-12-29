import test from 'node:test';
import assert from 'node:assert/strict';
import { FREE_RESOURCES, evaluateJourneyProgress } from './freeResources';

test('FREE_RESOURCES exposes all four downloadable markdown resources with honest content', () => {
  assert.equal(FREE_RESOURCES.length, 4);
  const ids = FREE_RESOURCES.map((r) => r.id);
  assert.deepEqual(ids, [
    'opportunity-template',
    'validation-checklist',
    'research-example',
    'interview-script',
  ]);
  for (const res of FREE_RESOURCES) {
    assert.ok(res.filename.endsWith('.md'));
    assert.ok(res.content.trim().length > 300);
    assert.ok(res.previewPoints.length >= 3);
  }
  assert.match(FREE_RESOURCES[0].content, /Evidence table/);
  assert.match(FREE_RESOURCES[1].content, /\[ \]/);
  assert.match(FREE_RESOURCES[2].content, /Illustrative sample scenario/);
  assert.match(FREE_RESOURCES[3].content, /Past-behavior prompts/);
});

test('evaluateJourneyProgress computes exact stage statuses from real counts', () => {
  const fresh = evaluateJourneyProgress({
    savedOpportunities: 0,
    validationWorkspaces: 0,
    experimentsTotal: 0,
    experimentsCompleted: 0,
    decisionsLogged: 0,
    reportsOrExportsReady: true,
  });
  assert.equal(fresh.length, 5);
  assert.equal(fresh[0].title, 'Useful free resources');
  assert.equal(fresh[1].status, 'ready');
  assert.equal(fresh[2].status, 'ready');
  assert.equal(fresh[3].status, 'ready');
  assert.equal(fresh[4].title, 'Upgrade when the value is clear');

  const seededOnly = evaluateJourneyProgress({
    savedOpportunities: 0,
    validationWorkspaces: 0,
    experimentsTotal: 3,
    experimentsCompleted: 0,
    decisionsLogged: 2,
    reportsOrExportsReady: true,
  });
  assert.equal(seededOnly[3].status, 'in-progress');
  assert.equal(seededOnly[3].statusLabel, '3 active');

  const active = evaluateJourneyProgress({
    savedOpportunities: 2,
    validationWorkspaces: 1,
    experimentsTotal: 3,
    experimentsCompleted: 1,
    decisionsLogged: 2,
    reportsOrExportsReady: true,
  });
  assert.equal(active[1].status, 'done');
  assert.equal(active[2].status, 'done');
  assert.equal(active[3].status, 'done');
  assert.match(active[1].statusLabel, /2 saved/);
  assert.match(active[3].statusLabel, /1 completed/);
});
