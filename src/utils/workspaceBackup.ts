import {
  DECISION_JOURNAL_STORAGE_KEY,
  DECISION_OUTCOME_META,
  loadJournalEntries,
  type JournalDecision,
} from './decisionJournal';
import {
  EXPERIMENT_RESULT_META,
  EXPERIMENT_STATUS_META,
  EXPERIMENT_TRACKER_STORAGE_KEY,
  loadTrackedExperiments,
  type TrackedExperiment,
} from './experimentTracker';
import {
  FOUNDER_FIT_PROFILE_KEY,
  loadFounderFitProfile,
  type FounderFitProfile,
} from './founderFit';
import {
  LAST_MATCH_STORAGE_KEY,
  PLAYBOOK_STORAGE_KEY,
  loadLastMatchInput,
  loadSavedPlaybookIds,
  type SavedMatchInput,
} from './founderReport';
import { FOUNDER_FIT_FORMULA_SUMMARY } from './entitlements';
import {
  RESEARCH_REVIEWS_STORAGE_KEY,
  loadReviewedDateOverrides,
} from './researchLibrary';
import {
  VALIDATION_WORKSPACES_STORAGE_KEY,
  computeWorkspaceAudit,
  exportValidationWorkspaceMarkdown,
  loadValidationWorkspaces,
  type IdeaValidationWorkspace,
} from './validationWorkspace';
import { MAX_BACKUP_UPLOAD_BYTES, hasDangerousObjectKeys } from './researchQuality';

export const BACKUP_SCHEMA_VERSION = 1 as const;
export const PRE_RESTORE_STORAGE_KEY = 'meridian_pre_restore_snapshot_v1';

export interface SaveResult {
  ok: boolean;
  savedAtIso: string;
  error?: string;
}

export interface WorkspaceBackupCounts {
  workspaces: number;
  claims: number;
  assumptions: number;
  experiments: number;
  decisions: number;
  playbookDone: number;
  reviewedDates: number;
  hasFounderFit: boolean;
}

export interface BackupIntegrityMeta {
  algorithm: 'sha256';
  checksum: string;
}

export interface MeridianWorkspaceBackup {
  app: 'meridian';
  schemaVersion: typeof BACKUP_SCHEMA_VERSION;
  exportedAtIso: string;
  counts: WorkspaceBackupCounts;
  integrity?: BackupIntegrityMeta;
  data: {
    validationWorkspaces: Record<string, IdeaValidationWorkspace>;
    experiments: TrackedExperiment[];
    decisionJournal: JournalDecision[];
    founderFitProfile: FounderFitProfile;
    lastMatchInput: SavedMatchInput | null;
    playbookDoneIds: string[];
    reviewedDateOverrides: Record<number, string>;
  };
}

export interface BackupValidationResult {
  ok: boolean;
  backup?: MeridianWorkspaceBackup;
  integrityStatus?: 'verified' | 'legacy-unverified' | 'mismatch';
  error?: string;
}

export interface RecoveryDryRunResult {
  ok: boolean;
  testedAtIso: string;
  checksum: string;
  payloadBytes: number;
  counts: WorkspaceBackupCounts;
  checks: Array<{ label: string; passed: boolean; detail: string }>;
}

/**
 * Persists a JSON payload into localStorage and explicitly reports success or
 * quota/security errors instead of silently swallowing them.
 */
export function safePersistJson<T>(key: string, value: T): SaveResult {
  const savedAtIso = new Date().toISOString();
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return {
        ok: false,
        savedAtIso,
        error: 'Browser storage is unavailable in this environment.',
      };
    }
    window.localStorage.setItem(key, JSON.stringify(value));
    return { ok: true, savedAtIso };
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Unable to save to browser storage.';
    const isQuota =
      message.toLowerCase().includes('quota') ||
      (err instanceof DOMException &&
        (err.name === 'QuotaExceededError' || err.code === 22));
    return {
      ok: false,
      savedAtIso,
      error: isQuota
        ? 'Browser storage is full. Export a JSON backup and remove unused workspaces.'
        : `Could not save locally: ${message}`,
    };
  }
}

