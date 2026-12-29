import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DECISION_WALKTHROUGH_STAGES,
  EVIDENCE_STANDARD_RULES,
  buildSampleResearchReportHtml,
  countEvidenceByKind,
  filterEvidenceByType,
  getSampleResearchReport,
} from './decisionWalkthrough';

test('decision walkthrough contains 4 ordered stages from assumption to decision', () => {
  assert.deepEqual(
    DECISION_WALKTHROUGH_STAGES.map((s) => s.id),
    ['assumption', 'research', 'testing', 'decision']
  );
  const allIds = DECISION_WALKTHROUGH_STAGES.flatMap((s) => s.evidence.map((e) => e.id));
  assert.equal(new Set(allIds).size, allIds.length, 'evidence IDs must be unique');
});

test('evidence standard defines source, estimate, assumption, and unknown rules', () => {
  assert.deepEqual(
    EVIDENCE_STANDARD_RULES.map((r) => r.kind),
    ['source', 'estimate', 'assumption', 'unknown']
  );
  const allEvidence = DECISION_WALKTHROUGH_STAGES.flatMap((s) => s.evidence);
  const counts = countEvidenceByKind(allEvidence);
  assert.ok(counts.source >= 3);
  assert.ok(counts.estimate >= 3);
  assert.ok(counts.assumption >= 3);
  assert.ok(counts.unknown >= 3);
});

test('filterEvidenceByType returns only matching evidence kind', () => {
  const testingEvidence = DECISION_WALKTHROUGH_STAGES[2].evidence;
  const all = filterEvidenceByType(testingEvidence, 'all');
  assert.equal(all.length, testingEvidence.length);

  const sources = filterEvidenceByType(testingEvidence, 'source');
  assert.ok(sources.length > 0);
  assert.ok(sources.every((item) => item.kind === 'source'));

  const unknowns = filterEvidenceByType(testingEvidence, 'unknown');
  assert.ok(unknowns.length > 0);
  assert.ok(unknowns.every((item) => item.kind === 'unknown'));
});

test('buildSampleResearchReportHtml renders all labels and escapes untrusted input', () => {
  const base = getSampleResearchReport();
  const html = buildSampleResearchReportHtml({
    ...base,
    title: '<script>alert("xss")</script> Test Report',
  });
  assert.ok(html.includes('&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt; Test Report'));
  assert.ok(!html.includes('<script>alert("xss")</script>'));
  assert.ok(html.includes('Illustrative Example'));
  assert.ok(html.includes('not affiliated with Y Combinator'));
  for (const label of ['Source', 'Estimate', 'Assumption', 'Unknown']) {
    assert.ok(html.includes(label), `HTML report must include ${label}`);
  }
});
