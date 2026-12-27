import test from 'node:test';
import assert from 'node:assert/strict';
import {
  FOUNDER_STORIES,
  filterFounderStories,
  computeDecisionStats,
} from './founderStories';

test('FOUNDER_STORIES includes real successes, failures, safe https sources, and unique IDs', () => {
  assert.ok(FOUNDER_STORIES.length >= 8);
  const seen = new Set<string>();
  let successes = 0;
  let failures = 0;

  for (const story of FOUNDER_STORIES) {
    assert.ok(!seen.has(story.id), `duplicate story id: ${story.id}`);
    seen.add(story.id);
    if (story.outcome === 'success') successes += 1;
    if (story.outcome === 'failure') failures += 1;

    assert.ok(story.sources.length >= 1);
    for (const src of story.sources) {
      assert.ok(src.url.startsWith('https://'), `source must be https: ${src.url}`);
    }

    const actualCount = story.decisionOptions.filter((o) => o.isActualOutcome).length;
    assert.equal(actualCount, 1, `story ${story.id} must have exactly one actual outcome option`);
  }

  assert.ok(successes >= 4);
  assert.ok(failures >= 4);
});

test('filterFounderStories filters by outcome, YC alumni, and saved IDs cleanly', () => {
  assert.equal(filterFounderStories(FOUNDER_STORIES, 'all', []).length, FOUNDER_STORIES.length);
  assert.ok(filterFounderStories(FOUNDER_STORIES, 'success', []).every((s) => s.outcome === 'success'));
  assert.ok(filterFounderStories(FOUNDER_STORIES, 'failure', []).every((s) => s.outcome === 'failure'));
  assert.ok(filterFounderStories(FOUNDER_STORIES, 'yc', []).every((s) => Boolean(s.ycBatch)));
  const saved = filterFounderStories(FOUNDER_STORIES, 'saved', ['airbnb', 'quibi']);
  assert.deepEqual(saved.map((s) => s.id), ['airbnb', 'quibi']);
});

test('computeDecisionStats calculates answered count, matched count, and accuracy', () => {
  const empty = computeDecisionStats(FOUNDER_STORIES, {});
  assert.deepEqual(empty, { answered: 0, matched: 0, total: FOUNDER_STORIES.length, accuracyPct: 0 });

  const stats = computeDecisionStats(FOUNDER_STORIES, {
    airbnb: 'ny', // actual outcome
    quibi: 'share', // not actual historical choice
  });
  assert.equal(stats.answered, 2);
  assert.equal(stats.matched, 1);
  assert.equal(stats.accuracyPct, 50);
});