export function formatSaveClock(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'just now';
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export function computeBackupCounts(
  data: MeridianWorkspaceBackup['data']
): WorkspaceBackupCounts {
  const wsList = Object.values(data.validationWorkspaces ?? {});
  let claims = 0;
  let assumptions = 0;
  for (const ws of wsList) {
    const audit = computeWorkspaceAudit(ws);
    claims += audit.totalClaims;
    assumptions += audit.assumption + audit.needsCheck + audit.disputed;
  }

  return {
    workspaces: wsList.length,
    claims,
    assumptions,
    experiments: data.experiments.length,
    decisions: data.decisionJournal.length,
    playbookDone: data.playbookDoneIds.length,
    reviewedDates: Object.keys(data.reviewedDateOverrides).length,
    hasFounderFit: Boolean(
      data.founderFitProfile &&
        ((data.founderFitProfile.interests?.length ?? 0) > 0 ||
          (data.founderFitProfile.skills?.length ?? 0) > 0)
    ),
  };
}

export function collectWorkspaceSnapshot(
  nowIso: string = new Date().toISOString()
): MeridianWorkspaceBackup {
  const data: MeridianWorkspaceBackup['data'] = {
    validationWorkspaces: loadValidationWorkspaces(),
    experiments: loadTrackedExperiments(),
    decisionJournal: loadJournalEntries(),
    founderFitProfile: loadFounderFitProfile(),
    lastMatchInput: loadLastMatchInput(),
    playbookDoneIds: loadSavedPlaybookIds(),
    reviewedDateOverrides: loadReviewedDateOverrides(),
  };

  return {
    app: 'meridian',
    schemaVersion: BACKUP_SCHEMA_VERSION,
    exportedAtIso: nowIso,
    counts: computeBackupCounts(data),
    data,
  };
}

function canonicalizeForHash(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(canonicalizeForHash);
  if (isPlainObject(value)) {
    const sorted: Record<string, unknown> = {};
    for (const key of Object.keys(value).sort()) {
      sorted[key] = canonicalizeForHash(value[key]);
    }
    return sorted;
  }
  return value;
}

function bytesToHex(buffer: ArrayBuffer | Uint8Array): string {
  const view = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  return Array.from(view)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

/**
 * Computes a deterministic SHA-256 checksum over the canonicalized `data`
 * payload using Web Crypto (available in modern browsers and Node 20+).
 */
export async function computeBackupChecksum(
  data: MeridianWorkspaceBackup['data']
): Promise<string> {
  const canonical = JSON.stringify(canonicalizeForHash(data));
  const subtle = globalThis.crypto?.subtle;
  if (subtle) {
    const encoded = new TextEncoder().encode(canonical);
    const digest = await subtle.digest('SHA-256', encoded);
    return bytesToHex(digest);
  }
  // Minimal deterministic FNV-1a double hash fallback only if SubtleCrypto is unavailable
  let h1 = 0x811c9dc5;
  let h2 = 0x811c9dc5;
  for (let i = 0; i < canonical.length; i += 1) {
    const ch = canonical.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 0x01000193) >>> 0;
    h2 = Math.imul(h2 ^ (ch + i), 0x01000193) >>> 0;
  }
  return `${h1.toString(16).padStart(8, '0')}${h2.toString(16).padStart(8, '0')}`;
}

export async function attachBackupIntegrity(
  backup: MeridianWorkspaceBackup
): Promise<MeridianWorkspaceBackup> {
  const checksum = await computeBackupChecksum(backup.data);
  return {
    ...backup,
    integrity: { algorithm: 'sha256', checksum },
  };
}

export async function verifyBackupIntegrity(
  rawText: string
): Promise<BackupValidationResult> {
  const base = parseAndValidateBackup(rawText);
  if (!base.ok || !base.backup) return base;

  const parsed = JSON.parse(rawText) as { integrity?: unknown };
  if (!isPlainObject(parsed.integrity)) {
    return { ...base, integrityStatus: 'legacy-unverified' };
  }
  const declaredAlg = parsed.integrity.algorithm;
  const declaredSum = parsed.integrity.checksum;
  if (declaredAlg !== 'sha256' || typeof declaredSum !== 'string' || !/^[a-f0-9]{16,64}$/i.test(declaredSum)) {
    return {
      ok: false,
      integrityStatus: 'mismatch',
      error: 'Backup integrity metadata is malformed. Import rejected to protect your workspace.',
    };
  }
  const actualSum = await computeBackupChecksum(base.backup.data);
  if (actualSum.toLowerCase() !== declaredSum.toLowerCase()) {
    return {
      ok: false,
      integrityStatus: 'mismatch',
      error: 'Backup checksum mismatch — this file may be corrupted or modified. Restore was blocked.',
    };
  }
  return {
    ok: true,
    integrityStatus: 'verified',
    backup: {
      ...base.backup,
      integrity: { algorithm: 'sha256', checksum: actualSum },
    },
  };
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

/**
 * Strictly validates an imported backup file before touching localStorage.
 * Prevents foreign JSON, missing fields, or mismatched versions from
 * corrupting a user's workspace.
 */
export function parseAndValidateBackup(rawText: string): BackupValidationResult {
  if (!rawText || !rawText.trim()) {
    return { ok: false, error: 'Selected file is empty.' };
  }
  if (rawText.length > MAX_BACKUP_UPLOAD_BYTES) {
    return { ok: false, error: 'Backup file exceeds the 2 MB safety limit.' };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return { ok: false, error: 'File is not valid JSON.' };
  }

  if (hasDangerousObjectKeys(parsed)) {
    return { ok: false, error: 'Backup file contains unsafe object keys and was rejected.' };
  }

  if (!isPlainObject(parsed)) {
    return { ok: false, error: 'Backup file must contain a JSON object.' };
  }

  if (parsed.app !== 'meridian') {
    return {
      ok: false,
      error: 'This JSON file does not appear to be a Meridian workspace backup.',
    };
  }

  if (parsed.schemaVersion !== BACKUP_SCHEMA_VERSION) {
    return {
      ok: false,
      error: `Unsupported backup schema version (${String(parsed.schemaVersion)}). Expected v${BACKUP_SCHEMA_VERSION}.`,
    };
  }

  const data = parsed.data;
  if (!isPlainObject(data)) {
    return { ok: false, error: 'Backup file is missing its data section.' };
  }

  if (!isPlainObject(data.validationWorkspaces)) {
    return { ok: false, error: 'Backup validationWorkspaces field is invalid.' };
  }

  if (!Array.isArray(data.experiments)) {
    return { ok: false, error: 'Backup experiments list is invalid.' };
  }

  if (!Array.isArray(data.decisionJournal)) {
    return { ok: false, error: 'Backup decisionJournal list is invalid.' };
  }

  if (!isPlainObject(data.founderFitProfile)) {
    return { ok: false, error: 'Backup founderFitProfile field is invalid.' };
  }

  if (!Array.isArray(data.playbookDoneIds)) {
    return { ok: false, error: 'Backup playbookDoneIds list is invalid.' };
  }

  if (!isPlainObject(data.reviewedDateOverrides)) {
    return { ok: false, error: 'Backup reviewedDateOverrides field is invalid.' };
  }

  const validWorkspaces: Record<string, IdeaValidationWorkspace> = {};
  for (const [k, v] of Object.entries(data.validationWorkspaces)) {
    if (isPlainObject(v) && typeof v.key === 'string' && typeof v.title === 'string') {
      validWorkspaces[k] = v as unknown as IdeaValidationWorkspace;
    }
  }

  const validExperiments = data.experiments.filter(
    (item): item is TrackedExperiment =>
      isPlainObject(item) && typeof item.id === 'string' && typeof item.title === 'string'
  );

  const validDecisions = data.decisionJournal.filter(
    (item): item is JournalDecision =>
      isPlainObject(item) && typeof item.id === 'string' && typeof item.title === 'string'
  );

  const validPlaybookIds = data.playbookDoneIds.filter(
    (id): id is string => typeof id === 'string'
  );

  const normalizedData: MeridianWorkspaceBackup['data'] = {
    validationWorkspaces: validWorkspaces,
    experiments: validExperiments,
    decisionJournal: validDecisions,
    founderFitProfile: data.founderFitProfile as unknown as FounderFitProfile,
    lastMatchInput: isPlainObject(data.lastMatchInput)
      ? (data.lastMatchInput as unknown as SavedMatchInput)
      : null,
    playbookDoneIds: validPlaybookIds,
    reviewedDateOverrides: data.reviewedDateOverrides as Record<number, string>,
  };

  return {
    ok: true,
    backup: {
      app: 'meridian',
      schemaVersion: BACKUP_SCHEMA_VERSION,
      exportedAtIso:
        typeof parsed.exportedAtIso === 'string'
          ? parsed.exportedAtIso
          : new Date().toISOString(),
      counts: computeBackupCounts(normalizedData),
      data: normalizedData,
    },
  };
}

export function hasPreRestoreSnapshot(): boolean {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return false;
    return Boolean(window.localStorage.getItem(PRE_RESTORE_STORAGE_KEY));
  } catch {
    return false;
  }
}

export function clearPreRestoreSnapshot(): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.removeItem(PRE_RESTORE_STORAGE_KEY);
    }
  } catch {
    // Ignore storage removal errors
  }
}

