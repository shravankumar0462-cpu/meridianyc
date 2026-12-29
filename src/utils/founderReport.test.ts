import test from 'node:test';
import assert from 'node:assert/strict';
import { ALL_VENTURES } from '../data/ventures';
import { computeStartupMatch } from './entitlements';
import { buildFounderProgressReportHtml, deduplicateTaskIds } from './founderReport';

test('deduplicateTaskIds removes duplicates and empty entries', () => {
  assert.deepEqual(deduplicateTaskIds(['p-1', 'p-2', 'p-1', '', 'i-1']), ['p-1', 'p-2', 'i-1']);
});

test('buildFounderProgressReportHtml combines match formula, 18-milestone progress, and escapes HTML', () => {
  const match = computeStartupMatch(ALL_VENTURES, {
    domain: 'finance-saas',
    team: 'solo',
    goal: 'fast-revenue',
  });
  const html = buildFounderProgressReportHtml({
    match,
    matchInput: { domain: 'finance-saas', team: 'solo', goal: 'fast-revenue' },
    completedTaskIds: ['p-1', 'p-2', 'p-1', 'i-1'],
    generatedAtIso: '2026-12-28T12:00:00Z',
  });
  assert.ok(html.includes('Founder Progress &amp; Opportunity Report'));
  assert.ok(html.includes('Execution Progress: 3/18 milestones (17%)'));
  assert.ok(html.includes('Scoring Formula Breakdown'));
  assert.ok(html.includes(match.topMatch.venture.title));
  assert.ok(html.includes('No live payment processor is connected'));
});
