import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SAAS_PLANS,
  computePlanPriceDisplay,
  sanitizeOrgSlug,
  escapeCsvCell,
  buildPortfolioCsv,
  computeStageBreakdown,
  computeSynergyGraphLayout,
  validateAutomationInput,
  computeCheckoutQuote,
  computeRoiEstimate,
  computePipelineFunnel,
  validateDemoRequest,
  buildInvoiceQuoteHtml,
  safeExternalUrl,
  formatAuthError,
} from './saas';

test('computePlanPriceDisplay computes monthly, annual savings, and enterprise custom price', () => {
  const growth = SAAS_PLANS.find((p) => p.id === 'growth')!;
  const monthly = computePlanPriceDisplay(growth, 'monthly');
  const annual = computePlanPriceDisplay(growth, 'annual');
  assert.equal(monthly.amountLabel, '$199');
  assert.equal(annual.amountLabel, '$159');
  assert.equal(annual.annualSavingsPct, 20);

  const enterprise = SAAS_PLANS.find((p) => p.id === 'enterprise')!;
  assert.equal(computePlanPriceDisplay(enterprise, 'annual').amountLabel, 'Custom');
});

test('sanitizeOrgSlug normalizes whitespace, uppercase, and unsafe characters', () => {
  assert.equal(sanitizeOrgSlug('  Meridian Labs! HQ 2026 '), 'meridian-labs-hq-2026');
  assert.equal(sanitizeOrgSlug('!!!'), 'meridian-org');
});

test('escapeCsvCell neutralizes spreadsheet formula injection and quotes commas', () => {
  assert.equal(escapeCsvCell('=SUM(A1:A2)'), "'=SUM(A1:A2)");
  assert.equal(escapeCsvCell('@evil'), "'@evil");
  assert.equal(escapeCsvCell('Space, Compute'), '"Space, Compute"');
});

test('buildPortfolioCsv outputs header and escaped rows', () => {
  const csv = buildPortfolioCsv([
    {
      number: 1,
      title: 'Cheap Space Access',
      division: 'Space, Compute & Hardware',
      tamBillions: 680,
      allocatedMillions: 145,
      convictionScore: 95,
      status: 'scaling',
      summary: 'Reusable orbital delivery',
    },
  ]);
  const lines = csv.split('\n');
  assert.equal(lines.length, 2);
  assert.ok(lines[0].startsWith('Number,Title,Division'));
  assert.ok(lines[1].includes('"Space, Compute & Hardware"'));
});

test('computeStageBreakdown aggregates counts and share percentages', () => {
  const buckets = computeStageBreakdown([
    { status: 'active', allocatedMillions: 100 },
    { status: 'active', allocatedMillions: 50 },
    { status: 'scaling', allocatedMillions: 200 },
    { status: 'research', allocatedMillions: 25 },
  ]);
  const active = buckets.find((b) => b.stage === 'active')!;
  assert.equal(active.count, 2);
  assert.equal(active.allocatedMillions, 150);
  assert.equal(active.sharePct, 50);
});

test('computeSynergyGraphLayout returns unique deterministic positions inside bounds', () => {
  const layout = computeSynergyGraphLayout(
    [
      { number: 1, divisionId: 'a' },
      { number: 2, divisionId: 'a' },
      { number: 3, divisionId: 'b' },
    ],
    ['a', 'b'],
    960,
    560
  );
  assert.equal(layout.length, 3);
  for (const pos of layout) {
    assert.ok(pos.x > 0 && pos.x < 960);
    assert.ok(pos.y > 0 && pos.y < 560);
  }
});

test('validateAutomationInput enforces length and venture range bounds', () => {
  assert.equal(validateAutomationInput({ name: 'A', actionPrompt: 'Run brief now', ventureNumber: 1 }).ok, false);
  assert.equal(validateAutomationInput({ name: 'Weekly Brief', actionPrompt: 'ok', ventureNumber: 1 }).ok, false);
  assert.equal(validateAutomationInput({ name: 'Weekly Brief', actionPrompt: 'Draft executive brief', ventureNumber: 99 }).ok, false);
  assert.equal(validateAutomationInput({ name: 'Weekly Brief', actionPrompt: 'Draft executive brief', ventureNumber: 12 }).ok, true);
});