function writeBackupToStorage(
  backup: MeridianWorkspaceBackup
): { ok: boolean; counts: WorkspaceBackupCounts; error?: string } {
  const writes: Array<[string, unknown]> = [
    [VALIDATION_WORKSPACES_STORAGE_KEY, backup.data.validationWorkspaces],
    [EXPERIMENT_TRACKER_STORAGE_KEY, backup.data.experiments],
    [DECISION_JOURNAL_STORAGE_KEY, backup.data.decisionJournal],
    [FOUNDER_FIT_PROFILE_KEY, backup.data.founderFitProfile],
    [PLAYBOOK_STORAGE_KEY, backup.data.playbookDoneIds],
    [RESEARCH_REVIEWS_STORAGE_KEY, backup.data.reviewedDateOverrides],
  ];

  if (backup.data.lastMatchInput) {
    writes.push([LAST_MATCH_STORAGE_KEY, backup.data.lastMatchInput]);
  }

  for (const [key, value] of writes) {
    const res = safePersistJson(key, value);
    if (!res.ok) {
      return {
        ok: false,
        counts: backup.counts,
        error: res.error ?? `Failed while restoring ${key}.`,
      };
    }
  }

  return { ok: true, counts: backup.counts };
}

/**
 * Saves a rollback snapshot first, then restores a validated backup into
 * localStorage, checking every write and returning an explicit error if any write fails.
 */
