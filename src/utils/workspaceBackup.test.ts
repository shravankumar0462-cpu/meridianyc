import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  attachBackupIntegrity,
  computeBackupChecksum,
  parseAndValidateBackup,
  runRecoveryDryRunTest,
  verifyBackupIntegrity,
  type MeridianWorkspaceBackup,
} from './workspaceBackup.ts';
import { formatAuthError } from './saas.ts';

function sampleBackup(): MeridianWorkspaceBackup {
  return {
    app: 'meridian',
    schemaVersion: 1,
    exportedAtIso: '2026-12-29T12:00:00.000Z',
    counts: {
      workspaces: 0,
      claims: 0,
      assumptions: 0,
      experiments: 1,
      decisions: 1,
      playbookDone: 2,
      reviewedDates: 0,
      hasFounderFit: false,
    },
    data: {
      validationWorkspaces: {},
      experiments: [
        {
          id: 'exp-1',
          title: 'Interview 5 clinic operators',
          ideaLabel: 'Dental Ops',
          hypothesis: 'Manual billing takes >4 hrs/wk',
          status: 'planned',
          result: 'pending',
          resultSummary: '',
          observations: '',
          dueDate: '2027-01-15',
          createdAt: '2026-12-29',
        } as unknown as MeridianWorkspaceBackup['data']['experiments'][number],
      ],
      decisionJournal: [
        {
          id: 'dec-1',
          title: 'Start with dental billing wedge',
          ideaLabel: 'Dental Ops',
          createdDate: '2026-12-29',
          originalAssumption: 'Small clinics switch for faster claims',
          evidenceAtTime: 'Pilot interview notes',
          whatChanged: '',
          decisionMade: 'proceed',
          reason: 'Clear recurring pain',
          nextReviewDate: '2027-01-20',
          revisions: [],
        } as unknown as MeridianWorkspaceBackup['data']['decisionJournal'][number],
      ],
      founderFitProfile: {
        interests: [],
        skills: [],
        businessTypes: [],
        resources: { weeklyHours: '', capital: '', teamSize: '' },
      } as unknown as MeridianWorkspaceBackup['data']['founderFitProfile'],
      lastMatchInput: null,
      playbookDoneIds: ['step-1', 'step-2'],
      reviewedDateOverrides: {},
    },
  };
}

describe('workspaceBackup integrity & recovery dry run', () => {
  it('computes a deterministic SHA-256 checksum regardless of key order', async () => {
    const a = sampleBackup();
    const b = sampleBackup();
    b.data = {
      reviewedDateOverrides: a.data.reviewedDateOverrides,
      playbookDoneIds: a.data.playbookDoneIds,
      lastMatchInput: a.data.lastMatchInput,
      founderFitProfile: a.data.founderFitProfile,
      decisionJournal: a.data.decisionJournal,
      experiments: a.data.experiments,
      validationWorkspaces: a.data.validationWorkspaces,
    };
    assert.equal(await computeBackupChecksum(a.data), await computeBackupChecksum(b.data));
  });

  it('verifies untampered signed backups and blocks tampered payloads', async () => {
    const signed = await attachBackupIntegrity(sampleBackup());
    const valid = await verifyBackupIntegrity(JSON.stringify(signed));
    assert.equal(valid.ok, true);
    assert.equal(valid.integrityStatus, 'verified');

    const tampered = JSON.parse(JSON.stringify(signed)) as MeridianWorkspaceBackup;
    tampered.data.playbookDoneIds.push('injected-step');
    const rejected = await verifyBackupIntegrity(JSON.stringify(tampered));
    assert.equal(rejected.ok, false);
    assert.equal(rejected.integrityStatus, 'mismatch');
  });

  it('still accepts legacy v1 backups without integrity metadata as legacy-unverified', async () => {
    const raw = JSON.stringify(sampleBackup());
    const base = parseAndValidateBackup(raw);
    assert.equal(base.ok, true);
    const verified = await verifyBackupIntegrity(raw);
    assert.equal(verified.ok, true);
    assert.equal(verified.integrityStatus, 'legacy-unverified');
  });

  it('passes end-to-end recovery dry-run test cleanly', async () => {
    const report = await runRecoveryDryRunTest(sampleBackup());
    assert.equal(report.ok, true);
    assert.equal(report.checks.every((c) => c.passed), true);
    assert.equal(report.counts.experiments, 1);
    assert.equal(report.counts.decisions, 1);
  });

  it('formats common email/password and re-auth errors in plain English', () => {
    assert.match(formatAuthError({ code: 'auth/invalid-credential' }), /not recognized/i);
    assert.match(formatAuthError({ code: 'auth/email-already-in-use' }), /already exists/i);
    assert.match(formatAuthError({ code: 'auth/weak-password' }), /stronger password/i);
    assert.match(formatAuthError({ code: 'auth/requires-recent-login' }), /sign out and sign back in/i);
    assert.match(formatAuthError({ code: 'auth/too-many-requests' }), /Too many attempts/i);
  });
});
