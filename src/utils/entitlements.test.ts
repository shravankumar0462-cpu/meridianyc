import test from 'node:test';
import assert from 'node:assert/strict';
import { ALL_VENTURES } from '../data/ventures';
import {
  FREE_AI_PROMPT_LIMIT,
  canAccessFeature,
  computeStartupMatch,
  getFreePromptsRemaining,
  getTierDisplayLabel,
  hasTierAccess,
  isVentureUnlocked,
} from './entitlements';

test('hasTierAccess follows free < starter < growth < enterprise hierarchy', () => {
  assert.equal(hasTierAccess('free', 'free'), true);
  assert.equal(hasTierAccess('free', 'starter'), false);
  assert.equal(hasTierAccess('starter', 'starter'), true);
  assert.equal(hasTierAccess('starter', 'growth'), false);
  assert.equal(hasTierAccess('growth', 'starter'), true);
  assert.equal(hasTierAccess('growth', 'growth'), true);
  assert.equal(hasTierAccess('enterprise', 'growth'), true);
});

test('canAccessFeature strictly locks paid capabilities on free tier', () => {
  assert.equal(canAccessFeature('free', 'all-ventures'), false);
  assert.equal(canAccessFeature('free', 'compare'), false);
  assert.equal(canAccessFeature('free', 'exports'), false);
  assert.equal(canAccessFeature('free', 'semantic-search'), false);
  assert.equal(canAccessFeature('free', 'synergy-network'), false);
  assert.equal(canAccessFeature('free', 'orbital-full'), false);
  assert.equal(canAccessFeature('free', 'ai-reasoning'), false);
  assert.equal(canAccessFeature('free', 'ai-search'), false);
  assert.equal(canAccessFeature('free', 'workspace-crm'), false);

  assert.equal(canAccessFeature('starter', 'all-ventures'), true);
  assert.equal(canAccessFeature('starter', 'ai-reasoning'), true);
  assert.equal(canAccessFeature('starter', 'ai-search'), false);
  assert.equal(canAccessFeature('starter', 'workspace-automations'), false);

  assert.equal(canAccessFeature('growth', 'ai-search'), true);
  assert.equal(canAccessFeature('growth', 'workspace-automations'), true);
});

test('isVentureUnlocked opens #01–#06 on free plus bonus referral tracks', () => {
  assert.equal(isVentureUnlocked('free', 1), true);
  assert.equal(isVentureUnlocked('free', 6), true);
  assert.equal(isVentureUnlocked('free', 7), false);
  assert.equal(isVentureUnlocked('free', 42), false);
  assert.equal(isVentureUnlocked('free', 42, [42]), true);
  assert.equal(isVentureUnlocked('starter', 67), true);
});

test('getFreePromptsRemaining clamps safely at zero', () => {
  assert.equal(getFreePromptsRemaining(0), FREE_AI_PROMPT_LIMIT);
  assert.equal(getFreePromptsRemaining(1), FREE_AI_PROMPT_LIMIT - 1);
  assert.equal(getFreePromptsRemaining(2), 0);
  assert.equal(getFreePromptsRemaining(99), 0);
});

test('getTierDisplayLabel returns clean human labels', () => {
  assert.equal(getTierDisplayLabel('free'), 'Free Preview');
  assert.equal(getTierDisplayLabel('starter'), 'Starter');
  assert.equal(getTierDisplayLabel('growth'), 'Growth');
  assert.equal(getTierDisplayLabel('enterprise'), 'Enterprise');
});

test('computeStartupMatch returns bounded fit score, exact breakdown, playbook, and 2 runner-ups', () => {
  const result = computeStartupMatch(ALL_VENTURES, {
    domain: 'space-hardware',
    team: 'scaled',
    goal: 'deep-moat',
  });
  assert.equal(result.topMatch.venture.divisionId, 'space-hardware');
  assert.ok(result.topMatch.fitScore >= 72 && result.topMatch.fitScore <= 97);
  assert.equal(result.topMatch.first30DayPlaybook.length, 3);
  assert.equal(result.runnersUp.length, 2);
  assert.ok(result.topMatch.fitScore >= result.runnersUp[0].fitScore);
  const b = result.topMatch.breakdown;
  assert.equal(b.rawScore, b.base + b.domainBonus + b.convictionBonus + b.goalBonus + b.teamBonus);
  assert.equal(b.fitScore, Math.max(72, Math.min(97, b.rawScore)));
});

