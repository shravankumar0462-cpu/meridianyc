import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildResearchOpportunityRecords,
  filterResearchOpportunities,
  getOpportunitiesNeedingReview,
  isResearchStale,
} from './researchLibrary';

test('buildResearchOpportunityRecords populates all required fields without missing values', () => {
  const records = buildResearchOpportunityRecords();
  assert.ok(records.length >= 60);
  for (const rec of records) {
    assert.ok(rec.problem.trim().length > 0);
    assert.ok(rec.customer.trim().length > 0);
    assert.ok(rec.existingSolutions.trim().length > 0);
    assert.ok(rec.evidence.trim().length > 0);
    assert.ok(rec.competition.trim().length > 0);
    assert.ok(rec.unknowns.trim().length > 0);
    assert.match(rec.lastReviewed, /^\d{4}-\d{2}-\d{2}$/);
  }
});

test('filterResearchOpportunities filters accurately across all 5 dimensions and saved toggle', () => {
  const records = buildResearchOpportunityRecords();

  const pubSector = filterResearchOpportunities(records, { customerType: 'Public sector' });
  assert.ok(pubSector.length > 0);
  assert.ok(pubSector.every((r) => r.customerType === 'Public sector'));

  const europe = filterResearchOpportunities(records, { geography: 'Europe' });
  assert.ok(europe.length > 0);
  assert.ok(europe.every((r) => r.geography === 'Europe'));

  const compliance = filterResearchOpportunities(records, { problemCategory: 'Compliance & risk' });
  assert.ok(compliance.length > 0);
  assert.ok(compliance.every((r) => r.problemCategory === 'Compliance & risk'));

  const strong = filterResearchOpportunities(records, { evidenceStrength: 'Strong' });
  assert.ok(strong.length > 0);
  assert.ok(strong.every((r) => r.evidenceStrength === 'Strong'));

  const saved = filterResearchOpportunities(records, { savedOnly: true, savedIds: [5, 8] });
  assert.deepEqual(saved.map((r) => r.id), [5, 8]);
});

test('isResearchStale flags reviews older than 60 days accurately', () => {
  assert.equal(isResearchStale('2026-09-01', '2026-12-29', 60), true);
  assert.equal(isResearchStale('2026-12-01', '2026-12-29', 60), false);
});

test('getOpportunitiesNeedingReview prioritizes saved stale opportunities first', () => {
  const records = buildResearchOpportunityRecords();
  const flagged = getOpportunitiesNeedingReview(records, [17], '2026-12-29', 4);
  assert.equal(flagged[0].id, 17);
  assert.ok(flagged.every((f) => f.reviewReason.length > 0));
});
