import { useState } from 'react';
import type { User } from 'firebase/auth';
import {
  Check,
  Download,
  Loader2,
  LogOut,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Trash2,
  AlertTriangle,
} from 'lucide-react';
import {
  clearLocalWorkspaceData,
  deleteAllUserDataAndAccount,
  exportAllUserCloudData,
  getAuthHeaders,
  refreshCurrentUser,
  resendVerificationEmail,
} from '../lib/firebase';
import {
  attachBackupIntegrity,
  collectWorkspaceSnapshot,
  hasPreRestoreSnapshot,
  runRecoveryDryRunTest,
  undoLastRestore,
  type RecoveryDryRunResult,
} from '../utils/workspaceBackup';

interface AccountProtectionPanelProps {
  user: User | null;
  onSignOut?: () => void;
  onDataCleared?: () => void;
  onAccountDeleted?: () => void;
}

interface VerifiedSessionInfo {
  uid: string;
  email: string | null;
  emailVerified: boolean;
  signInProvider: string | null;
  expiresAt: number;
}

export function AccountProtectionPanel({
  user,
  onSignOut,
  onDataCleared,
  onAccountDeleted,
}: AccountProtectionPanelProps) {
  const [sessionBusy, setSessionBusy] = useState(false);
  const [sessionInfo, setSessionInfo] = useState<VerifiedSessionInfo | null>(null);
  const [sessionError, setSessionError] = useState<string | null>(null);

  const [verifyBusy, setVerifyBusy] = useState(false);
  const [verifyNotice, setVerifyNotice] = useState<string | null>(null);

  const [exportBusy, setExportBusy] = useState(false);
  const [exportNotice, setExportNotice] = useState<string | null>(null);

  const [dryRunBusy, setDryRunBusy] = useState(false);
  const [dryRunResult, setDryRunResult] = useState<RecoveryDryRunResult | null>(null);

  const [rollbackAvailable, setRollbackAvailable] = useState(() => hasPreRestoreSnapshot());
  const [rollbackNotice, setRollbackNotice] = useState<string | null>(null);

  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deletePhrase, setDeletePhrase] = useState('');
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deleteDoneNotice, setDeleteDoneNotice] = useState<string | null>(null);

  const handleVerifySession = async () => {
    setSessionBusy(true);
    setSessionError(null);
    setSessionInfo(null);
    try {
      const headers = await getAuthHeaders();
      const resp = await fetch('/api/auth/session', {
        method: 'GET',
        headers,
      });
      const payload = (await resp.json().catch(() => ({}))) as {
        authenticated?: boolean;
        uid?: string;
        email?: string | null;
        emailVerified?: boolean;
        signInProvider?: string | null;
        expiresAt?: number;
        error?: string;
      };
      if (!resp.ok || !payload.authenticated || !payload.uid) {
        setSessionError(payload.error ?? 'Session could not be verified by the server.');
        return;
      }
      setSessionInfo({
        uid: payload.uid,
        email: payload.email ?? null,
        emailVerified: Boolean(payload.emailVerified),
        signInProvider: payload.signInProvider ?? null,
        expiresAt: Number(payload.expiresAt ?? 0),
      });
    } catch {
      setSessionError('Unable to reach the session verification endpoint right now.');
    } finally {
      setSessionBusy(false);
    }
  };

  const handleResendVerification = async () => {
    setVerifyBusy(true);
    setVerifyNotice(null);
    try {
      await resendVerificationEmail();
      setVerifyNotice('Verification email sent. Open the link in your inbox, then click Refresh status.');
    } catch (err) {
      setVerifyNotice(
        err instanceof Error ? err.message : 'Unable to send verification email right now.'
      );
    } finally {
      setVerifyBusy(false);
    }
  };

  const handleRefreshVerification = async () => {
    setVerifyBusy(true);
    setVerifyNotice(null);
    try {
      const refreshed = await refreshCurrentUser();
      setVerifyNotice(
        refreshed?.emailVerified
          ? 'Email verified. Private cloud sync and protected routes are now active.'
          : 'Still awaiting verification. Check your inbox and spam folder, then refresh again.'
      );
    } catch {
      setVerifyNotice('Could not refresh account status right now.');
    } finally {
      setVerifyBusy(false);
    }
  };

  const handleExportCompleteArchive = async () => {
    setExportBusy(true);
    setExportNotice(null);
    try {
      const localSigned = await attachBackupIntegrity(collectWorkspaceSnapshot());
      const cloudArchive = user ? await exportAllUserCloudData(user.uid) : null;
      const combined = {
        app: 'meridian-account-archive',
        exportedAtIso: new Date().toISOString(),
        includesCloudData: Boolean(cloudArchive),
        localIntegrity: localSigned.integrity,
        localWorkspace: localSigned,
        cloudAccount: cloudArchive,
      };
      const blob = new Blob([JSON.stringify(combined, null, 2)], {
        type: 'application/json;charset=utf-8',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `meridian-complete-archive-${combined.exportedAtIso.slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      setExportNotice(
        cloudArchive
          ? `Complete archive exported with SHA-256 digest ${localSigned.integrity?.checksum.slice(0, 12)}….`
          : `Local workspace archive exported with SHA-256 digest ${localSigned.integrity?.checksum.slice(0, 12)}….`
      );
    } catch (err) {
      setExportNotice(
        err instanceof Error ? err.message : 'Unable to export archive right now.'
      );
    } finally {
      setExportBusy(false);
    }
  };

  const handleRunDryRun = async () => {
    setDryRunBusy(true);
    setRollbackNotice(null);
    try {
      const report = await runRecoveryDryRunTest();
      setDryRunResult(report);
      setRollbackAvailable(hasPreRestoreSnapshot());
    } finally {
      setDryRunBusy(false);
    }
  };

  const handleUndoRestore = () => {
    const res = undoLastRestore();
    if (!res.ok) {
      setRollbackNotice(res.error ?? 'Rollback could not complete.');
      return;
    }
    setRollbackAvailable(false);
    setRollbackNotice('Workspace reverted to the automatic pre-restore snapshot.');
    onDataCleared?.();
  };

  const handleDeleteConfirmed = async () => {
    if (deletePhrase.trim().toUpperCase() !== 'DELETE') {
      setDeleteError('Type DELETE in uppercase to confirm permanent removal.');
      return;
    }
    setDeleteBusy(true);
    setDeleteError(null);
    setDeleteDoneNotice(null);

    try {
      if (user) {
        const res = await deleteAllUserDataAndAccount(user.uid);
        if (!res.ok) {
          setDeleteError(res.error ?? 'Account deletion did not complete.');
          if (res.deletedLocalKeys > 0) onDataCleared?.();
          return;
        }
        setShowDeleteConfirm(false);
        setDeletePhrase('');
        setDeleteDoneNotice(
          `Deleted ${res.deletedCloudDocs} cloud record${res.deletedCloudDocs === 1 ? '' : 's'}, ${res.deletedLocalKeys} local entries, and your sign-in account.`
        );
        onDataCleared?.();
        onAccountDeleted?.();
      } else {
        const removed = clearLocalWorkspaceData();
        setShowDeleteConfirm(false);
        setDeletePhrase('');
        setDeleteDoneNotice(
          `Removed ${removed} local workspace record${removed === 1 ? '' : 's'} from this browser.`
        );
        onDataCleared?.();
      }
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : 'Deletion failed unexpectedly.');
    } finally {
      setDeleteBusy(false);
    }
  };

  const providerLabel = user?.providerData?.[0]?.providerId === 'google.com'
    ? 'Google Sign-In'
    : user?.providerData?.[0]?.providerId === 'password'
      ? 'Email & password'
      : 'Authenticated session';

  return (
    <section className="rounded-2xl border border-[#DCE2DC] bg-white p-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-medium text-[#24786A]">
            <ShieldCheck className="w-4 h-4" />
            <span>Account &amp; data protection</span>
          </div>
          <h3 className="text-lg font-semibold text-[#172321]">
            Sessions, verified exports, recovery checks &amp; deletion
          </h3>
          <p className="text-xs text-[#68736F] leading-relaxed max-w-2xl">
            Private records are isolated per verified account with server-checked session tokens and owner-only database rules. Export a signed backup or remove your data anytime.
          </p>
        </div>
        {user && onSignOut && (
          <button
            type="button"
            onClick={onSignOut}
            className="h-9 px-3.5 rounded-lg border border-[#C6CFC7] bg-white hover:bg-[#F2F3ED] text-xs font-semibold text-[#172321] inline-flex items-center gap-1.5 shrink-0"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign out
          </button>
        )}
      </div>

      {/* Session Verification */}
      <div className="rounded-xl border border-[#DCE2DC] bg-[#F7F6F1] p-4 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-0.5 text-xs">
            <div className="font-semibold text-[#172321]">
              {user ? `Active session: ${user.email ?? 'Signed-in user'}` : 'Guest preview session (local browser only)'}
            </div>
            <div className="text-[#68736F]">
              {user
                ? `${providerLabel} · ${user.emailVerified ? 'Email verified' : 'Email verification pending'}`
                : 'Sign in above to enable server-verified sessions and private cloud isolation.'}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {user && !user.emailVerified && (
              <>
                <button
                  type="button"
                  disabled={verifyBusy}
                  onClick={() => void handleResendVerification()}
                  className="h-8 px-3 rounded-lg bg-[#B97945] hover:bg-[#9E6435] disabled:opacity-50 text-white text-xs font-semibold"
                >
                  Resend verification
                </button>
                <button
                  type="button"
                  disabled={verifyBusy}
                  onClick={() => void handleRefreshVerification()}
                  className="h-8 px-3 rounded-lg border border-[#C6CFC7] bg-white hover:bg-[#F2F3ED] text-xs font-semibold text-[#172321] inline-flex items-center gap-1.5"
                >
                  <RefreshCw className="w-3 h-3" />
                  Refresh status
                </button>
              </>
            )}
            {user && (
              <button
                type="button"
                disabled={sessionBusy}
                onClick={() => void handleVerifySession()}
                className="h-8 px-3 rounded-lg border border-[#C6CFC7] bg-white hover:bg-[#F2F3ED] disabled:opacity-50 text-xs font-semibold text-[#172321] inline-flex items-center gap-1.5"
              >
                {sessionBusy ? <Loader2 className="w-3 h-3 animate-spin" /> : <ShieldCheck className="w-3 h-3 text-[#24786A]" />}
                Verify session with server
              </button>
            )}
          </div>
        </div>

        {verifyNotice && (
          <div className="rounded-lg border border-[#DCE2DC] bg-white px-3 py-2 text-xs text-[#364440]">
            {verifyNotice}
          </div>
        )}
        {sessionError && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
            {sessionError}
          </div>
        )}
        {sessionInfo && (
          <div className="rounded-lg border border-[#B8D7CE] bg-[#EDF5F3] px-3 py-2.5 text-xs text-[#1D6257] flex flex-wrap items-center gap-x-4 gap-y-1">
            <span className="inline-flex items-center gap-1 font-semibold">
              <Check className="w-3.5 h-3.5" /> Server accepted token
            </span>
            <span className="font-mono text-[11px]">UID: {sessionInfo.uid.slice(0, 14)}…</span>
            <span>Verified email: {sessionInfo.emailVerified ? 'Yes' : 'No'}</span>
            {sessionInfo.expiresAt > 0 && (
              <span>
                Expires: {new Date(sessionInfo.expiresAt * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Export + Recovery Dry Run Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-xl border border-[#DCE2DC] bg-white p-4 space-y-3">
          <div className="space-y-1">
            <h4 className="text-sm font-semibold text-[#172321]">Complete data export</h4>
            <p className="text-xs text-[#68736F] leading-relaxed">
              Downloads your local research workspace{user ? ' and private cloud collections' : ''} in one portable JSON file with a SHA-256 integrity checksum.
            </p>
          </div>
          <button
            type="button"
            disabled={exportBusy}
            onClick={() => void handleExportCompleteArchive()}
            className="h-9 px-3.5 rounded-lg bg-[#24786A] hover:bg-[#1C6055] disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center gap-1.5"
          >
            {exportBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
            Export account archive (.json)
          </button>
          {exportNotice && (
            <p className="text-[11px] text-[#1D6257] leading-relaxed">{exportNotice}</p>
          )}
        </div>

        <div className="rounded-xl border border-[#DCE2DC] bg-white p-4 space-y-3">
          <div className="space-y-1">
            <h4 className="text-sm font-semibold text-[#172321]">Tested backup recovery</h4>
            <p className="text-xs text-[#68736F] leading-relaxed">
              Runs a non-destructive snapshot, SHA-256 verification, and round-trip parse check without overwriting your live records.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={dryRunBusy}
              onClick={() => void handleRunDryRun()}
              className="h-9 px-3.5 rounded-lg border border-[#C6CFC7] bg-white hover:bg-[#F2F3ED] disabled:opacity-50 text-xs font-semibold text-[#172321] inline-flex items-center gap-1.5"
            >
              {dryRunBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
              Run recovery dry-run test
            </button>
            {rollbackAvailable && (
              <button
                type="button"
                onClick={handleUndoRestore}
                className="h-9 px-3 rounded-lg border border-[#D8B491] bg-[#FDF6EF] hover:bg-[#F9EBDC] text-xs font-semibold text-[#8A562B] inline-flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Undo last restore
              </button>
            )}
          </div>
          {rollbackNotice && (
            <p className="text-[11px] text-[#8A562B]">{rollbackNotice}</p>
          )}
          {dryRunResult && (
            <div className="rounded-lg border border-[#DCE2DC] bg-[#F7F6F1] p-3 space-y-1.5">
              <div className={`text-xs font-semibold ${dryRunResult.ok ? 'text-[#1D6257]' : 'text-red-700'}`}>
                {dryRunResult.ok ? 'Recovery test passed' : 'Recovery test found an issue'}
              </div>
              {dryRunResult.checks.map((c) => (
                <div key={c.label} className="flex items-start justify-between gap-2 text-[11px]">
                  <span className="text-[#364440]">{c.label}</span>
                  <span className={c.passed ? 'text-[#1D6257] font-medium shrink-0' : 'text-red-700 font-medium shrink-0'}>
                    {c.passed ? 'Pass' : 'Fail'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Permanent Deletion */}
      <div className="rounded-xl border border-red-200 bg-red-50/40 p-4 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-0.5">
            <h4 className="text-sm font-semibold text-red-900 flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 text-red-700" />
              {user ? 'Delete account & all saved data' : 'Delete local workspace data'}
            </h4>
            <p className="text-xs text-red-800/80 leading-relaxed max-w-xl">
              {user
                ? 'Permanently removes your profile, ventures, decisions, deals, automations, local browser records, and authentication account.'
                : 'Clears all Meridian research notes, experiments, decisions, and Founder Fit preferences saved in this browser.'}
            </p>
          </div>
          {!showDeleteConfirm && (
            <button
              type="button"
              onClick={() => {
                setShowDeleteConfirm(true);
                setDeleteError(null);
                setDeleteDoneNotice(null);
              }}
              className="h-9 px-3.5 rounded-lg border border-red-300 bg-white hover:bg-red-50 text-xs font-semibold text-red-800 inline-flex items-center gap-1.5 shrink-0"
            >
              <Trash2 className="w-3.5 h-3.5" />
              {user ? 'Delete account' : 'Delete local data'}
            </button>
          )}
        </div>

        {showDeleteConfirm && (
          <div className="rounded-lg border border-red-200 bg-white p-3.5 space-y-3">
            <p className="text-xs text-[#364440]">
              Export a backup first if you may want a copy later. Type <strong className="font-mono">DELETE</strong> below to confirm permanent removal.
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                value={deletePhrase}
                onChange={(e) => setDeletePhrase(e.target.value)}
                placeholder="Type DELETE"
                aria-label="Type DELETE to confirm permanent removal"
                className="h-9 w-40 rounded-lg border border-red-300 px-3 text-xs font-mono text-[#172321] focus:border-red-600 focus:outline-none"
              />
              <button
                type="button"
                disabled={deleteBusy}
                onClick={() => void handleDeleteConfirmed()}
                className="h-9 px-4 rounded-lg bg-red-700 hover:bg-red-800 disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center gap-1.5"
              >
                {deleteBusy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Confirm permanent delete
              </button>
              <button
                type="button"
                disabled={deleteBusy}
                onClick={() => {
                  setShowDeleteConfirm(false);
                  setDeletePhrase('');
                  setDeleteError(null);
                }}
                className="h-9 px-3 rounded-lg border border-[#C6CFC7] bg-white text-xs font-semibold text-[#43504C]"
              >
                Cancel
              </button>
            </div>
            {deleteError && <p className="text-xs text-red-700">{deleteError}</p>}
          </div>
        )}

        {deleteDoneNotice && (
          <div className="rounded-lg border border-[#B8D7CE] bg-[#EDF5F3] px-3 py-2 text-xs text-[#1D6257]">
            {deleteDoneNotice}
          </div>
        )}
      </div>
    </section>
  );
}