test('computeCheckoutQuote handles extra seats, annual savings, promo codes, and invalid codes', () => {
  const q = computeCheckoutQuote({
    planId: 'starter',
    cycle: 'annual',
    seats: 5, // 2 extra over 3 included -> $15/mo each = $30/mo extra
    promoCode: 'yc20',
  });
  assert.equal(q.isCustom, false);
  assert.equal(q.extraSeats, 2);
  assert.equal(q.subtotalPeriodUsd, (39 + 30) * 12);
  assert.equal(q.promoApplied?.code, 'YC20');
  assert.equal(q.promoApplied?.discountPct, 20);
  assert.equal(q.totalDueUsd, 828 - Math.round(828 * 0.2));
  assert.ok(q.annualSavingsUsd > 0);

  const bad = computeCheckoutQuote({
    planId: 'growth',
    cycle: 'monthly',
    seats: 10,
    promoCode: 'BOGUS',
  });
  assert.equal(bad.promoApplied, null);
  assert.ok(bad.promoError?.includes('BOGUS'));

  const ent = computeCheckoutQuote({ planId: 'enterprise', cycle: 'annual', seats: 120 });
  assert.equal(ent.isCustom, true);
  assert.equal(ent.totalDueUsd, 0);
});

test('computeRoiEstimate recommends appropriate tier and positive payback', () => {
  const small = computeRoiEstimate({ teamSize: 2, researchHoursPerWeek: 6, hourlyRateUsd: 100 });
  assert.equal(small.recommendedPlan, 'starter');
  assert.ok(small.annualValueUsd > 0);
  assert.ok(small.paybackDays !== null && small.paybackDays >= 1);

  const mid = computeRoiEstimate({ teamSize: 12, researchHoursPerWeek: 8, hourlyRateUsd: 120 });
  assert.equal(mid.recommendedPlan, 'growth');

  const big = computeRoiEstimate({ teamSize: 60, researchHoursPerWeek: 5, hourlyRateUsd: 110 });
  assert.equal(big.recommendedPlan, 'enterprise');
  assert.equal(big.paybackDays, null);
});

test('computePipelineFunnel computes total, weighted value, and close rate', () => {
  const funnel = computePipelineFunnel([
    { stage: 'prospect', valueMillions: 100 },
    { stage: 'diligence', valueMillions: 50 },
    { stage: 'negotiation', valueMillions: 20 },
    { stage: 'closed', valueMillions: 30 },
  ]);
  assert.equal(funnel.totalDeals, 4);
  assert.equal(funnel.totalValueMillions, 200);
  assert.equal(funnel.closedValueMillions, 30);
  assert.equal(funnel.closeRatePct, 25);
  assert.equal(funnel.weightedValueMillions, 15 + 20 + 15 + 30);
});

test('validateDemoRequest checks name, email format, and company', () => {
  assert.equal(validateDemoRequest({ fullName: 'A', workEmail: 'a@b.com', company: 'Acme' }).ok, false);
  assert.equal(validateDemoRequest({ fullName: 'Ada Lovelace', workEmail: 'not-an-email', company: 'Acme' }).ok, false);
  assert.equal(validateDemoRequest({ fullName: 'Ada Lovelace', workEmail: 'ada@acme.io', company: ' ' }).ok, false);
  assert.equal(validateDemoRequest({ fullName: 'Ada Lovelace', workEmail: 'ada@acme.io', company: 'Acme Labs' }).ok, true);
});

test('buildInvoiceQuoteHtml escapes untrusted org and email input', () => {
  const quote = computeCheckoutQuote({ planId: 'growth', cycle: 'annual', seats: 8, promoCode: 'LAUNCH10' });
  const html = buildInvoiceQuoteHtml(quote, {
    orgName: '<script>alert(1)</script>Labs',
    email: 'buyer@example.com',
    paymentMethod: 'ACH / Wire',
  });
  assert.ok(!html.includes('<script>'));
  assert.ok(html.includes('&lt;script&gt;alert(1)&lt;/script&gt;Labs'));
  assert.ok(html.includes('LAUNCH10'));
  assert.ok(html.includes('Preview Notice'));
});

test('safeExternalUrl allows only http(s) URLs and blocks unsafe schemes', () => {
  assert.equal(safeExternalUrl('https://docs.google.com/forms/d/123'), 'https://docs.google.com/forms/d/123');
  assert.equal(safeExternalUrl('http://localhost:3000/test'), 'http://localhost:3000/test');
  assert.equal(safeExternalUrl('javascript:alert(1)'), null);
  assert.equal(safeExternalUrl('data:text/html,<script>alert(1)</script>'), null);
  assert.equal(safeExternalUrl('not a url'), null);
  assert.equal(safeExternalUrl(''), null);
});

test('formatAuthError translates Firebase Auth error codes into actionable messages', () => {
  const domainMsg = formatAuthError({ code: 'auth/unauthorized-domain' }, 'example.com');
  assert.ok(domainMsg.includes('example.com'));
  assert.ok(domainMsg.includes('Authorized domains'));

  assert.ok(formatAuthError({ code: 'auth/popup-blocked' }).includes('pop-up'));
  assert.ok(formatAuthError({ code: 'auth/operation-not-allowed' }).includes('Sign-in method'));
  assert.ok(formatAuthError({ code: 'auth/popup-closed-by-user' }).includes('closed'));
});

