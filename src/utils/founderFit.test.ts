import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DEFAULT_FOUNDER_FIT_WEIGHTS,
  cloneDefaultProfile,
  evaluateFounderFit,
  normalizeWeights,
  type FounderFitProfile,
} from './founderFit';
import { buildResearchOpportunityRecords } from './researchLibrary';

const NOW_ISO = '2026-12-29T00:00:00Z';
const RECORDS = buildResearchOpportunityRecords();

test('normalizeWeights always sums to exactly 100% including arbitrary and all-zero sliders', () => {
  const cases = [
    DEFAULT_FOUNDER_FIT_WEIGHTS,
    { interests: 5, skills: 5, resources: 5, businessType: 5, evidence: 5 },
    { interests: 1, skills: 2, resources: 3, businessType: 1, evidence: 2 },
    { interests: 5, skills: 0, resources: 0, businessType: 0, evidence: 0 },
    { interests: 0, skills: 0, resources: 0, businessType: 0, evidence: 0 },
  ];

  for (const w of cases) {
    const res = normalizeWeights(w);
    const totalPct = Object.values(res.percents).reduce((a, b) => a + b, 0);
    const totalNorm = Object.values(res.normalized).reduce((a, b) => a + b, 0);
    assert.equal(totalPct, 100);
    assert.ok(Math.abs(totalNorm - 1) < 1e-9);
  }

  const zero = normalizeWeights({ interests: 0, skills: 0, resources: 0, businessType: 0, evidence: 0 });
  assert.equal(zero.allZeroFallback, true);
  assert.equal(zero.percents.interests, 20);
  assert.equal(zero.percents.evidence, 20);
});

test('weightedScore equals exact rounded sum of factor rawScore * normalizedWeight (no magic base/clamp)', () => {
  const profile = cloneDefaultProfile();
  const evaluation = evaluateFounderFit(profile, RECORDS, NOW_ISO);

  assert.equal(evaluation.matches.length, RECORDS.length);
  for (const match of evaluation.matches.slice(0, 15)) {
    const expected = Math.round(
      match.factors.reduce((sum, f) => sum + f.rawScore * (f.weightPercent / 100), 0)
    );
    assert.equal(match.weightedScore, expected);
    for (const f of match.factors) {
      assert.ok(Math.abs(f.weightedContribution - f.rawScore * (f.weightPercent / 100)) < 0.06);
    }
    const weightSum = match.factors.reduce((sum, f) => sum + f.weightPercent, 0);
    assert.equal(weightSum, 100);
  }
});

test('changing interests, skills, resources, and business types shifts top matches', () => {
  const govProfile: FounderFitProfile = {
    interests: ['defense-civic'],
    skills: ['regulatory-policy', 'sales-gtm'],
    resources: { teamSize: 'scaled', capital: 'well-funded', weeklyHours: 'full-time' },
    businessTypes: ['public-sector', 'enterprise'],
    weights: { ...DEFAULT_FOUNDER_FIT_WEIGHTS },
  };

  const devProfile: FounderFitProfile = {
    interests: ['ai-infra'],
    skills: ['engineering', 'data-research'],
    resources: { teamSize: 'solo', capital: 'bootstrapped', weeklyHours: 'part-time' },
    businessTypes: ['developer-tools'],
    weights: { ...DEFAULT_FOUNDER_FIT_WEIGHTS },
  };

  const govTop = evaluateFounderFit(govProfile, RECORDS, NOW_ISO).matches[0];
  const devTop = evaluateFounderFit(devProfile, RECORDS, NOW_ISO).matches[0];

  assert.equal(govTop.record.divisionId, 'defense-civic');
  assert.notEqual(govTop.record.id, devTop.record.id);
  assert.equal(devTop.record.divisionId, 'ai-infra');
});

test('adjusting priority sliders changes weights and can re-rank opportunities', () => {
  const base: FounderFitProfile = {
    interests: ['space-hardware'],
    skills: ['hardware-systems'],
    resources: { teamSize: 'solo', capital: 'bootstrapped', weeklyHours: 'part-time' },
    businessTypes: ['hardware-deeptech'],
    weights: { interests: 5, skills: 2, resources: 0, businessType: 2, evidence: 0 },
  };

  const resourceFirst: FounderFitProfile = {
    ...base,
    weights: { interests: 0, skills: 0, resources: 5, businessType: 0, evidence: 5 },
  };

  const interestTop = evaluateFounderFit(base, RECORDS, NOW_ISO).matches[0];
  const resourceTop = evaluateFounderFit(resourceFirst, RECORDS, NOW_ISO).matches[0];

  assert.equal(interestTop.record.divisionId, 'space-hardware');
  const interestSpaceResScore = interestTop.factors.find((f) => f.id === 'resources')!.rawScore;
  const resourceTopResScore = resourceTop.factors.find((f) => f.id === 'resources')!.rawScore;
  assert.ok(resourceTopResScore > interestSpaceResScore);
});

test('uncertainties surface record unknowns, staleness, limited evidence, and resource mismatch honestly', () => {
  const sparseSolo: FounderFitProfile = {
    interests: ['space-hardware'],
    skills: [],
    resources: { teamSize: 'solo', capital: 'bootstrapped', weeklyHours: 'part-time' },
    businessTypes: [],
    weights: { interests: 0, skills: 0, resources: 0, businessType: 0, evidence: 0 },
  };

  const result = evaluateFounderFit(sparseSolo, RECORDS, NOW_ISO);
  const hardwareMatch = result.matches.find((m) => m.record.id === 1);
  assert.ok(hardwareMatch);
  assert.ok(hardwareMatch.uncertainties.some((u) => u.includes(hardwareMatch.record.unknowns)));
  assert.ok(hardwareMatch.uncertainties.some((u) => u.toLowerCase().includes('no founder skills')));
  assert.ok(hardwareMatch.uncertainties.some((u) => u.toLowerCase().includes('no preferred business type')));
  assert.ok(hardwareMatch.uncertainties.some((u) => u.toLowerCase().includes('equal 20%')));
  assert.ok(hardwareMatch.uncertainties.some((u) => u.toLowerCase().includes('resource mismatch')));

  const staleLimited = result.matches.find((m) => m.record.id === 17);
  assert.ok(staleLimited);
  assert.ok(staleLimited.uncertainties.some((u) => u.includes('Limited')));
  assert.ok(staleLimited.uncertainties.some((u) => u.includes('>60 days ago')));
});
