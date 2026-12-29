import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SHARED_HASH_PREFIX,
  buildAttributedSharedReportHtml,
  buildPublicExampleReportPayload,
  buildSanitizedSharePayload,
  decodeSharePayloadFromHash,
  encodeSharePayloadToHash,
} from './shareableReport';
import { collectWorkspaceSnapshot } from './workspaceBackup';

test('buildPublicExampleReportPayload returns complete annotated Permit Checker example', () => {
  const example = buildPublicExampleReportPayload();
  assert.equal(example.attribution, 'Meridian');
  assert.equal(example.kind, 'example');
  assert.ok(example.claims.length >= 10);
  assert.ok(example.experiments.length >= 3);
  assert.ok(example.decisions.length >= 1);
  assert.ok(example.disclaimer && example.disclaimer.includes('sample'));
  assert.ok(example.excludedFields.some((f) => f.includes('Private workspace notes')));
});

test('buildSanitizedSharePayload redacts emails and respects section toggles', () => {
  const snapshot = collectWorkspaceSnapshot();
  snapshot.data.experiments = [
    {
      id: 'exp-1',
      title: 'Interview buyer lead@secret.com',
      ideaLabel: 'Permit pilot',
      hypothesis: 'Test workflow',
      status: 'completed',
      dueDate: '2026-05-01',
      observations: 'Confirmed with ops@company.org during call',
      result: 'validated',
      resultSummary: 'Confirmed recurring pain',
      updatedAtIso: '2026-04-20T00:00:00.000Z',
    },
  ];
  snapshot.data.decisionJournal = [
    {
      id: 'dec-1',
      title: 'Narrow scope',
      ideaLabel: 'Permit pilot',
      originalAssumption: 'Broad platform',
      evidenceAtTime: '3 interviews',
      whatChanged: 'Portal barrier',
      decisionMade: 'narrow',
      reason: 'Talk to director@acme.io next',
      nextReviewDate: '2026-06-01',
      createdDate: '2026-04-20',
      updatedAtIso: '2026-04-20T00:00:00.000Z',
      revisions: [],
    },
  ];

  const payload = buildSanitizedSharePayload({
    title: 'Pilot brief for founder@private.co',
    subtitle: 'Public summary',
    summaryVerdict: 'Narrow and pilot',
    nextGate: 'Complete 3 paid checks',
    includeClaims: false,
    includeExperiments: true,
    includeDecisions: true,
    snapshot,
  });

  assert.equal(payload.claims.length, 0);
  assert.equal(payload.experiments.length, 1);
  assert.equal(payload.decisions.length, 1);
  assert.ok(!payload.title.includes('founder@private.co'));
  assert.ok(!payload.experiments[0].title.includes('lead@secret.com'));
  assert.ok(!payload.experiments[0].observation.includes('ops@company.org'));
  assert.ok(!payload.decisions[0].rationale.includes('director@acme.io'));
});

test('share hash encode/decode round-trips cleanly and rejects corrupt hashes', () => {
  const example = buildPublicExampleReportPayload();
  const hash = encodeSharePayloadToHash(example);
  assert.ok(hash.startsWith(SHARED_HASH_PREFIX));

  const decoded = decodeSharePayloadFromHash(hash);
  assert.ok(decoded);
  assert.equal(decoded?.title, example.title);
  assert.equal(decoded?.attribution, 'Meridian');
  assert.equal(decoded?.claims.length, example.claims.length);

  assert.equal(decodeSharePayloadFromHash(''), null);
  assert.equal(decodeSharePayloadFromHash('#shared=not-valid-base64!!!'), null);
  assert.equal(decodeSharePayloadFromHash('#other=123'), null);
});

test('buildAttributedSharedReportHtml escapes HTML and includes Meridian attribution and privacy boundary', () => {
  const example = buildPublicExampleReportPayload();
  const html = buildAttributedSharedReportHtml({
    ...example,
    title: 'Unsafe <script>alert(1)</script> Brief',
  });
  assert.ok(!html.includes('<script>alert(1)</script>'));
  assert.match(html, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
  assert.match(html, /Published via Meridian/);
  assert.match(html, /Privacy boundary:/);
});
