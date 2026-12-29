import { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  Download,
  FileSpreadsheet,
  FileText,
  Globe,
  RotateCcw,
  Upload,
} from 'lucide-react';
import { ALL_VENTURES } from '../data/ventures';
import { FOUNDER_FIT_FORMULA_SUMMARY, computeStartupMatch } from '../utils/entitlements';
import {
  EVIDENCE_KIND_META,
  SAMPLE_CASE_STUDY,
  buildSampleResearchReportHtml,
  getSampleResearchReport,
} from '../utils/decisionWalkthrough';
import {
  downloadFounderProgressReport,
  loadLastMatchInput,
  loadSavedPlaybookIds,
} from '../utils/founderReport';
import { computePlaybookProgress } from '../utils/playbook';
import type { PrimaryNavId } from '../utils/navigation';
import { EditorialFigure } from './EditorialFigure';
import { EDITORIAL_MEDIA } from '../utils/editorialMedia';
import {
  attachBackupIntegrity,
  buildUnifiedWorkspaceMarkdown,
  collectWorkspaceSnapshot,
  hasPreRestoreSnapshot,
  restoreWorkspaceBackup,
  runRecoveryDryRunTest,
  undoLastRestore,
  verifyBackupIntegrity,
  type MeridianWorkspaceBackup,
  type RecoveryDryRunResult,
} from '../utils/workspaceBackup';
import { clearLocalWorkspaceData } from '../lib/firebase';
import { FREE_RESOURCES, downloadFreeResource } from '../utils/freeResources';
import { ShareReportBuilder } from './ShareReportBuilder';
import type { ShareableReportPayload } from '../utils/shareableReport';

interface Props {
  isAuthenticated: boolean;
  onNavigate: (view: PrimaryNavId) => void;
  onExportCsv: () => void;
  onExportHtml: () => void;
  onOpenPublicReport: (payload: ShareableReportPayload) => void;
}