test('computeStartupMatch passes 12 input combinations with domain, team, goal sensitivity and tailored playbooks', () => {
  const combos = [
    { domain: 'ai-infra', team: 'solo', goal: 'fast-revenue' },
    { domain: 'ai-infra', team: 'small', goal: 'enterprise' },
    { domain: 'space-hardware', team: 'solo', goal: 'deep-moat' },
    { domain: 'space-hardware', team: 'scaled', goal: 'deep-moat' },
    { domain: 'defense-civic', team: 'small', goal: 'enterprise' },
    { domain: 'defense-civic', team: 'scaled', goal: 'deep-moat' },
    { domain: 'finance-saas', team: 'solo', goal: 'fast-revenue' },
    { domain: 'finance-saas', team: 'scaled', goal: 'enterprise' },
    { domain: 'science-bio', team: 'small', goal: 'deep-moat' },
    { domain: 'science-bio', team: 'scaled', goal: 'enterprise' },
    { domain: 'consumer-edu', team: 'solo', goal: 'fast-revenue' },
    { domain: 'consumer-edu', team: 'small', goal: 'enterprise' },
  ] as const;

  const uniqueTopTracks = new Set<number>();

  for (const input of combos) {
    const res = computeStartupMatch(ALL_VENTURES, input);
    const { venture, fitScore, breakdown, first30DayPlaybook, timeToFirstRevenue } = res.topMatch;

    // 1. Exact formula math verification
    assert.equal(
      breakdown.rawScore,
      breakdown.base +
        breakdown.domainBonus +
        breakdown.convictionBonus +
        breakdown.goalBonus +
        breakdown.teamBonus
    );
    assert.equal(breakdown.fitScore, Math.max(72, Math.min(97, breakdown.rawScore)));
    assert.equal(fitScore, breakdown.fitScore);
    assert.ok(breakdown.reasons.length >= 2);

    // 2. Domain strength drives recommendation
    assert.equal(venture.divisionId, input.domain);
    uniqueTopTracks.add(venture.number);

    // 3. 30-day action plan explicitly references the recommended track & team interview target
    assert.equal(first30DayPlaybook.length, 3);
    assert.ok(
      first30DayPlaybook[0].includes(venture.title),
      `Step 1 should reference ${venture.title}`
    );
    const expectedInterviews = input.team === 'solo' ? '10 interviews' : input.team === 'small' ? '15 interviews' : '20 interviews';
    assert.ok(
      first30DayPlaybook[0].includes(expectedInterviews),
      `Step 1 should reflect team size (${expectedInterviews})`
    );
    assert.ok(first30DayPlaybook[1].includes(venture.title));
    assert.ok(first30DayPlaybook[2].includes(venture.tamBillions.toLocaleString('en-US')));

    // 4. Revenue timeline matches objective
    if (input.goal === 'fast-revenue') assert.equal(timeToFirstRevenue, '3–6 weeks');
    if (input.goal === 'enterprise') assert.equal(timeToFirstRevenue, '8–14 weeks');
    if (input.goal === 'deep-moat') assert.equal(timeToFirstRevenue, '4–9 months');
  }

  // Distinct domain inputs yield distinct top tracks
  assert.ok(uniqueTopTracks.size >= 6, `Expected >=6 distinct top tracks, got ${uniqueTopTracks.size}`);

  // Team size & goal change the score/output for identical domain
  const aiSoloFast = computeStartupMatch(ALL_VENTURES, {
    domain: 'ai-infra',
    team: 'solo',
    goal: 'fast-revenue',
  });
  const aiScaledEnt = computeStartupMatch(ALL_VENTURES, {
    domain: 'ai-infra',
    team: 'scaled',
    goal: 'enterprise',
  });
  assert.notEqual(aiSoloFast.topMatch.timeToFirstRevenue, aiScaledEnt.topMatch.timeToFirstRevenue);
  assert.notDeepEqual(aiSoloFast.topMatch.first30DayPlaybook, aiScaledEnt.topMatch.first30DayPlaybook);
});