export function restoreWorkspaceBackup(
  backup: MeridianWorkspaceBackup
): { ok: boolean; counts: WorkspaceBackupCounts; rollbackSaved: boolean; error?: string } {
  let rollbackSaved = false;
  try {
    const pre = collectWorkspaceSnapshot();
    const saved = safePersistJson(PRE_RESTORE_STORAGE_KEY, pre);
    rollbackSaved = saved.ok;
  } catch {
    rollbackSaved = false;
  }

  const res = writeBackupToStorage(backup);
  return { ...res, rollbackSaved };
}

/**
 * Reverts the workspace back to the automatic pre-restore snapshot saved
 * immediately prior to the last restore operation.
 */
export function undoLastRestore(): { ok: boolean; counts?: WorkspaceBackupCounts; error?: string } {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return { ok: false, error: 'Browser storage is unavailable.' };
    }
    const raw = window.localStorage.getItem(PRE_RESTORE_STORAGE_KEY);
    if (!raw) {
      return { ok: false, error: 'No previous pre-restore snapshot is available.' };
    }
    const validated = parseAndValidateBackup(raw);
    if (!validated.ok || !validated.backup) {
      return { ok: false, error: validated.error ?? 'Pre-restore snapshot could not be read.' };
    }
    const result = writeBackupToStorage(validated.backup);
    if (result.ok) {
      clearPreRestoreSnapshot();
    }
    return result;
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Rollback failed.' };
  }
}

/**
 * Executes a non-destructive end-to-end backup & recovery dry run:
 * snapshots current data, attaches SHA-256 checksum, serializes, parses,
 * verifies checksum integrity, and asserts zero record drift.
 */
export async function runRecoveryDryRunTest(
  sourceBackup?: MeridianWorkspaceBackup
): Promise<RecoveryDryRunResult> {
  const testedAtIso = new Date().toISOString();
  const base = sourceBackup ?? collectWorkspaceSnapshot(testedAtIso);
  const signed = await attachBackupIntegrity(base);
  const serialized = JSON.stringify(signed);
  const payloadBytes = new TextEncoder().encode(serialized).length;
  const verified = await verifyBackupIntegrity(serialized);
  const restored = verified.backup;

  const countsMatch = Boolean(
    restored &&
      restored.counts.workspaces === base.counts.workspaces &&
      restored.counts.claims === base.counts.claims &&
      restored.counts.experiments === base.counts.experiments &&
      restored.counts.decisions === base.counts.decisions &&
      restored.counts.playbookDone === base.counts.playbookDone
  );

  const checks = [
    {
      label: 'Schema & key safety validation',
      passed: verified.ok,
      detail: verified.ok ? 'Passed strict v1 schema and unsafe-key scan' : verified.error ?? 'Failed',
    },
    {
      label: 'SHA-256 integrity checksum',
      passed: verified.integrityStatus === 'verified',
      detail:
        verified.integrityStatus === 'verified'
          ? `Verified digest ${signed.integrity?.checksum.slice(0, 12)}…`
          : `Status: ${verified.integrityStatus ?? 'error'}`,
    },
    {
      label: 'Round-trip record parity',
      passed: countsMatch,
      detail: countsMatch
        ? `${base.counts.workspaces} workspaces · ${base.counts.experiments} experiments · ${base.counts.decisions} decisions`
        : 'Record counts drifted after round-trip parse',
    },
    {
      label: 'Upload safety limit (< 2 MB)',
      passed: payloadBytes <= MAX_BACKUP_UPLOAD_BYTES,
      detail: `${(payloadBytes / 1024).toFixed(1)} KB serialized`,
    },
  ];

  return {
    ok: checks.every((c) => c.passed),
    testedAtIso,
    checksum: signed.integrity?.checksum ?? '',
    payloadBytes,
    counts: base.counts,
    checks,
  };
}