export function ReportsView({
  isAuthenticated,
  onNavigate,
  onExportCsv,
  onExportHtml,
  onOpenPublicReport,
}: Props) {
  const [downloadedId, setDownloadedId] = useState<string | null>(null);
  const [backupVersion, setBackupVersion] = useState(0);
  const [pendingRestore, setPendingRestore] = useState<MeridianWorkspaceBackup | null>(null);
  const [pendingIntegrity, setPendingIntegrity] = useState<'verified' | 'legacy-unverified' | 'mismatch' | null>(null);
  const [dryRunResult, setDryRunResult] = useState<RecoveryDryRunResult | null>(null);
  const [dryRunBusy, setDryRunBusy] = useState(false);
  const [canUndoRestore, setCanUndoRestore] = useState(() => hasPreRestoreSnapshot());
  const [confirmClearLocal, setConfirmClearLocal] = useState(false);
  const [restoreNotice, setRestoreNotice] = useState<{ tone: 'ok' | 'error'; text: string } | null>(
    null
  );
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const savedInput = useMemo(() => loadLastMatchInput(), [backupVersion]);
  const completedTaskIds = useMemo(() => loadSavedPlaybookIds(), [backupVersion]);
  const progress = useMemo(() => computePlaybookProgress(completedTaskIds), [completedTaskIds]);
  const match = useMemo(
    () => (savedInput ? computeStartupMatch(ALL_VENTURES, savedInput) : null),
    [savedInput]
  );
  const sampleReport = useMemo(() => getSampleResearchReport(), []);
  const snapshot = useMemo(() => collectWorkspaceSnapshot(), [backupVersion]);

  const flash = (id: string) => {
    setDownloadedId(id);
    window.setTimeout(() => setDownloadedId((prev) => (prev === id ? null : prev)), 2200);
  };

  const handleDownloadFounderReport = () => {
    downloadFounderProgressReport({
      match,
      matchInput: savedInput,
      completedTaskIds,
    });
    flash('founder');
  };

  const handleDownloadSampleReport = () => {
    const html = buildSampleResearchReportHtml(sampleReport);
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'meridian-sample-decision-report.html';
    a.click();
    URL.revokeObjectURL(url);
    flash('sample');
  };

  const handleDownloadFullMarkdown = () => {
    const fresh = collectWorkspaceSnapshot();
    const md = buildUnifiedWorkspaceMarkdown(fresh);
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `meridian-workspace-dossier-${fresh.exportedAtIso.slice(0, 10)}.md`;
    a.click();
    URL.revokeObjectURL(url);
    flash('dossier');
  };

  const handleDownloadBackupJson = async () => {
    const fresh = await attachBackupIntegrity(collectWorkspaceSnapshot());
    const blob = new Blob([JSON.stringify(fresh, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `meridian-backup-${fresh.exportedAtIso.slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    flash('backup');
  };

  const handleBackupFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setRestoreNotice(null);
    setPendingIntegrity(null);
    if (file.size > 2 * 1024 * 1024) {
      setPendingRestore(null);
      setRestoreNotice({
        tone: 'error',
        text: 'Uploaded file exceeds the 2 MB safety limit and was not loaded.',
      });
      return;
    }
    const text = await file.text();
    const validated = await verifyBackupIntegrity(text);
    if (!validated.ok || !validated.backup) {
      setPendingRestore(null);
      setRestoreNotice({
        tone: 'error',
        text: validated.error ?? 'Backup file could not be validated.',
      });
      return;
    }
    setPendingRestore(validated.backup);
    setPendingIntegrity(validated.integrityStatus ?? null);
  };

  const handleConfirmRestore = () => {
    if (!pendingRestore) return;
    const res = restoreWorkspaceBackup(pendingRestore);
    if (!res.ok) {
      setRestoreNotice({
        tone: 'error',
        text: res.error ?? 'Restore failed.',
      });
      return;
    }
    setPendingRestore(null);
    setPendingIntegrity(null);
    setCanUndoRestore(res.rollbackSaved || hasPreRestoreSnapshot());
    setBackupVersion((v) => v + 1);
    setRestoreNotice({
      tone: 'ok',
      text: `Restored ${res.counts.workspaces} workspace${res.counts.workspaces === 1 ? '' : 's'}, ${res.counts.experiments} experiment${res.counts.experiments === 1 ? '' : 's'}, and ${res.counts.decisions} decision${res.counts.decisions === 1 ? '' : 's'}.${res.rollbackSaved ? ' A rollback snapshot was saved first.' : ''}`,
    });
  };

  const handleRunDryRun = async () => {
    setDryRunBusy(true);
    try {
      const report = await runRecoveryDryRunTest();
      setDryRunResult(report);
    } finally {
      setDryRunBusy(false);
    }
  };

  const handleUndoRestore = () => {
    const res = undoLastRestore();
    if (!res.ok) {
      setRestoreNotice({ tone: 'error', text: res.error ?? 'Rollback failed.' });
      return;
    }
    setCanUndoRestore(false);
    setBackupVersion((v) => v + 1);
    setRestoreNotice({
      tone: 'ok',
      text: 'Workspace rolled back to the snapshot saved before the last restore.',
    });
  };

  const handleClearLocalData = () => {
    const removed = clearLocalWorkspaceData();
    setConfirmClearLocal(false);
    setPendingRestore(null);
    setCanUndoRestore(false);
    setDryRunResult(null);
    setBackupVersion((v) => v + 1);
    setRestoreNotice({
      tone: 'ok',
      text: `Cleared ${removed} local workspace entr${removed === 1 ? 'y' : 'ies'} from this browser.`,
    });
  };

  return (
    <div className="max-w-[1200px] mx-auto px-5 sm:px-6 py-8 sm:py-10 space-y-8">
      <div className="rounded-2xl border border-[#DCE2DC] bg-white overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-center gap-2">
            <p className="text-xs font-medium text-[#8A562B]">Reports</p>
            <h1 className="text-3xl sm:text-4xl text-[#172321]">
              Decision briefs and workspace exports
            </h1>
            <p className="text-sm text-[#43504C] max-w-xl leading-relaxed">
              Generate portable HTML reports, formula-safe CSV spreadsheets, and printable summaries from your current Founder Fit profile and validation milestones.
            </p>
          </div>
          <div className="lg:col-span-5 relative h-[180px] lg:h-[200px] border-t lg:border-t-0 lg:border-l border-[#DCE2DC] bg-[#EAECE5] overflow-hidden">
            <img
              src={EDITORIAL_MEDIA.reportsPreview.src}
              alt={EDITORIAL_MEDIA.reportsPreview.alt}
              referrerPolicy="no-referrer"
              className="lg:absolute lg:inset-0 w-full h-full object-cover object-center"
            />
          </div>
        </div>
      </div>

      {/* Public Example Report & Shareable Research Result */}
      <ShareReportBuilder onOpenReport={onOpenPublicReport} />

      {/* Complete Workspace Backup, Restore & Source-Linked Export */}
      <section className="border border-[#DCE2DC] rounded-2xl bg-white p-6 sm:p-7 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <div className="text-xs font-mono text-[#8A562B]">Reliable saving &amp; exports</div>
            <h2 className="text-xl text-[#172321]">
              Full workspace backup &amp; source-linked dossier
            </h2>
            <p className="text-sm text-[#43504C] leading-relaxed">
              Every local pillar — Founder Fit, research claims, unverified assumptions, experiments, and decision history — saves automatically in your browser. Export a portable dossier or download a verified JSON backup anytime.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleDownloadFullMarkdown}
              className="h-10 px-4 rounded-xl bg-[#24786A] hover:bg-[#1C6055] text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
            >
              {downloadedId === 'dossier' ? <Check className="w-3.5 h-3.5" /> : <Download className="w-3.5 h-3.5" />}
              {downloadedId === 'dossier' ? 'Dossier exported' : 'Export Dossier (.md)'}
            </button>
            <button
              type="button"
              onClick={() => void handleDownloadBackupJson()}
              className="h-10 px-4 rounded-xl border border-[#C6CFC7] bg-white hover:bg-[#F2F3ED] text-[#172321] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
            >
              {downloadedId === 'backup' ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Download className="w-3.5 h-3.5" />}
              {downloadedId === 'backup' ? 'Backup saved' : 'Backup JSON'}
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={(e) => void handleBackupFileSelected(e)}
              className="hidden"
              aria-label="Choose Meridian JSON backup file"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="h-10 px-4 rounded-xl border border-[#C6CFC7] bg-white hover:bg-[#F2F3ED] text-[#172321] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
            >
              <Upload className="w-3.5 h-3.5" />
              Restore JSON
            </button>
            <button
              type="button"
              disabled={dryRunBusy}
              onClick={() => void handleRunDryRun()}
              className="h-10 px-4 rounded-xl border border-[#C6CFC7] bg-white hover:bg-[#F2F3ED] disabled:opacity-50 text-[#172321] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5 text-[#24786A]" />
              {dryRunBusy ? 'Testing…' : 'Test recovery'}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 border-t border-[#EAECE5] pt-4 text-xs">
          <div className="rounded-xl border border-[#DCE2DC] bg-[#F7F6F1] p-3">
            <div className="text-[11px] text-[#68736F]">Workspaces</div>
            <div className="mt-1 text-base font-mono font-semibold text-[#172321] tabular-nums">
              {snapshot.counts.workspaces}
            </div>
          </div>
          <div className="rounded-xl border border-[#DCE2DC] bg-[#F7F6F1] p-3">
            <div className="text-[11px] text-[#68736F]">Claims tracked</div>
            <div className="mt-1 text-base font-mono font-semibold text-[#172321] tabular-nums">
              {snapshot.counts.claims}
            </div>
          </div>
          <div className="rounded-xl border border-[#DCE2DC] bg-[#F7F6F1] p-3">
            <div className="text-[11px] text-[#68736F]">Unverified</div>
            <div className="mt-1 text-base font-mono font-semibold text-[#8A562B] tabular-nums">
              {snapshot.counts.assumptions}
            </div>
          </div>
          <div className="rounded-xl border border-[#DCE2DC] bg-[#F7F6F1] p-3">
            <div className="text-[11px] text-[#68736F]">Experiments</div>
            <div className="mt-1 text-base font-mono font-semibold text-[#172321] tabular-nums">
              {snapshot.counts.experiments}
            </div>
          </div>
          <div className="rounded-xl border border-[#DCE2DC] bg-[#F7F6F1] p-3">
            <div className="text-[11px] text-[#68736F]">Decisions</div>
            <div className="mt-1 text-base font-mono font-semibold text-[#172321] tabular-nums">
              {snapshot.counts.decisions}
            </div>
          </div>
          <div className="rounded-xl border border-[#DCE2DC] bg-[#F7F6F1] p-3">
            <div className="text-[11px] text-[#68736F]">Milestones</div>
            <div className="mt-1 text-base font-mono font-semibold text-[#24786A] tabular-nums">
              {snapshot.counts.playbookDone}/18
            </div>
          </div>
        </div>

        {pendingRestore && (
          <div className="rounded-xl border border-[#E8CFAF] bg-[#F8EFE6] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1 text-xs text-[#172321]">
              <div className="font-semibold">
                Validated backup from {pendingRestore.exportedAtIso.slice(0, 10)}
                {pendingIntegrity === 'verified' && ' · SHA-256 verified'}
                {pendingIntegrity === 'legacy-unverified' && ' · Legacy backup (no checksum)'}
              </div>
              <p className="text-[#43504C]">
                Ready to restore {pendingRestore.counts.workspaces} workspace{pendingRestore.counts.workspaces === 1 ? '' : 's'}, {pendingRestore.counts.experiments} experiment{pendingRestore.counts.experiments === 1 ? '' : 's'}, {pendingRestore.counts.decisions} decision{pendingRestore.counts.decisions === 1 ? '' : 's'}, and {pendingRestore.counts.playbookDone} milestone{pendingRestore.counts.playbookDone === 1 ? '' : 's'}. A rollback snapshot is saved automatically before restoring.
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleConfirmRestore}
                className="h-9 px-3.5 rounded-lg bg-[#24786A] hover:bg-[#1C6055] text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Confirm restore
              </button>
              <button
                type="button"
                onClick={() => {
                  setPendingRestore(null);
                  setPendingIntegrity(null);
                }}
                className="h-9 px-3 rounded-lg border border-[#C6CFC7] bg-white text-xs font-medium text-[#172321] whitespace-nowrap"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {dryRunResult && (
          <div className="rounded-xl border border-[#B8D7CE] bg-[#EDF5F3] p-4 space-y-2 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold text-[#1D6257]">
                {dryRunResult.ok ? 'Recovery dry-run test passed' : 'Recovery dry-run test reported an issue'}
              </span>
              <span className="font-mono text-[11px] text-[#364440]">
                SHA-256: {dryRunResult.checksum.slice(0, 16)}…
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {dryRunResult.checks.map((c) => (
                <div key={c.label} className="rounded-lg bg-white/80 border border-[#DCE2DC] px-3 py-2 flex items-start justify-between gap-2">
                  <div>
                    <div className="font-medium text-[#172321]">{c.label}</div>
                    <div className="text-[11px] text-[#68736F]">{c.detail}</div>
                  </div>
                  <span className={c.passed ? 'text-[#1D6257] font-semibold' : 'text-red-700 font-semibold'}>
                    {c.passed ? 'Pass' : 'Fail'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#EAECE5] text-xs">
          <div className="flex flex-wrap items-center gap-2">
            {canUndoRestore && (
              <button
                type="button"
                onClick={handleUndoRestore}
                className="h-8 px-3 rounded-lg border border-[#D8B491] bg-[#FDF6EF] hover:bg-[#F9EBDC] text-[#8A562B] font-semibold inline-flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Undo last restore
              </button>
            )}
            <span className="text-[#68736F]">
              JSON backups are signed with SHA-256 checksums to catch corruption before restore.
            </span>
          </div>
          {!confirmClearLocal ? (
            <button
              type="button"
              onClick={() => setConfirmClearLocal(true)}
              className="text-xs font-medium text-red-700 hover:underline"
            >
              Delete local workspace data
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <span className="text-red-800 font-medium">Clear all local records?</span>
              <button
                type="button"
                onClick={handleClearLocalData}
                className="h-7 px-2.5 rounded-lg bg-red-700 hover:bg-red-800 text-white text-[11px] font-semibold"
              >
                Yes, clear
              </button>
              <button
                type="button"
                onClick={() => setConfirmClearLocal(false)}
                className="h-7 px-2.5 rounded-lg border border-[#C6CFC7] bg-white text-[#43504C] text-[11px] font-semibold"
              >
                Cancel
              </button>
            </div>
          )}
        </div>

        {restoreNotice && (
          <div
            role={restoreNotice.tone === 'error' ? 'alert' : 'status'}
            className={`rounded-xl border px-4 py-3 text-xs flex items-center gap-2 ${
              restoreNotice.tone === 'error'
                ? 'border-red-200 bg-red-50 text-red-800'
                : 'border-emerald-200 bg-emerald-50 text-emerald-800'
            }`}
          >
            {restoreNotice.tone === 'error' ? (
              <AlertTriangle className="w-4 h-4 shrink-0" />
            ) : (
              <Check className="w-4 h-4 shrink-0" />
            )}
            <span>{restoreNotice.text}</span>
          </div>
        )}
      </section>

      {/* Primary Report: Live Founder Progress & Opportunity Report */}
      <section className="border border-[#DCE2DC] rounded-2xl bg-white p-6 sm:p-7 space-y-5">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <div className="text-xs font-mono text-[#68736F]">Live local progress</div>
            <h2 className="text-xl font-semibold text-[#172321]">
              Founder Progress &amp; Opportunity Report
            </h2>
            <p className="text-sm text-[#43504C] leading-relaxed">
              Combines your latest Founder Fit Engine match, explicit scoring formula, 30-day validation plan, and completed milestone checklist into one standalone HTML file.
            </p>
          </div>
          <button
            type="button"
            onClick={handleDownloadFounderReport}
            className="h-10 px-4 rounded-lg bg-[#24786A] hover:bg-[#1C6055] text-white text-xs font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 transition-colors"
          >
            {downloadedId === 'founder' ? <Check className="w-3.5 h-3.5" /> : <Download className="w-3.5 h-3.5" />}
            {downloadedId === 'founder' ? 'Report downloaded' : 'Download HTML Report'}
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 border-t border-[#DCE2DC] pt-5">
          <div className="space-y-1">
            <div className="text-xs text-[#68736F]">Matched opportunity</div>
            {match ? (
              <>
                <div className="text-sm font-semibold text-[#172321]">
                  #{String(match.topMatch.venture.number).padStart(2, '0')} {match.topMatch.venture.title}
                </div>
                <div className="text-xs text-[#68736F] font-mono tabular-nums">
                  Fit score: {match.topMatch.fitScore}/100
                </div>
              </>
            ) : (
              <div className="space-y-1.5">
                <div className="text-sm font-medium text-[#43504C]">Not run yet</div>
                <button
                  type="button"
                  onClick={() => onNavigate('founder-fit')}
                  className="text-xs font-semibold text-[#24786A] hover:underline inline-flex items-center gap-1"
                >
                  Open Founder fit
                  <ArrowRight className="w-3 h-3" />
                </button>
              </div>
            )}
          </div>

          <div className="space-y-1">
            <div className="text-xs text-[#68736F]">Validation milestones</div>
            <div className="text-sm font-semibold text-[#172321] font-mono tabular-nums">
              {progress.completedCount} / {progress.totalCount} complete ({progress.percent}%)
            </div>
            <button
              type="button"
              onClick={() => onNavigate('experiments')}
              className="text-xs font-semibold text-[#172321] hover:text-[#24786A] inline-flex items-center gap-1 transition-colors"
            >
              Update checklist
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>

          <div className="space-y-1">
            <div className="text-xs text-[#68736F]">Scoring formula</div>
            <p className="text-xs text-[#43504C] font-mono leading-relaxed">
              {FOUNDER_FIT_FORMULA_SUMMARY}
            </p>
          </div>
        </div>
      </section>

      {/* Sample Decision Brief Preview */}
      <section className="border border-[#DCE2DC] rounded-xl bg-white p-6 sm:p-7 space-y-5">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs font-mono text-[#68736F]">
              Sample decision brief · Illustrative example
            </div>
            <h2 className="text-xl font-semibold text-[#172321]">{sampleReport.title}</h2>
            <p className="text-xs text-[#43504C]">{sampleReport.scope}</p>
          </div>
          <button
            type="button"
            onClick={handleDownloadSampleReport}
            className="h-10 px-4 rounded-lg border border-[#C6CFC7] bg-white hover:bg-[#EAECE5] text-xs font-semibold text-[#172321] inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 transition-colors"
          >
            {downloadedId === 'sample' ? <Check className="w-3.5 h-3.5" /> : <Download className="w-3.5 h-3.5" />}
            {downloadedId === 'sample' ? 'Sample downloaded' : 'Download Sample Brief'}
          </button>
        </div>

        <div className="overflow-x-auto border-t border-[#DCE2DC] pt-4">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#DCE2DC] text-[#68736F]">
                <th className="py-2 pr-4 font-medium">Stage</th>
                <th className="py-2 pr-4 font-medium">Primary finding</th>
                <th className="py-2 pr-4 font-medium">Label</th>
                <th className="py-2 font-medium">Outcome</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DCE2DC]">
              {sampleReport.stages.map((st) => {
                const lead = st.evidence[0];
                const meta = EVIDENCE_KIND_META[lead.kind];
                return (
                  <tr key={st.id}>
                    <td className="py-3 pr-4 font-mono text-[#172321] whitespace-nowrap">
                      {st.stepNumber} · {st.label}
                    </td>
                    <td className="py-3 pr-4 text-[#364440] leading-relaxed">{lead.statement}</td>
                    <td className={`py-3 pr-4 font-mono font-semibold whitespace-nowrap ${meta.badgeClass}`}>
                      {meta.label}
                    </td>
                    <td className="py-3 text-[#43504C] whitespace-nowrap">{st.beforeAfter.value}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-[#68736F]">{SAMPLE_CASE_STUDY.disclaimer}</p>
      </section>

      {/* Secondary Export Utilities */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
        <article className="border border-[#DCE2DC] rounded-2xl bg-white overflow-hidden flex flex-col justify-between card-lift">
          <div>
            <EditorialFigure
              src={EDITORIAL_MEDIA.evidenceArchive.src}
              alt={EDITORIAL_MEDIA.evidenceArchive.alt}
              aspectClass="aspect-[16/9]"
              roundedClass="rounded-none"
              className="[&>div]:border-0 [&>div]:border-b [&>div]:border-[#DCE2DC]"
            />
            <div className="p-6 space-y-2">
              <FileSpreadsheet className="w-4 h-4 text-[#24786A]" />
              <h3 className="text-xl text-[#172321]">Startup Library CSV</h3>
              <p className="text-xs text-[#43504C] leading-relaxed">
                Export all 67 tracks, illustrative market sizes, and your current allocation sliders in formula-safe CSV format.
              </p>
            </div>
          </div>
          <div className="px-6 pb-6">
            <button
              type="button"
              onClick={() => {
                onExportCsv();
                flash('csv');
              }}
              className="h-9 px-3.5 rounded-xl border border-[#C6CFC7] bg-white hover:bg-[#EAECE5] text-xs font-semibold text-[#172321] inline-flex items-center gap-1.5 transition-colors"
            >
              {downloadedId === 'csv' ? <Check className="w-3.5 h-3.5" /> : <Download className="w-3.5 h-3.5" />}
              {downloadedId === 'csv' ? 'Exported' : 'Export CSV'}
            </button>
          </div>
        </article>

        <article className="border border-[#DCE2DC] rounded-2xl bg-white overflow-hidden flex flex-col justify-between card-lift">
          <div>
            <EditorialFigure
              src={EDITORIAL_MEDIA.workflowDiscover.src}
              alt={EDITORIAL_MEDIA.workflowDiscover.alt}
              aspectClass="aspect-[16/9]"
              roundedClass="rounded-none"
              className="[&>div]:border-0 [&>div]:border-b [&>div]:border-[#DCE2DC]"
            />
            <div className="p-6 space-y-2">
              <Globe className="w-4 h-4 text-[#24786A]" />
              <h3 className="text-xl text-[#172321]">Offline HTML Preview</h3>
              <p className="text-xs text-[#43504C] leading-relaxed">
                Generate a self-contained HTML summary of your current startup portfolio view to share via email or archive locally.
              </p>
            </div>
          </div>
          <div className="px-6 pb-6">
            <button
              type="button"
              onClick={() => {
                onExportHtml();
                flash('html');
              }}
              className="h-9 px-3.5 rounded-xl border border-[#C6CFC7] bg-white hover:bg-[#EAECE5] text-xs font-semibold text-[#172321] inline-flex items-center gap-1.5 transition-colors"
            >
              {downloadedId === 'html' ? <Check className="w-3.5 h-3.5" /> : <Download className="w-3.5 h-3.5" />}
              {downloadedId === 'html' ? 'Exported' : 'Export HTML'}
            </button>
          </div>
        </article>

        <article className="border border-[#DCE2DC] rounded-2xl bg-white overflow-hidden flex flex-col justify-between card-lift">
          <div>
            <EditorialFigure
              src={EDITORIAL_MEDIA.serverInfra.src}
              alt={EDITORIAL_MEDIA.serverInfra.alt}
              aspectClass="aspect-[16/9]"
              roundedClass="rounded-none"
              className="[&>div]:border-0 [&>div]:border-b [&>div]:border-[#DCE2DC]"
            />
            <div className="p-6 space-y-2">
              <FileText className="w-4 h-4 text-[#24786A]" />
              <h3 className="text-xl text-[#172321]">Cloud CRM &amp; JSON Backup</h3>
              <p className="text-xs text-[#43504C] leading-relaxed">
                {isAuthenticated
                  ? 'Signed-in CRM CSV and full JSON account backups are available inside Settings and billing or Validate an idea.'
                  : 'Sign in with Google to access private CRM pipeline CSV exports, decision logs, and full JSON backups.'}
              </p>
            </div>
          </div>
          <div className="px-6 pb-6">
            <button
              type="button"
              onClick={() => onNavigate(isAuthenticated ? 'settings' : 'validate')}
              className="h-9 px-3.5 rounded-xl border border-[#C6CFC7] bg-white hover:bg-[#EAECE5] text-xs font-semibold text-[#172321] inline-flex items-center gap-1.5 transition-colors"
            >
              {isAuthenticated ? 'Open Settings' : 'Sign in via Validate'}
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </article>
      </section>

      {/* Free Templates & Checklists */}
      <section className="border border-[#DCE2DC] rounded-2xl bg-white p-6 space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div className="space-y-1">
            <p className="text-xs font-medium text-[#8A562B]">Free resources · No sign-in</p>
            <h2 className="text-2xl text-[#172321]">Templates, checklists &amp; research example</h2>
          </div>
          <span className="text-xs text-[#68736F]">Download Markdown (.md)</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {FREE_RESOURCES.map((res) => (
            <div
              key={res.id}
              className="rounded-xl border border-[#DCE2DC] bg-[#FAFAF7] p-4 flex flex-col justify-between gap-3"
            >
              <div className="space-y-1">
                <div className="text-[11px] font-mono text-[#8A562B]">{res.category}</div>
                <h3 className="text-base font-medium text-[#172321]">{res.title}</h3>
                <p className="text-xs text-[#43504C] leading-relaxed">{res.summary}</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  downloadFreeResource(res);
                  flash(res.id);
                }}
                className="self-start h-8 px-3 rounded-lg border border-[#C6CFC7] bg-white hover:bg-[#EAECE5] text-xs font-semibold text-[#172321] inline-flex items-center gap-1.5 transition-colors"
              >
                {downloadedId === res.id ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#24786A]" />
                    Downloaded
                  </>
                ) : (
                  <>
                    <Download className="w-3.5 h-3.5" />
                    Download (.md)
                  </>
                )}
              </button>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
