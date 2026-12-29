import assert from 'node:assert/strict';
import test from 'node:test';
import { buildResearchOpportunityRecords } from './researchLibrary';
import {
  computeWorkspaceAudit,
  createCustomWorkspace,
  exportValidationWorkspaceMarkdown,
  extractAssumptionLedger,
  removeAssumptionLedgerItem,
  seedWorkspaceFromRecord,
  updateAssumptionLedgerItem,
} from './validationWorkspace';

const RECORDS = buildResearchOpportunityRecords();
const NOW_ISO = '2026-12-29T00:00:00Z';

test('seedWorkspaceFromRecord populates all 8 structured sections with source, date, and evidence status on every claim', () => {
  const rec = RECORDS.find((r) => r.id === 23)!;
  const ws = seedWorkspaceFromRecord(rec, NOW_ISO);

  assert.equal(ws.key, 'venture-23');
  assert.ok(ws.problemCustomer.problemStatement.length > 10);
  assert.ok(ws.problemCustomer.claims.length >= 1);
  assert.ok(ws.marketClaims.length >= 2);
  assert.ok(ws.competitors.length >= 1);
  assert.ok(ws.discoveryQuestions.length >= 3);
  assert.ok(ws.wtpAssumptions.length >= 1);
  assert.ok(ws.risks.length >= 1);
  assert.ok(ws.experiments.length >= 2);
  assert.equal(ws.decision.verdict, 'undecided');

  const audit = computeWorkspaceAudit(ws);
  assert.equal(audit.missingSource, 0);
  assert.equal(audit.missingDate, 0);
  assert.ok(audit.totalClaims >= 7);
});

test('computeWorkspaceAudit flags missing sources and warns on unsupported Go / high-confidence decisions', () => {
  const custom = createCustomWorkspace('Invoice follow-up copilot', 'Fintech & SaaS', NOW_ISO);
  custom.decision.verdict = 'go';
  custom.decision.confidence = 'high';
  custom.decision.nextAction = 'Ship pilot to 3 design partners';

  const audit = computeWorkspaceAudit(custom);
  assert.equal(audit.missingSource, 1);
  assert.equal(audit.verified, 0);
  assert.ok(audit.decisionWarnings.some((w) => w.includes('0 claims are marked Verified')));
  assert.ok(audit.decisionWarnings.some((w) => w.includes('High confidence')));
  assert.ok(audit.decisionWarnings.some((w) => w.includes('missing a source')));
});

test('exportValidationWorkspaceMarkdown includes all 8 numbered headings and evidence audit summary', () => {
  const rec = RECORDS.find((r) => r.id === 8)!;
  const ws = seedWorkspaceFromRecord(rec, NOW_ISO);
  ws.decision.verdict = 'narrow';
  ws.decision.nextAction = 'Interview 5 municipal solar permit reviewers';

  const md = exportValidationWorkspaceMarkdown(ws);
  assert.ok(md.includes(`# ${rec.title} — Validation Workspace`));
  assert.ok(md.includes('## 01. Problem & customer definition'));
  assert.ok(md.includes('## 02. Market & demand research'));
  assert.ok(md.includes('## 03. Competitor comparison'));
  assert.ok(md.includes('## 04. Customer discovery questions'));
  assert.ok(md.includes('## 05. Willingness-to-pay assumptions'));
  assert.ok(md.includes('## 06. Risks & unresolved questions'));
  assert.ok(md.includes('## 07. Experiments to test assumptions'));
  assert.ok(md.includes('## 08. Decision based on what was learned'));
  assert.ok(md.includes('Evidence audit:'));
  assert.ok(md.includes('Narrow — tighten customer wedge'));
});

test('extractAssumptionLedger separates known vs guessed items and updateAssumptionLedgerItem edits underlying record cleanly', () => {
  const rec = RECORDS.find((r) => r.id === 23)!;
  const ws = seedWorkspaceFromRecord(rec, NOW_ISO);
  const ledger = extractAssumptionLedger(ws);
  assert.ok(ledger.length >= 7);

  const wtpEntry = ledger.find((e) => e.section === 'wtp');
  assert.ok(wtpEntry);
  assert.equal(wtpEntry.bucket, 'guessed');

  const updated = updateAssumptionLedgerItem(ws, wtpEntry, {
    status: 'verified',
    source: 'Signed pilot LOI #1',
    date: '2026-12-29',
  });
  const after = extractAssumptionLedger(updated).find((e) => e.id === wtpEntry.id);
  assert.ok(after);
  assert.equal(after.bucket, 'known');
  assert.equal(after.source, 'Signed pilot LOI #1');
  assert.equal(after.date, '2026-12-29');
});

test('computeWorkspaceAudit flags stale sources and AI-generated items, and ledger supports correction and removal', () => {
  const rec = RECORDS.find((r) => r.id === 23)!;
  const ws = seedWorkspaceFromRecord(rec, NOW_ISO);
  ws.marketClaims.push({
    id: 'ai-1',
    text: 'AI draft claim about buyer adoption.',
    source: 'Strategy Advisor',
    date: '2026-04-01',
    status: 'assumption',
    kind: 'ai-suggestion',
  });

  const audit = computeWorkspaceAudit(ws, NOW_ISO);
  assert.equal(audit.staleSources, 1);
  assert.equal(audit.byKind['ai-suggestion'], 1);
  assert.ok(audit.decisionWarnings.some((w) => w.includes('stale')));
  assert.ok(audit.decisionWarnings.some((w) => w.includes('AI-generated')));

  const corrected = updateAssumptionLedgerItem(
    ws,
    { id: 'ai-1', section: 'market' },
    {
      text: 'Verified claim from public filing.',
      kind: 'sourced-fact',
      status: 'verified',
      date: '2026-12-15',
      correctionNote: 'Replaced AI draft with Q4 filing.',
    }
  );
  const correctedEntry = extractAssumptionLedger(corrected, NOW_ISO).find((e) => e.id === 'ai-1');
  assert.equal(correctedEntry?.kind, 'sourced-fact');
  assert.equal(correctedEntry?.correctionNote, 'Replaced AI draft with Q4 filing.');
  assert.equal(correctedEntry?.freshness.state, 'fresh');

  const removed = removeAssumptionLedgerItem(corrected, { id: 'ai-1', section: 'market' });
  assert.equal(extractAssumptionLedger(removed, NOW_ISO).some((e) => e.id === 'ai-1'), false);
});
