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

test('computeStartupMatch returns bounded fit score, playbook, and 2 runner-ups', () => {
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
});