/**
 * Builds one cohesive, source-linked Markdown dossier containing every pillar
 * of the user's local workspace (Founder Fit, Research & Assumptions,
 * Experiments, and Decision History).
 */
export function buildUnifiedWorkspaceMarkdown(
  backup: MeridianWorkspaceBackup
): string {
  const date = backup.exportedAtIso.slice(0, 10);
  const { data, counts } = backup;
  const profile = data.founderFitProfile;

  const lines: string[] = [
    '# Meridian — Complete Workspace Dossier',
    '',
    `- **Exported:** ${date}`,
    `- **Workspaces:** ${counts.workspaces}`,
    `- **Total claims & notes:** ${counts.claims} (${counts.assumptions} still unverified/disputed)`,
    `- **Experiments:** ${counts.experiments}`,
    `- **Decisions:** ${counts.decisions}`,
    `- **Playbook milestones complete:** ${counts.playbookDone}/18`,
    '',
    '---',
    '',
    '## 1. Founder Fit Engine Profile',
    `- **Interests:** ${profile.interests?.length ? profile.interests.join(', ') : '_None selected_'}`,
    `- **Skills:** ${profile.skills?.length ? profile.skills.join(', ') : '_None selected_'}`,
    `- **Preferred business types:** ${profile.businessTypes?.length ? profile.businessTypes.join(', ') : '_Any_'}`,
    `- **Available time:** ${profile.resources?.weeklyHours ?? '_Unspecified_'} · **Capital:** ${profile.resources?.capital ?? '_Unspecified_'} · **Team:** ${profile.resources?.teamSize ?? '_Unspecified_'}`,
    `- **Formula:** ${FOUNDER_FIT_FORMULA_SUMMARY}`,
    '',
    '---',
    '',
    '## 2. Source-Linked Validation Workspaces & Assumptions',
    '',
  ];

  const wsList = Object.values(data.validationWorkspaces);
  if (wsList.length === 0) {
    lines.push('_No edited validation workspaces saved yet. Open Validate an idea to begin._', '');
  } else {
    for (const ws of wsList) {
      lines.push(exportValidationWorkspaceMarkdown(ws), '---', '');
    }
  }

  lines.push('## 3. Validation Experiments', '');
  if (data.experiments.length === 0) {
    lines.push('_No experiments logged yet._', '');
  } else {
    for (const exp of data.experiments) {
      const status = EXPERIMENT_STATUS_META[exp.status]?.label ?? exp.status;
      const result = EXPERIMENT_RESULT_META[exp.result]?.label ?? exp.result;
      lines.push(
        `### ${exp.title}`,
        `- **Idea:** ${exp.ideaLabel || '_General_'} · **Status:** ${status} · **Result:** ${result} · **Due:** ${exp.dueDate || '_No due date_'}`,
        `- **Hypothesis:** ${exp.hypothesis || '_TBD_'}`,
        `- **Summary:** ${exp.resultSummary || '_Pending_'}`,
        ...(exp.observations.trim()
          ? ['- **Observations:**', ...exp.observations.split('\n').map((l) => `  - ${l}`)]
          : []),
        ''
      );
    }
  }

  lines.push('---', '', '## 4. Decision History', '');
  if (data.decisionJournal.length === 0) {
    lines.push('_No decisions recorded yet._', '');
  } else {
    for (const dec of data.decisionJournal) {
      const verdict = DECISION_OUTCOME_META[dec.decisionMade]?.label ?? dec.decisionMade;
      lines.push(
        `### ${dec.title}`,
        `- **Idea:** ${dec.ideaLabel || '_General_'} · **Decision:** ${verdict} · **Next review:** ${dec.nextReviewDate || '_Unset_'}`,
        `- **Original assumption (locked ${dec.createdDate}):** ${dec.originalAssumption}`,
        `- **Evidence at the time:** ${dec.evidenceAtTime || '_None cited_'}`,
        `- **What changed:** ${dec.whatChanged || '_No change recorded yet_'}`,
        `- **Reason:** ${dec.reason}`,
        ...(dec.revisions.length > 0
          ? [`- **Immutable snapshots:** ${dec.revisions.length} review revision(s)`]
          : []),
        ''
      );
    }
  }

  return lines.join('\n');
}
