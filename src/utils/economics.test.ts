import test from 'node:test';
import assert from 'node:assert/strict';
import {
  cosineSimilarity,
  rankBySimilarity,
  calculatePortfolioSummary,
  computeVentureModel,
  buildStandalonePreviewHtml,
  escapeHtml,
} from './economics';

test('cosineSimilarity computes exact orthogonal and identical scores', () => {
  assert.equal(cosineSimilarity([1, 0, 0], [1, 0, 0]), 1);
  assert.equal(cosineSimilarity([1, 0], [0, 1]), 0);
  assert.equal(cosineSimilarity([], []), 0);
});

test('rankBySimilarity sorts descending and respects topK', () => {
  const ranked = rankBySimilarity(['a', 'b', 'c'], [0.2, 0.9, 0.5], 2);
  assert.equal(ranked.length, 2);
  assert.equal(ranked[0].item, 'b');
  assert.equal(ranked[1].item, 'c');
});

test('calculatePortfolioSummary aggregates counts and totals cleanly', () => {
  const summary = calculatePortfolioSummary([
    { number: 1, title: 'Space', division: 'Space', tamBillions: 500, allocatedMillions: 100, convictionScore: 90, status: 'active' },
    { number: 2, title: 'Workers', division: 'AI', tamBillions: 300, allocatedMillions: 50, convictionScore: 60, status: 'building' },
  ]);
  assert.equal(summary.count, 2);
  assert.equal(summary.totalTamBillions, 800);
  assert.equal(summary.totalAllocatedMillions, 150);
  assert.equal(summary.avgConviction, 80);
  assert.equal(summary.activeCount, 1);
  assert.equal(summary.buildingCount, 1);
});

test('computeVentureModel returns realistic aerospace and finance outputs', () => {
  const space = computeVentureModel(1, 30, 50);
  assert.ok(space.metricValue.includes('/kg'));
  assert.ok(space.marginPct >= 18 && space.marginPct <= 82);

  const fund = computeVentureModel(45, 25, 40);
  assert.ok(fund.metricValue.includes('%'));
});

test('escapeHtml neutralizes script tags in standalone preview export', () => {
  assert.equal(escapeHtml('<script>x</script>'), '&lt;script&gt;x&lt;/script&gt;');
  const html = buildStandalonePreviewHtml([
    {
      number: 1,
      title: 'Test <Venture>',
      division: 'Space',
      summary: 'A "safe" test',
      tamBillions: 100,
      allocatedMillions: 25,
      status: 'active',
    },
  ]);
  assert.ok(html.includes('Test &lt;Venture&gt;'));
  assert.ok(!html.includes('Test <Venture>'));
});
