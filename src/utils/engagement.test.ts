import test from 'node:test';
import assert from 'node:assert/strict';
import {
  TOUR_STOPS,
  VIEW_GUIDE_HINTS,
  evaluateLaunchReadiness,
  recommendBundleTier,
} from './engagement.ts';

test('TOUR_STOPS covers core views with non-empty copy', () => {
  assert.ok(TOUR_STOPS.length >= 5);
  const ids = new Set<string>();
  for (const stop of TOUR_STOPS) {
    assert.ok(!ids.has(stop.id), `duplicate stop id ${stop.id}`);
    ids.add(stop.id);
    assert.ok(stop.title.length > 5);
    assert.ok(stop.body.length > 15);
    assert.ok(VIEW_GUIDE_HINTS[stop.view]);
  }
});

test('evaluateLaunchReadiness scores bounded 10..100 and maps recommendations cleanly', () => {
  const early = evaluateLaunchReadiness({
    stage: 'exploring',
    distribution: 'none',
    runway: 'solo-nights',
    monetization: 'free-tool',
  });
  assert.ok(early.score >= 10 && early.score < 44);
  assert.equal(early.band, 'Early Exploration');
  assert.equal(early.recommendedPlan, 'starter');
  assert.equal(early.nextSteps.length, 3);

  const scale = evaluateLaunchReadiness({
    stage: 'scaling',
    distribution: 'active-pipeline',
    runway: '12-mo-plus',
    monetization: 'enterprise-acv',
  });
  assert.equal(scale.score, 100);
  assert.equal(scale.band, 'Scale Ready');
  assert.equal(scale.recommendedPlan, 'growth');
});

test('recommendBundleTier chooses starter vs growth and computes annual savings', () => {
  const starter = recommendBundleTier(['all-tracks', 'arena-steals', 'weekly-archive', 'google-forms-crm']);
  assert.equal(starter.recommendedTier, 'starter');
  assert.equal(starter.planPriceMonthly, 39);
  assert.equal(starter.seatsIncluded, 3);
  assert.equal(starter.standaloneValueMonthly, 176);
  assert.equal(starter.annualSavingsUsd, (176 - 39) * 12);
  assert.ok(starter.discountPct > 50);

  const growth = recommendBundleTier(['all-tracks', 'arena-shields', 'team-seats']);
  assert.equal(growth.recommendedTier, 'growth');
  assert.equal(growth.planPriceMonthly, 159);
  assert.equal(growth.seatsIncluded, 25);
});
