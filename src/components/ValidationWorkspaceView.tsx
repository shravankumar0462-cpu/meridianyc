import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  Download,
  ExternalLink,
  FlaskConical,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { ALL_VENTURES } from '../data/ventures';
import { safeExternalUrl } from '../utils/saas';
import {
  INDUSTRY_OPTIONS,
  buildResearchOpportunityRecords,
  loadReviewedDateOverrides,
} from '../utils/researchLibrary';
import {
  EPISTEMIC_KIND_META,
  EPISTEMIC_KIND_OPTIONS,
  EVIDENCE_STRENGTH_RUBRIC,
  IDEA_SCORE_RUBRIC,
  SCORING_METHOD_LIMITATIONS,
  evaluateSourceFreshness,
  sanitizeExternalSourceUrl,
  type EpistemicKind,
} from '../utils/researchQuality';
import {
  CLAIM_STATUS_META,
  CLAIM_STATUS_OPTIONS,
  DECISION_VERDICT_OPTIONS,
  EXPERIMENT_STATUS_OPTIONS,
  RISK_CATEGORIES,
  VALIDATION_SECTIONS,
  computeWorkspaceAudit,
  createCustomWorkspace,
  exportValidationWorkspaceMarkdown,
  extractAssumptionLedger,
  loadValidationWorkspaces,
  makeId,
  removeAssumptionLedgerItem,
  saveValidationWorkspacesSafe,
  seedWorkspaceFromRecord,
  todayIsoDate,
  updateAssumptionLedgerItem,
  type AssumptionBucket,
  type ClaimEvidenceStatus,
  type CompetitorEntry,
  type DecisionVerdict,
  type DiscoveryQuestion,
  type ExperimentItem,
  type ExperimentStatus,
  type IdeaValidationWorkspace,
  type ResearchClaim,
  type RiskCategory,
  type RiskItem,
  type RiskResolutionStatus,
  type RiskSeverity,
  type ValidationSectionId,
  type WtpAssumption,
} from '../utils/validationWorkspace';
import {
  addDaysIso,
  createExperiment,
  loadTrackedExperiments,
  saveTrackedExperimentsSafe,
} from '../utils/experimentTracker';
import { formatSaveClock } from '../utils/workspaceBackup';

interface Props {
  initialVentureNumber?: number | null;
  savedIds?: readonly number[];
  onOpenVentureBrief?: (ventureNumber: number) => void;
}

function StatusSelect({
  value,
  onChange,
  ariaLabel,
}: {
  value: ClaimEvidenceStatus;
  onChange: (next: ClaimEvidenceStatus) => void;
  ariaLabel: string;
}) {
  return (
    <select
      aria-label={ariaLabel}
      value={value}
      onChange={(e) => onChange(e.target.value as ClaimEvidenceStatus)}
      className={`h-8 px-2 rounded-md border text-[11px] font-medium focus:outline-none focus:ring-2 focus:ring-[#24786A]/30 ${CLAIM_STATUS_META[value].badgeClass}`}
    >
      {CLAIM_STATUS_OPTIONS.map((status) => (
        <option key={status} value={status}>
          {CLAIM_STATUS_META[status].label}
        </option>
      ))}
    </select>
  );
}

function KindSelect({
  value,
  onChange,
  ariaLabel,
}: {
  value: EpistemicKind;
  onChange: (next: EpistemicKind) => void;
  ariaLabel: string;
}) {
  return (
    <select
      aria-label={ariaLabel}
      value={value}
      onChange={(e) => onChange(e.target.value as EpistemicKind)}
      className={`h-8 px-2 rounded-md border text-[11px] font-medium focus:outline-none focus:ring-2 focus:ring-[#24786A]/30 ${EPISTEMIC_KIND_META[value].badgeClass}`}
    >
      {EPISTEMIC_KIND_OPTIONS.map((k) => (
        <option key={k} value={k}>
          {EPISTEMIC_KIND_META[k].label}
        </option>
      ))}
    </select>
  );
}

function SourceMetaBar({
  source,
  date,
  status,
  kind,
  onChangeSource,
  onChangeDate,
  onChangeStatus,
  onChangeKind,
}: {
  source: string;
  date: string;
  status: ClaimEvidenceStatus;
  kind?: EpistemicKind;
  onChangeSource: (v: string) => void;
  onChangeDate: (v: string) => void;
  onChangeStatus: (v: ClaimEvidenceStatus) => void;
  onChangeKind?: (v: EpistemicKind) => void;
}) {
  const urlCheck = sanitizeExternalSourceUrl(source.trim());
  const safeHref = urlCheck.ok ? urlCheck.safeUrl : null;
  const legacySafe = safeHref ?? safeExternalUrl(source.trim());
  const missingSource = !source.trim();
  const freshness = evaluateSourceFreshness(date);
  const freshnessTone =
    freshness.state === 'stale'
      ? 'text-red-700 font-semibold'
      : freshness.state === 'aging'
        ? 'text-[#8A562B] font-medium'
        : freshness.state === 'missing-date'
          ? 'text-[#8A562B]'
          : 'text-emerald-700';

  return (
    <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 pt-2 border-t border-[#EAECE5]">
      <div className={`${onChangeKind ? 'sm:col-span-4' : 'sm:col-span-6'} space-y-1`}>
        <div className="flex items-center justify-between gap-2 text-[10px] font-medium text-[#68736F]">
          <span>Source / URL / interview ref</span>
          {missingSource && <span className="text-[#8A562B]">Missing source</span>}
          {urlCheck.warning && <span className="text-red-700">Unsafe URL blocked</span>}
          {legacySafe && !urlCheck.warning && (
            <a
              href={legacySafe}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-0.5 text-[#24786A] hover:underline"
            >
              Open
              <ExternalLink className="w-2.5 h-2.5" />
            </a>
          )}
        </div>
        <input
          type="text"
          value={source}
          onChange={(e) => onChangeSource(e.target.value)}
          placeholder="e.g. GAO-24-123, https://..., or Call #4 notes"
          className={`w-full h-8 px-2.5 rounded-md border text-xs bg-white text-[#172321] placeholder:text-[#9CA3AF] focus:outline-none focus:ring-2 focus:ring-[#24786A]/30 ${
            missingSource ? 'border-[#F5D0A9]' : 'border-[#C6CFC7]'
          }`}
        />
      </div>

      <div className="sm:col-span-3 space-y-1">
        <div className="flex items-center justify-between gap-1 text-[10px] font-medium text-[#68736F]">
          <span>Published / checked</span>
          <span className={freshnessTone}>
            {freshness.state === 'stale'
              ? 'Stale'
              : freshness.state === 'aging'
                ? 'Aging'
                : freshness.state === 'missing-date'
                  ? 'Undated'
                  : 'Fresh'}
          </span>
        </div>
        <input
          type="date"
          value={date}
          onChange={(e) => onChangeDate(e.target.value)}
          className={`w-full h-8 px-2 rounded-md border text-xs font-mono bg-white text-[#172321] focus:outline-none focus:ring-2 focus:ring-[#24786A]/30 ${
            freshness.state === 'stale' ? 'border-red-300' : 'border-[#C6CFC7]'
          }`}
        />
      </div>

      {onChangeKind && (
        <div className="sm:col-span-2 space-y-1">
          <label className="block text-[10px] font-medium text-[#68736F]">Type</label>
          <div className="flex [&>select]:w-full">
            <KindSelect
              value={kind ?? 'assumption'}
              onChange={onChangeKind}
              ariaLabel="Claim classification"
            />
          </div>
        </div>
      )}

      <div className="sm:col-span-3 space-y-1">
        <label className="block text-[10px] font-medium text-[#68736F]">Evidence status</label>
        <div className="flex [&>select]:w-full">
          <StatusSelect
            value={status}
            onChange={onChangeStatus}
            ariaLabel="Evidence status"
          />
        </div>
      </div>
    </div>
  );
}

export function ValidationWorkspaceView({
  initialVentureNumber,
  savedIds = [],
  onOpenVentureBrief,
}: Props) {
  const records = useMemo(
    () => buildResearchOpportunityRecords(ALL_VENTURES, loadReviewedDateOverrides()),
    []
  );

  const [workspaces, setWorkspaces] = useState<Record<string, IdeaValidationWorkspace>>(() =>
    loadValidationWorkspaces()
  );

  const defaultKey = useMemo(() => {
    if (initialVentureNumber && records.some((r) => r.id === initialVentureNumber)) {
      return `venture-${initialVentureNumber}`;
    }
    const existingKeys = Object.keys(workspaces);
    if (existingKeys.length > 0) return existingKeys[0];
    if (savedIds.length > 0 && records.some((r) => r.id === savedIds[0])) {
      return `venture-${savedIds[0]}`;
    }
    return 'venture-23';
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialVentureNumber]);

  const [activeKey, setActiveKey] = useState<string>(defaultKey);
  const [activeSection, setActiveSection] = useState<ValidationSectionId>('problem');
  const [showNewModal, setShowNewModal] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newIndustry, setNewIndustry] = useState<string>(INDUSTRY_OPTIONS[0].label);
  const [confirmReset, setConfirmReset] = useState(false);
  const [exported, setExported] = useState(false);
  const [viewMode, setViewMode] = useState<'brief' | 'assumptions'>('brief');
  const [ledgerFilter, setLedgerFilter] = useState<
    'all' | AssumptionBucket | 'missing' | 'stale' | 'ai-suggestion'
  >('all');
  const [editingEntryKey, setEditingEntryKey] = useState<string | null>(null);
  const [editDraftText, setEditDraftText] = useState('');
  const [editDraftNote, setEditDraftNote] = useState('');
  const [confirmRemoveKey, setConfirmRemoveKey] = useState<string | null>(null);
  const [showScoringHelp, setShowScoringHelp] = useState(false);
  const [promotedIds, setPromotedIds] = useState<Record<string, boolean>>({});
  const [saveState, setSaveState] = useState<{ ok: boolean; savedAtIso: string; error?: string }>({
    ok: true,
    savedAtIso: new Date().toISOString(),
  });

  // Sync activeKey if user jumps straight from another view (e.g. Founder Fit / Research Library)
  useEffect(() => {
    if (!initialVentureNumber) return;
    const key = `venture-${initialVentureNumber}`;
    setActiveKey(key);
    setActiveSection('problem');
    setViewMode('brief');
  }, [initialVentureNumber]);

  // Persist workspace map whenever it changes and surface any storage error honestly
  useEffect(() => {
    setSaveState(saveValidationWorkspacesSafe(workspaces));
  }, [workspaces]);

  // Resolve current workspace (auto-seeding catalog record on demand without overwriting edits)
  const currentWorkspace: IdeaValidationWorkspace = useMemo(() => {
    const found = workspaces[activeKey];
    if (found) return found;
    if (activeKey.startsWith('venture-')) {
      const num = Number(activeKey.replace('venture-', ''));
      const rec = records.find((r) => r.id === num) ?? records[0];
      return seedWorkspaceFromRecord(rec);
    }
    return seedWorkspaceFromRecord(records[0]);
  }, [workspaces, activeKey, records]);

  const audit = useMemo(() => computeWorkspaceAudit(currentWorkspace), [currentWorkspace]);
  const ledger = useMemo(() => extractAssumptionLedger(currentWorkspace), [currentWorkspace]);
  const ledgerCounts = useMemo(() => {
    let known = 0;
    let guessed = 0;
    let disputed = 0;
    let missing = 0;
    let stale = 0;
    let aiSuggestions = 0;
    for (const item of ledger) {
      if (item.bucket === 'known') known += 1;
      else if (item.bucket === 'disputed') disputed += 1;
      else guessed += 1;
      if (item.missingSource) missing += 1;
      if (item.freshness.state === 'stale') stale += 1;
      if (item.kind === 'ai-suggestion') aiSuggestions += 1;
    }
    return { all: ledger.length, known, guessed, disputed, missing, stale, aiSuggestions };
  }, [ledger]);

  const filteredLedger = useMemo(() => {
    if (ledgerFilter === 'all') return ledger;
    if (ledgerFilter === 'missing') return ledger.filter((e) => e.missingSource);
    if (ledgerFilter === 'stale') return ledger.filter((e) => e.freshness.state === 'stale');
    if (ledgerFilter === 'ai-suggestion') return ledger.filter((e) => e.kind === 'ai-suggestion');
    return ledger.filter((e) => e.bucket === ledgerFilter);
  }, [ledger, ledgerFilter]);

  const handlePromoteToExperiment = (entry: (typeof ledger)[number]) => {
    const existing = loadTrackedExperiments();
    const exp = createExperiment({
      title: `Test: ${entry.text.slice(0, 72)}${entry.text.length > 72 ? '…' : ''}`,
      ideaLabel: currentWorkspace.title,
      hypothesis: entry.text,
      dueDate: addDaysIso(new Date().toISOString(), 7),
      status: 'planned',
    });
    const res = saveTrackedExperimentsSafe([exp, ...existing]);
    if (res.ok) {
      setPromotedIds((prev) => ({ ...prev, [entry.id]: true }));
      setSaveState(res);
    } else {
      setSaveState(res);
    }
  };

  const updateWorkspace = (updater: (ws: IdeaValidationWorkspace) => IdeaValidationWorkspace) => {
    setWorkspaces((prev) => {
      const base = prev[activeKey] ?? currentWorkspace;
      const next = updater(base);
      return {
        ...prev,
        [next.key]: {
          ...next,
          updatedAtIso: new Date().toISOString(),
        },
      };
    });
  };

  const handleCreateCustom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const ws = createCustomWorkspace(newTitle, newIndustry);
    setWorkspaces((prev) => ({ ...prev, [ws.key]: ws }));
    setActiveKey(ws.key);
    setActiveSection('problem');
    setNewTitle('');
    setShowNewModal(false);
  };

  const handleResetStarter = () => {
    if (!currentWorkspace.ventureNumber) return;
    const rec = records.find((r) => r.id === currentWorkspace.ventureNumber);
    if (!rec) return;
    const fresh = seedWorkspaceFromRecord(rec);
    setWorkspaces((prev) => ({ ...prev, [fresh.key]: fresh }));
    setConfirmReset(false);
  };

  const handleExportMarkdown = () => {
    const md = exportValidationWorkspaceMarkdown(currentWorkspace);
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const slug = currentWorkspace.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '')
      .slice(0, 48);
    a.href = url;
    a.download = `meridian-validation-${slug || 'idea'}.md`;
    a.click();
    URL.revokeObjectURL(url);
    setExported(true);
    window.setTimeout(() => setExported(false), 2200);
  };

  const sectionIndex = VALIDATION_SECTIONS.findIndex((s) => s.id === activeSection);
  const prevSection = sectionIndex > 0 ? VALIDATION_SECTIONS[sectionIndex - 1] : null;
  const nextSection =
    sectionIndex >= 0 && sectionIndex < VALIDATION_SECTIONS.length - 1
      ? VALIDATION_SECTIONS[sectionIndex + 1]
      : null;

  const customList = Object.values(workspaces).filter((w) => !w.ventureNumber);
  const startedCatalogList = Object.values(workspaces).filter((w) => Boolean(w.ventureNumber));

  const sectionCount = (id: ValidationSectionId): string => {
    switch (id) {
      case 'problem':
        return `${currentWorkspace.problemCustomer.claims.length}`;
      case 'market':
        return `${currentWorkspace.marketClaims.length}`;
      case 'competitors':
        return `${currentWorkspace.competitors.length}`;
      case 'discovery':
        return `${currentWorkspace.discoveryQuestions.length}`;
      case 'wtp':
        return `${currentWorkspace.wtpAssumptions.length}`;
      case 'risks':
        return `${currentWorkspace.risks.length}`;
      case 'experiments':
        return `${currentWorkspace.experiments.length}`;
      case 'decision':
        return currentWorkspace.decision.verdict === 'undecided' ? '—' : 'Set';
    }
  };

  return (
    <div className="space-y-5">
      {/* Idea switcher + actions toolbar */}
      <div className="rounded-xl border border-[#DCE2DC] bg-white p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 flex-1 min-w-0">
            <label htmlFor="ws-idea-select" className="text-xs font-medium text-[#68736F] shrink-0">
              Active idea
            </label>
            <select
              id="ws-idea-select"
              value={activeKey}
              onChange={(e) => {
                setActiveKey(e.target.value);
                setConfirmReset(false);
              }}
              className="h-9 px-3 rounded-lg border border-[#C6CFC7] bg-[#F2F3ED] text-xs font-medium text-[#172321] w-full sm:max-w-md focus:outline-none focus:ring-2 focus:ring-[#24786A]/30"
            >
              {customList.length > 0 && (
                <optgroup label="Custom ideas">
                  {customList.map((ws) => (
                    <option key={ws.key} value={ws.key}>
                      {ws.title} ({ws.industry})
                    </option>
                  ))}
                </optgroup>
              )}
              {startedCatalogList.length > 0 && (
                <optgroup label="In progress">
                  {startedCatalogList.map((ws) => (
                    <option key={ws.key} value={ws.key}>
                      #{String(ws.ventureNumber).padStart(2, '0')} {ws.title}
                    </option>
                  ))}
                </optgroup>
              )}
              <optgroup label="Research library (67 opportunities)">
                {records.map((rec) => (
                  <option key={rec.id} value={`venture-${rec.id}`}>
                    #{String(rec.id).padStart(2, '0')} {rec.title} — {rec.industry}
                  </option>
                ))}
              </optgroup>
            </select>
            <button
              type="button"
              onClick={() => setShowNewModal((v) => !v)}
              className="h-9 px-3 rounded-lg border border-[#172321] bg-[#172321] hover:bg-[#172321] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              New idea
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {currentWorkspace.ventureNumber && onOpenVentureBrief && (
              <button
                type="button"
                onClick={() => onOpenVentureBrief(currentWorkspace.ventureNumber!)}
                className="h-9 px-3 rounded-lg border border-[#C6CFC7] bg-white hover:bg-[#EAECE5] text-xs font-medium text-[#172321] whitespace-nowrap transition-colors"
              >
                Catalog brief
              </button>
            )}
            <button
              type="button"
              onClick={handleExportMarkdown}
              className="h-9 px-3 rounded-lg border border-[#C6CFC7] bg-white hover:bg-[#EAECE5] text-xs font-medium text-[#172321] inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
            >
              {exported ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-700" />
                  Exported .md
                </>
              ) : (
                <>
                  <Download className="w-3.5 h-3.5" />
                  Export .md
                </>
              )}
            </button>
            {currentWorkspace.ventureNumber && !confirmReset && (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="h-9 px-2.5 rounded-lg border border-[#DCE2DC] bg-white hover:bg-[#F2F3ED] text-xs font-medium text-[#68736F] inline-flex items-center gap-1 whitespace-nowrap transition-colors"
                title="Reset starter template"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset
              </button>
            )}
            {confirmReset && (
              <div className="inline-flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleResetStarter}
                  className="h-9 px-2.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold whitespace-nowrap"
                >
                  Confirm reset
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="h-9 px-2.5 rounded-lg border border-[#C6CFC7] bg-white text-xs font-medium text-[#364440] whitespace-nowrap"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Inline New Custom Idea form */}
        {showNewModal && (
          <form
            onSubmit={handleCreateCustom}
            className="rounded-lg border border-[#DCE2DC] bg-[#F2F3ED] p-4 flex flex-col sm:flex-row sm:items-end gap-3"
          >
            <div className="flex-1 space-y-1">
              <label htmlFor="new-idea-title" className="block text-[11px] font-medium text-[#364440]">
                Idea title
              </label>
              <input
                id="new-idea-title"
                type="text"
                required
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="e.g. Automated freight-invoice reconciliation"
                className="w-full h-9 px-3 rounded-lg border border-[#C6CFC7] bg-white text-xs text-[#172321] focus:outline-none focus:ring-2 focus:ring-[#24786A]/30"
              />
            </div>
            <div className="sm:w-52 space-y-1">
              <label htmlFor="new-idea-industry" className="block text-[11px] font-medium text-[#364440]">
                Industry
              </label>
              <select
                id="new-idea-industry"
                value={newIndustry}
                onChange={(e) => setNewIndustry(e.target.value)}
                className="w-full h-9 px-2.5 rounded-lg border border-[#C6CFC7] bg-white text-xs text-[#172321]"
              >
                {INDUSTRY_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.label}>
                    {opt.label}
                  </option>
                ))}
                <option value="Other">Other</option>
              </select>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="submit"
                className="h-9 px-4 rounded-lg bg-[#24786A] hover:bg-[#1C6055] text-white text-xs font-semibold whitespace-nowrap"
              >
                Create workspace
              </button>
              <button
                type="button"
                onClick={() => setShowNewModal(false)}
                className="h-9 px-3 rounded-lg border border-[#C6CFC7] bg-white text-xs font-medium text-[#43504C]"
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        {/* Evidence citation audit bar */}
        <div className="pt-3 border-t border-[#EAECE5] flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <div className="text-sm font-semibold text-[#172321] truncate">
              {currentWorkspace.title}
            </div>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-mono text-[#43504C]">
              <span>
                <strong className="text-[#172321]">{audit.sectionsComplete}/{audit.totalSections}</strong> sections
              </span>
              <span className="text-[#1C6055]">{audit.byKind['sourced-fact']} facts</span>
              <span className="text-[#28546C]">{audit.byKind.estimate} estimates</span>
              <span className="text-[#8A562B]">{audit.byKind.assumption} assumptions</span>
              {audit.byKind['ai-suggestion'] > 0 && (
                <span className="text-[#5B4B6B]">{audit.byKind['ai-suggestion']} AI suggestions</span>
              )}
              {audit.disputed > 0 && <span className="text-red-700">{audit.disputed} disputed</span>}
              {audit.staleSources > 0 && (
                <span className="text-red-700 font-semibold">{audit.staleSources} stale (&gt;180d)</span>
              )}
              {audit.missingSource > 0 && (
                <span className="inline-flex items-center gap-1 text-[#92400E] font-semibold">
                  <AlertTriangle className="w-3 h-3" />
                  {audit.missingSource} missing source
                </span>
              )}
              <button
                type="button"
                onClick={() => setShowScoringHelp((v) => !v)}
                className="font-sans text-[11px] font-medium text-[#24786A] hover:underline"
              >
                {showScoringHelp ? 'Hide scoring method' : 'How scoring works'}
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <div className="inline-flex items-center p-0.5 rounded-lg border border-[#DCE2DC] bg-[#F2F3ED]">
              <button
                type="button"
                onClick={() => setViewMode('brief')}
                className={`h-7 px-2.5 rounded-md text-[11px] font-medium transition-colors whitespace-nowrap ${
                  viewMode === 'brief'
                    ? 'bg-white text-[#172321] border border-[#DCE2DC]'
                    : 'text-[#68736F] hover:text-[#172321]'
                }`}
              >
                8-section brief
              </button>
              <button
                type="button"
                onClick={() => setViewMode('assumptions')}
                className={`h-7 px-2.5 rounded-md text-[11px] font-medium transition-colors whitespace-nowrap ${
                  viewMode === 'assumptions'
                    ? 'bg-white text-[#172321] border border-[#DCE2DC]'
                    : 'text-[#68736F] hover:text-[#172321]'
                }`}
              >
                Assumption tracker ({ledgerCounts.guessed + ledgerCounts.disputed})
              </button>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-20 h-1.5 rounded-full bg-[#EAECE5] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#24786A] transition-all duration-200"
                  style={{ width: `${audit.completionPercent}%` }}
                />
              </div>
              <span
                className={`text-[11px] font-mono whitespace-nowrap ${
                  saveState.ok ? 'text-[#68736F]' : 'text-red-700 font-semibold'
                }`}
              >
                {saveState.ok
                  ? `${audit.completionPercent}% · saved ${formatSaveClock(saveState.savedAtIso)}`
                  : 'Save failed'}
              </span>
            </div>
          </div>
        </div>
        {!saveState.ok && saveState.error && (
          <div
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800 flex items-center gap-2"
          >
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
            <span>{saveState.error}</span>
          </div>
        )}
        {showScoringHelp && (
          <div className="rounded-xl border border-[#DCE2DC] bg-[#F7F6F1] p-4 space-y-3 text-xs text-[#364440]">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <div className="font-semibold text-[#172321]">Evidence strength rules</div>
                <ul className="space-y-1 leading-relaxed">
                  {EVIDENCE_STRENGTH_RUBRIC.map((row) => (
                    <li key={row.level}>
                      <span className="font-semibold text-[#172321]">{row.level}:</span> {row.criteria}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="space-y-1.5">
                <div className="font-semibold text-[#172321]">AI thesis score weights</div>
                <ul className="space-y-1 leading-relaxed">
                  {IDEA_SCORE_RUBRIC.map((row) => (
                    <li key={row.criterion}>
                      <span className="font-semibold text-[#172321]">
                        {row.criterion} ({row.weightPercent}%):
                      </span>{' '}
                      {row.detail}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
            <p className="text-[11px] text-[#68736F] border-t border-[#DCE2DC] pt-2">
              {SCORING_METHOD_LIMITATIONS}
            </p>
          </div>
        )}
      </div>

      {viewMode === 'assumptions' && (
        <section
          aria-label="Assumption tracker"
          className="rounded-xl border border-[#DCE2DC] bg-white p-5 sm:p-6 space-y-5"
        >
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#EAECE5] pb-4">
            <div className="space-y-1 max-w-2xl">
              <p className="text-[11px] font-mono text-[#8A562B]">Assumption tracker</p>
              <h2 className="text-xl text-[#172321]">
                What is known vs. what is guessed
              </h2>
              <p className="text-xs text-[#68736F] leading-relaxed">
                Inspect every research claim across all sections of this idea, link real sources inline, or send an unverified guess straight to your Experiment tracker.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 shrink-0">
              {(
                [
                  { id: 'all', label: `All (${ledgerCounts.all})` },
                  { id: 'known', label: `Known (${ledgerCounts.known})` },
                  { id: 'guessed', label: `Guessed (${ledgerCounts.guessed})` },
                  { id: 'disputed', label: `Disputed (${ledgerCounts.disputed})` },
                  { id: 'stale', label: `Stale (${ledgerCounts.stale})` },
                  { id: 'ai-suggestion', label: `AI (${ledgerCounts.aiSuggestions})` },
                  { id: 'missing', label: `Missing source (${ledgerCounts.missing})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setLedgerFilter(tab.id)}
                  className={`h-8 px-2.5 rounded-lg border text-[11px] font-medium transition-colors whitespace-nowrap ${
                    ledgerFilter === tab.id
                      ? 'border-[#24786A] bg-[#EAF3F0] text-[#172321]'
                      : 'border-[#DCE2DC] bg-white text-[#43504C] hover:bg-[#F2F3ED]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {filteredLedger.length === 0 ? (
            <div className="rounded-lg border border-dashed border-[#C6CFC7] p-8 text-center text-xs text-[#68736F]">
              No items match this filter. Switch to another bucket or add claims in the 8-section brief.
            </div>
          ) : (
            <div className="divide-y divide-[#EAECE5] border border-[#DCE2DC] rounded-xl overflow-hidden">
              {filteredLedger.map((entry) => {
                const entryKey = `${entry.section}-${entry.id}`;
                const isEditing = editingEntryKey === entryKey;
                const isConfirmingRemove = confirmRemoveKey === entryKey;
                const promoted = Boolean(promotedIds[entry.id]);
                const kindMeta = EPISTEMIC_KIND_META[entry.kind];
                const freshnessBadge =
                  entry.freshness.state === 'stale'
                    ? 'bg-red-50 text-red-700 border-red-200'
                    : entry.freshness.state === 'aging'
                      ? 'bg-[#FBF3EC] text-[#8A562B] border-[#E8D5C3]'
                      : entry.freshness.state === 'missing-date'
                        ? 'bg-[#F2F3ED] text-[#68736F] border-[#DCE2DC]'
                        : 'bg-emerald-50 text-emerald-700 border-emerald-200';

                return (
                  <div key={entryKey} className="p-4 bg-white space-y-2.5">
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                      <div className="space-y-1.5 min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono">
                          <span className={`px-2 py-0.5 rounded border font-semibold ${kindMeta.badgeClass}`}>
                            {kindMeta.label}
                          </span>
                          <span className={`px-2 py-0.5 rounded border ${freshnessBadge}`}>
                            {entry.freshness.label}
                          </span>
                          <span className="text-[#68736F]">{entry.sectionLabel}</span>
                          {entry.missingSource && (
                            <span className="text-[#8A562B] font-semibold">· Missing source</span>
                          )}
                        </div>

                        {isEditing ? (
                          <div className="space-y-2 pt-1">
                            <textarea
                              rows={2}
                              aria-label="Edit claim statement"
                              value={editDraftText}
                              onChange={(e) => setEditDraftText(e.target.value)}
                              className="w-full px-3 py-2 rounded-lg border border-[#24786A] bg-white text-xs text-[#172321] focus:outline-none"
                            />
                            <input
                              type="text"
                              aria-label="Correction note"
                              value={editDraftNote}
                              onChange={(e) => setEditDraftNote(e.target.value)}
                              placeholder="Optional correction reason (e.g. Updated with Q4 filing)"
                              className="w-full h-8 px-2.5 rounded-lg border border-[#C6CFC7] bg-[#F7F6F1] text-xs text-[#172321] focus:outline-none"
                            />
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  const cleaned = editDraftText.trim();
                                  if (!cleaned) return;
                                  updateWorkspace((ws) =>
                                    updateAssumptionLedgerItem(ws, entry, {
                                      text: cleaned,
                                      correctionNote: editDraftNote.trim(),
                                    })
                                  );
                                  setEditingEntryKey(null);
                                }}
                                className="h-7 px-3 rounded-md bg-[#24786A] hover:bg-[#1C6055] text-white text-[11px] font-semibold"
                              >
                                Save correction
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingEntryKey(null)}
                                className="h-7 px-2.5 rounded-md border border-[#C6CFC7] bg-white text-[11px] text-[#43504C]"
                              >
                                Cancel
                              </button>
                            </div>
                          </div>
                        ) : (
                          <>
                            <p className="text-sm text-[#172321] leading-snug">{entry.text}</p>
                            {entry.correctionNote && (
                              <p className="text-[11px] text-[#43504C] bg-[#F7F6F1] border border-[#DCE2DC] rounded-md px-2.5 py-1">
                                <span className="font-semibold text-[#172321]">Corrected:</span>{' '}
                                {entry.correctionNote}
                              </p>
                            )}
                          </>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                        {!isEditing && (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingEntryKey(entryKey);
                              setEditDraftText(entry.text);
                              setEditDraftNote(entry.correctionNote ?? '');
                              setConfirmRemoveKey(null);
                            }}
                            className="h-8 px-2.5 rounded-lg border border-[#C6CFC7] bg-white hover:bg-[#F2F3ED] text-[11px] font-medium text-[#172321]"
                          >
                            Correct
                          </button>
                        )}
                        {isConfirmingRemove ? (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                updateWorkspace((ws) => removeAssumptionLedgerItem(ws, entry));
                                setConfirmRemoveKey(null);
                              }}
                              className="h-8 px-2.5 rounded-lg bg-red-700 hover:bg-red-800 text-white text-[11px] font-semibold"
                            >
                              Remove
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmRemoveKey(null)}
                              className="h-8 px-2 rounded-lg border border-[#C6CFC7] bg-white text-[11px] text-[#43504C]"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            aria-label={`Remove inaccurate item: ${entry.text.slice(0, 32)}`}
                            onClick={() => {
                              setConfirmRemoveKey(entryKey);
                              setEditingEntryKey(null);
                            }}
                            className="h-8 px-2.5 rounded-lg border border-[#C6CFC7] bg-white hover:border-red-300 hover:bg-red-50 text-[11px] text-[#68736F] hover:text-red-700 inline-flex items-center gap-1"
                          >
                            <Trash2 className="w-3 h-3" />
                            Remove
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={promoted}
                          onClick={() => handlePromoteToExperiment(entry)}
                          className={`h-8 px-3 rounded-lg border text-[11px] font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
                            promoted
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-800 cursor-default'
                              : 'border-[#C6CFC7] bg-white hover:bg-[#EAF3F0] hover:border-[#24786A] text-[#172321]'
                          }`}
                        >
                          {promoted ? <Check className="w-3 h-3" /> : <FlaskConical className="w-3 h-3 text-[#24786A]" />}
                          {promoted ? 'Added' : 'Test'}
                        </button>
                      </div>
                    </div>
                    <SourceMetaBar
                      source={entry.source}
                      date={entry.date}
                      status={entry.status}
                      kind={entry.kind}
                      onChangeSource={(v) =>
                        updateWorkspace((ws) => updateAssumptionLedgerItem(ws, entry, { source: v }))
                      }
                      onChangeDate={(v) =>
                        updateWorkspace((ws) => updateAssumptionLedgerItem(ws, entry, { date: v }))
                      }
                      onChangeStatus={(v) =>
                        updateWorkspace((ws) => updateAssumptionLedgerItem(ws, entry, { status: v }))
                      }
                      onChangeKind={(v) =>
                        updateWorkspace((ws) => updateAssumptionLedgerItem(ws, entry, { kind: v }))
                      }
                    />
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Main 2-pane structured editor */}
      <div className={viewMode === 'brief' ? 'grid grid-cols-1 lg:grid-cols-12 gap-5 items-start' : 'hidden'}>
        {/* Section nav — mobile horizontal scroll, desktop vertical rail */}
        <nav
          aria-label="Validation workspace sections"
          className="lg:col-span-3 flex lg:flex-col gap-1.5 overflow-x-auto pb-1 lg:pb-0 lg:sticky lg:top-6"
        >
          {VALIDATION_SECTIONS.map((sec) => {
            const active = activeSection === sec.id;
            const complete = audit.sectionStatus[sec.id];
            return (
              <button
                key={sec.id}
                type="button"
                onClick={() => setActiveSection(sec.id)}
                className={`shrink-0 lg:w-full px-3 py-2.5 rounded-lg border text-left flex items-center justify-between gap-2.5 transition-colors ${
                  active
                    ? 'border-[#24786A] bg-[#EAF3F0] text-[#172321]'
                    : 'border-[#DCE2DC] bg-white text-[#43504C] hover:bg-[#F2F3ED]'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className={`w-5 h-5 rounded-full text-[10px] font-mono font-semibold flex items-center justify-center shrink-0 ${
                      complete
                        ? 'bg-emerald-100 text-emerald-800'
                        : active
                          ? 'bg-[#24786A] text-white'
                          : 'bg-[#EAECE5] text-[#68736F]'
                    }`}
                  >
                    {complete ? <Check className="w-3 h-3" /> : sec.number}
                  </span>
                  <span className="text-xs font-medium truncate whitespace-nowrap">
                    {sec.shortLabel}
                  </span>
                </div>
                <span className="text-[10px] font-mono text-[#68736F] shrink-0">
                  {sectionCount(sec.id)}
                </span>
              </button>
            );
          })}
        </nav>

        {/* Active Section Canvas */}
        <div className="lg:col-span-9 rounded-xl border border-[#DCE2DC] bg-white p-5 sm:p-6 space-y-5">
          {/* Section 01: Problem & customer */}
          {activeSection === 'problem' && (
            <div className="space-y-5">
              <div className="border-b border-[#EAECE5] pb-3">
                <p className="text-[11px] font-mono text-[#24786A]">Section 01</p>
                <h2 className="text-lg font-semibold text-[#172321] mt-0.5">
                  Problem &amp; customer definition
                </h2>
                <p className="text-xs text-[#68736F] mt-1">
                  Anchor the exact problem, who pays for it, what triggers action, and how people cope today.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2 space-y-1">
                  <label className="block text-xs font-medium text-[#364440]">Core problem statement</label>
                  <textarea
                    rows={3}
                    value={currentWorkspace.problemCustomer.problemStatement}
                    onChange={(e) =>
                      updateWorkspace((ws) => ({
                        ...ws,
                        problemCustomer: { ...ws.problemCustomer, problemStatement: e.target.value },
                      }))
                    }
                    placeholder="What specific recurring problem happens, and what does it cost?"
                    className="w-full p-3 rounded-lg border border-[#C6CFC7] text-xs text-[#172321] leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#24786A]/30"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-[#364440]">Target customer</label>
                  <textarea
                    rows={2}
                    value={currentWorkspace.problemCustomer.targetCustomer}
                    onChange={(e) =>
                      updateWorkspace((ws) => ({
                        ...ws,
                        problemCustomer: { ...ws.problemCustomer, targetCustomer: e.target.value },
                      }))
                    }
                    placeholder="Who experiences this pain most acutely?"
                    className="w-full p-2.5 rounded-lg border border-[#C6CFC7] text-xs text-[#172321] focus:outline-none focus:ring-2 focus:ring-[#24786A]/30"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-[#364440]">Buyer / budget owner</label>
                  <textarea
                    rows={2}
                    value={currentWorkspace.problemCustomer.buyerRole}
                    onChange={(e) =>
                      updateWorkspace((ws) => ({
                        ...ws,
                        problemCustomer: { ...ws.problemCustomer, buyerRole: e.target.value },
                      }))
                    }
                    placeholder="Exact role signing off on spend"
                    className="w-full p-2.5 rounded-lg border border-[#C6CFC7] text-xs text-[#172321] focus:outline-none focus:ring-2 focus:ring-[#24786A]/30"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-[#364440]">Trigger moment</label>
                  <textarea
                    rows={2}
                    value={currentWorkspace.problemCustomer.triggerMoment}
                    onChange={(e) =>
                      updateWorkspace((ws) => ({
                        ...ws,
                        problemCustomer: { ...ws.problemCustomer, triggerMoment: e.target.value },
                      }))
                    }
                    placeholder="What event makes teams look for a fix now?"
                    className="w-full p-2.5 rounded-lg border border-[#C6CFC7] text-xs text-[#172321] focus:outline-none focus:ring-2 focus:ring-[#24786A]/30"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-[#364440]">Current workaround</label>
                  <textarea
                    rows={2}
                    value={currentWorkspace.problemCustomer.currentWorkaround}
                    onChange={(e) =>
                      updateWorkspace((ws) => ({
                        ...ws,
                        problemCustomer: { ...ws.problemCustomer, currentWorkaround: e.target.value },
                      }))
                    }
                    placeholder="Spreadsheets, manual review, agency, or incumbent tool"
                    className="w-full p-2.5 rounded-lg border border-[#C6CFC7] text-xs text-[#172321] focus:outline-none focus:ring-2 focus:ring-[#24786A]/30"
                  />
                </div>
              </div>

              <div className="space-y-3 pt-2">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-semibold text-[#172321]">
                    Cited problem &amp; customer claims
                  </h3>
                  <button
                    type="button"
                    onClick={() =>
                      updateWorkspace((ws) => ({
                        ...ws,
                        problemCustomer: {
                          ...ws.problemCustomer,
                          claims: [
                            ...ws.problemCustomer.claims,
                            {
                              id: makeId('pc'),
                              text: '',
                              source: '',
                              date: todayIsoDate(),
                              status: 'assumption',
                            },
                          ],
                        },
                      }))
                    }
                    className="h-8 px-2.5 rounded-md border border-[#C6CFC7] bg-white hover:bg-[#EAECE5] text-[11px] font-medium text-[#172321] inline-flex items-center gap-1"
                  >
                    <Plus className="w-3 h-3" />
                    Add claim
                  </button>
                </div>

                {currentWorkspace.problemCustomer.claims.map((claim: ResearchClaim) => (
                  <div
                    key={claim.id}
                    className="rounded-lg border border-[#DCE2DC] bg-[#F2F3ED] p-3.5 space-y-2.5"
                  >
                    <div className="flex items-start gap-2">
                      <textarea
                        rows={2}
                        value={claim.text}
                        onChange={(e) =>
                          updateWorkspace((ws) => ({
                            ...ws,
                            problemCustomer: {
                              ...ws.problemCustomer,
                              claims: ws.problemCustomer.claims.map((c) =>
                                c.id === claim.id ? { ...c, text: e.target.value } : c
                              ),
                            },
                          }))
                        }
                        placeholder="State one specific, falsifiable claim about the problem or customer..."
                        className="flex-1 p-2 rounded-md border border-[#C6CFC7] bg-white text-xs text-[#172321]"
                      />
                      <button
                        type="button"
                        aria-label="Remove claim"
                        onClick={() =>
                          updateWorkspace((ws) => ({
                            ...ws,
                            problemCustomer: {
                              ...ws.problemCustomer,
                              claims: ws.problemCustomer.claims.filter((c) => c.id !== claim.id),
                            },
                          }))
                        }
                        className="p-1.5 text-[#68736F] hover:text-red-600"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <SourceMetaBar
                      source={claim.source}
                      date={claim.date}
                      status={claim.status}
                      onChangeSource={(v) =>
                        updateWorkspace((ws) => ({
                          ...ws,
                          problemCustomer: {
                            ...ws.problemCustomer,
                            claims: ws.problemCustomer.claims.map((c) =>
                              c.id === claim.id ? { ...c, source: v } : c
                            ),
                          },
                        }))
                      }
                      onChangeDate={(v) =>
                        updateWorkspace((ws) => ({
                          ...ws,
                          problemCustomer: {
                            ...ws.problemCustomer,
                            claims: ws.problemCustomer.claims.map((c) =>
                              c.id === claim.id ? { ...c, date: v } : c
                            ),
                          },
                        }))
                      }
                      onChangeStatus={(v) =>
                        updateWorkspace((ws) => ({
                          ...ws,
                          problemCustomer: {
                            ...ws.problemCustomer,
                            claims: ws.problemCustomer.claims.map((c) =>
                              c.id === claim.id ? { ...c, status: v } : c
                            ),
                          },
                        }))
                      }
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Section 02: Market & demand research */}
          {activeSection === 'market' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#EAECE5] pb-3">
                <div>
                  <p className="text-[11px] font-mono text-[#24786A]">Section 02</p>
                  <h2 className="text-lg font-semibold text-[#172321] mt-0.5">
                    Market &amp; demand research
                  </h2>
                  <p className="text-xs text-[#68736F] mt-1">
                    Track bottom-up demand signals, budget data, and market sizing — every claim requires a source, date, and evidence status.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    updateWorkspace((ws) => ({
                      ...ws,
                      marketClaims: [
                        ...ws.marketClaims,
                        {
                          id: makeId('mkt'),
                          text: '',
                          source: '',
                          date: todayIsoDate(),
                          status: 'needs-check',
                        },
                      ],
                    }))
                  }
                  className="h-8 px-3 rounded-lg bg-[#172321] hover:bg-[#172321] text-white text-xs font-medium inline-flex items-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add research claim
                </button>
              </div>

              {currentWorkspace.marketClaims.length === 0 ? (
                <p className="text-xs text-[#68736F] py-6 text-center">
                  No market claims logged yet. Add a demand signal with its source and review date.
                </p>
              ) : (
                <div className="space-y-3">
                  {currentWorkspace.marketClaims.map((claim) => (
                    <div
                      key={claim.id}
                      className="rounded-lg border border-[#DCE2DC] bg-[#F2F3ED] p-3.5 space-y-2.5"
                    >
                      <div className="flex items-start gap-2">
                        <textarea
                          rows={2}
                          value={claim.text}
                          onChange={(e) =>
                            updateWorkspace((ws) => ({
                              ...ws,
                              marketClaims: ws.marketClaims.map((c) =>
                                c.id === claim.id ? { ...c, text: e.target.value } : c
                              ),
                            }))
                          }
                          placeholder="e.g. Target segment has ~12,000 US clinics spending $1,500/yr on manual billing audits."
                          className="flex-1 p-2 rounded-md border border-[#C6CFC7] bg-white text-xs text-[#172321]"
                        />
                        <button
                          type="button"
                          aria-label="Remove market claim"
                          onClick={() =>
                            updateWorkspace((ws) => ({
                              ...ws,
                              marketClaims: ws.marketClaims.filter((c) => c.id !== claim.id),
                            }))
                          }
                          className="p-1.5 text-[#68736F] hover:text-red-600"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <SourceMetaBar
                        source={claim.source}
                        date={claim.date}
                        status={claim.status}
                        onChangeSource={(v) =>
                          updateWorkspace((ws) => ({
                            ...ws,
                            marketClaims: ws.marketClaims.map((c) =>
                              c.id === claim.id ? { ...c, source: v } : c
                            ),
                          }))
                        }
                        onChangeDate={(v) =>
                          updateWorkspace((ws) => ({
                            ...ws,
                            marketClaims: ws.marketClaims.map((c) =>
                              c.id === claim.id ? { ...c, date: v } : c
                            ),
                          }))
                        }
                        onChangeStatus={(v) =>
                          updateWorkspace((ws) => ({
                            ...ws,
                            marketClaims: ws.marketClaims.map((c) =>
                              c.id === claim.id ? { ...c, status: v } : c
                            ),
                          }))
                        }
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Section 03: Competitor comparison */}
          {activeSection === 'competitors' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#EAECE5] pb-3">
                <div>
                  <p className="text-[11px] font-mono text-[#24786A]">Section 03</p>
                  <h2 className="text-lg font-semibold text-[#172321] mt-0.5">
                    Competitor comparison
                  </h2>
                  <p className="text-xs text-[#68736F] mt-1">
                    Document known incumbents and manual workarounds honestly, including where they beat you today.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    updateWorkspace((ws) => ({
                      ...ws,
                      competitors: [
                        ...ws.competitors,
                        {
                          id: makeId('comp'),
                          name: '',
                          approach: '',
                          strengths: '',
                          weaknesses: '',
                          pricingNote: '',
                          source: '',
                          date: todayIsoDate(),
                          status: 'needs-check',
                        },
                      ],
                    }))
                  }
                  className="h-8 px-3 rounded-lg bg-[#172321] hover:bg-[#172321] text-white text-xs font-medium inline-flex items-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add competitor
                </button>
              </div>

              {currentWorkspace.competitors.length === 0 ? (
                <p className="text-xs text-[#68736F] py-6 text-center">
                  No competitors added yet. Include direct tools and the status-quo manual process.
                </p>
              ) : (
                <div className="space-y-3">
                  {currentWorkspace.competitors.map((comp: CompetitorEntry) => (
                    <div
                      key={comp.id}
                      className="rounded-lg border border-[#DCE2DC] bg-[#F2F3ED] p-3.5 space-y-2.5"
                    >
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={comp.name}
                          onChange={(e) =>
                            updateWorkspace((ws) => ({
                              ...ws,
                              competitors: ws.competitors.map((c) =>
                                c.id === comp.id ? { ...c, name: e.target.value } : c
                              ),
                            }))
                          }
                          placeholder="Competitor or workaround name"
                          className="flex-1 h-8 px-2.5 rounded-md border border-[#C6CFC7] bg-white text-xs font-semibold text-[#172321]"
                        />
                        <input
                          type="text"
                          value={comp.pricingNote}
                          onChange={(e) =>
                            updateWorkspace((ws) => ({
                              ...ws,
                              competitors: ws.competitors.map((c) =>
                                c.id === comp.id ? { ...c, pricingNote: e.target.value } : c
                              ),
                            }))
                          }
                          placeholder="Pricing note"
                          className="w-40 h-8 px-2.5 rounded-md border border-[#C6CFC7] bg-white text-xs text-[#172321]"
                        />
                        <button
                          type="button"
                          aria-label="Remove competitor"
                          onClick={() =>
                            updateWorkspace((ws) => ({
                              ...ws,
                              competitors: ws.competitors.filter((c) => c.id !== comp.id),
                            }))
                          }
                          className="p-1.5 text-[#68736F] hover:text-red-600"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        <textarea
                          rows={2}
                          value={comp.approach}
                          onChange={(e) =>
                            updateWorkspace((ws) => ({
                              ...ws,
                              competitors: ws.competitors.map((c) =>
                                c.id === comp.id ? { ...c, approach: e.target.value } : c
                              ),
                            }))
                          }
                          placeholder="How they solve it today"
                          className="p-2 rounded-md border border-[#C6CFC7] bg-white text-xs text-[#172321]"
                        />
                        <textarea
                          rows={2}
                          value={comp.strengths}
                          onChange={(e) =>
                            updateWorkspace((ws) => ({
                              ...ws,
                              competitors: ws.competitors.map((c) =>
                                c.id === comp.id ? { ...c, strengths: e.target.value } : c
                              ),
                            }))
                          }
                          placeholder="Where they are strong"
                          className="p-2 rounded-md border border-[#C6CFC7] bg-white text-xs text-[#172321]"
                        />
                        <textarea
                          rows={2}
                          value={comp.weaknesses}
                          onChange={(e) =>
                            updateWorkspace((ws) => ({
                              ...ws,
                              competitors: ws.competitors.map((c) =>
                                c.id === comp.id ? { ...c, weaknesses: e.target.value } : c
                              ),
                            }))
                          }
                          placeholder="Gap or buyer complaint"
                          className="p-2 rounded-md border border-[#C6CFC7] bg-white text-xs text-[#172321]"
                        />
                      </div>
                      <SourceMetaBar
                        source={comp.source}
                        date={comp.date}
                        status={comp.status}
                        onChangeSource={(v) =>
                          updateWorkspace((ws) => ({
                            ...ws,
                            competitors: ws.competitors.map((c) =>
                              c.id === comp.id ? { ...c, source: v } : c
                            ),
                          }))
                        }
                        onChangeDate={(v) =>
                          updateWorkspace((ws) => ({
                            ...ws,
                            competitors: ws.competitors.map((c) =>
                              c.id === comp.id ? { ...c, date: v } : c
                            ),
                          }))
                        }
                        onChangeStatus={(v) =>
                          updateWorkspace((ws) => ({
                            ...ws,
                            competitors: ws.competitors.map((c) =>
                              c.id === comp.id ? { ...c, status: v } : c
                            ),
                          }))
                        }
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Section 04: Customer discovery questions */}
          {activeSection === 'discovery' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#EAECE5] pb-3">
                <div>
                  <p className="text-[11px] font-mono text-[#24786A]">Section 04</p>
                  <h2 className="text-lg font-semibold text-[#172321] mt-0.5">
                    Customer discovery questions
                  </h2>
                  <p className="text-xs text-[#68736F] mt-1">
                    Keep questions focused on past behavior and real costs rather than hypothetical praise.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    updateWorkspace((ws) => ({
                      ...ws,
                      discoveryQuestions: [
                        ...ws.discoveryQuestions,
                        {
                          id: makeId('dq'),
                          question: '',
                          testsAssumption: '',
                          askedStatus: 'draft',
                          notes: '',
                        },
                      ],
                    }))
                  }
                  className="h-8 px-3 rounded-lg bg-[#172321] hover:bg-[#172321] text-white text-xs font-medium inline-flex items-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add question
                </button>
              </div>

              <div className="space-y-3">
                {currentWorkspace.discoveryQuestions.map((dq: DiscoveryQuestion, idx) => (
                  <div
                    key={dq.id}
                    className="rounded-lg border border-[#DCE2DC] bg-[#F2F3ED] p-3.5 space-y-2.5"
                  >
                    <div className="flex flex-wrap sm:flex-nowrap items-start gap-2">
                      <span className="text-[11px] font-mono text-[#24786A] font-semibold pt-2 shrink-0">
                        Q{idx + 1}
                      </span>
                      <textarea
                        rows={2}
                        value={dq.question}
                        onChange={(e) =>
                          updateWorkspace((ws) => ({
                            ...ws,
                            discoveryQuestions: ws.discoveryQuestions.map((q) =>
                              q.id === dq.id ? { ...q, question: e.target.value } : q
                            ),
                          }))
                        }
                        placeholder="Non-leading interview question..."
                        className="flex-1 p-2 rounded-md border border-[#C6CFC7] bg-white text-xs text-[#172321]"
                      />
                      <select
                        value={dq.askedStatus}
                        onChange={(e) =>
                          updateWorkspace((ws) => ({
                            ...ws,
                            discoveryQuestions: ws.discoveryQuestions.map((q) =>
                              q.id === dq.id
                                ? { ...q, askedStatus: e.target.value as DiscoveryQuestion['askedStatus'] }
                                : q
                            ),
                          }))
                        }
                        className="h-8 px-2 rounded-md border border-[#C6CFC7] bg-white text-[11px] font-medium text-[#364440]"
                      >
                        <option value="draft">Draft</option>
                        <option value="asked">Asked</option>
                        <option value="answered">Answered</option>
                      </select>
                      <button
                        type="button"
                        aria-label="Remove question"
                        onClick={() =>
                          updateWorkspace((ws) => ({
                            ...ws,
                            discoveryQuestions: ws.discoveryQuestions.filter((q) => q.id !== dq.id),
                          }))
                        }
                        className="p-1.5 text-[#68736F] hover:text-red-600"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={dq.testsAssumption}
                        onChange={(e) =>
                          updateWorkspace((ws) => ({
                            ...ws,
                            discoveryQuestions: ws.discoveryQuestions.map((q) =>
                              q.id === dq.id ? { ...q, testsAssumption: e.target.value } : q
                            ),
                          }))
                        }
                        placeholder="What assumption does this test?"
                        className="h-8 px-2.5 rounded-md border border-[#C6CFC7] bg-white text-xs text-[#172321]"
                      />
                      <input
                        type="text"
                        value={dq.notes}
                        onChange={(e) =>
                          updateWorkspace((ws) => ({
                            ...ws,
                            discoveryQuestions: ws.discoveryQuestions.map((q) =>
                              q.id === dq.id ? { ...q, notes: e.target.value } : q
                            ),
                          }))
                        }
                        placeholder="Summary of answers / interview refs"
                        className="h-8 px-2.5 rounded-md border border-[#C6CFC7] bg-white text-xs text-[#172321]"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Section 05: Willingness-to-pay assumptions */}
          {activeSection === 'wtp' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#EAECE5] pb-3">
                <div>
                  <p className="text-[11px] font-mono text-[#24786A]">Section 05</p>
                  <h2 className="text-lg font-semibold text-[#172321] mt-0.5">
                    Willingness-to-pay assumptions
                  </h2>
                  <p className="text-xs text-[#68736F] mt-1">
                    Separate polite interest from real budget lines, pricing models, and signed pilot commitments.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    updateWorkspace((ws) => ({
                      ...ws,
                      wtpAssumptions: [
                        ...ws.wtpAssumptions,
                        {
                          id: makeId('wtp'),
                          buyerRole: '',
                          pricingModel: 'Monthly subscription',
                          targetPrice: '',
                          evidenceNote: '',
                          source: '',
                          date: todayIsoDate(),
                          status: 'assumption',
                        },
                      ],
                    }))
                  }
                  className="h-8 px-3 rounded-lg bg-[#172321] hover:bg-[#172321] text-white text-xs font-medium inline-flex items-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add pricing hypothesis
                </button>
              </div>

              {currentWorkspace.wtpAssumptions.length === 0 ? (
                <p className="text-xs text-[#68736F] py-6 text-center">
                  No willingness-to-pay hypotheses logged yet.
                </p>
              ) : (
                <div className="space-y-3">
                  {currentWorkspace.wtpAssumptions.map((wtp: WtpAssumption) => (
                    <div
                      key={wtp.id}
                      className="rounded-lg border border-[#DCE2DC] bg-[#F2F3ED] p-3.5 space-y-2.5"
                    >
                      <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                        <input
                          type="text"
                          value={wtp.buyerRole}
                          onChange={(e) =>
                            updateWorkspace((ws) => ({
                              ...ws,
                              wtpAssumptions: ws.wtpAssumptions.map((w) =>
                                w.id === wtp.id ? { ...w, buyerRole: e.target.value } : w
                              ),
                            }))
                          }
                          placeholder="Buyer / budget owner"
                          className="sm:col-span-4 h-8 px-2.5 rounded-md border border-[#C6CFC7] bg-white text-xs text-[#172321]"
                        />
                        <input
                          type="text"
                          value={wtp.pricingModel}
                          onChange={(e) =>
                            updateWorkspace((ws) => ({
                              ...ws,
                              wtpAssumptions: ws.wtpAssumptions.map((w) =>
                                w.id === wtp.id ? { ...w, pricingModel: e.target.value } : w
                              ),
                            }))
                          }
                          placeholder="Model (e.g. per seat, outcome)"
                          className="sm:col-span-4 h-8 px-2.5 rounded-md border border-[#C6CFC7] bg-white text-xs text-[#172321]"
                        />
                        <div className="sm:col-span-4 flex items-center gap-1.5">
                          <input
                            type="text"
                            value={wtp.targetPrice}
                            onChange={(e) =>
                              updateWorkspace((ws) => ({
                                ...ws,
                                wtpAssumptions: ws.wtpAssumptions.map((w) =>
                                  w.id === wtp.id ? { ...w, targetPrice: e.target.value } : w
                                ),
                              }))
                            }
                            placeholder="Target price range"
                            className="flex-1 h-8 px-2.5 rounded-md border border-[#C6CFC7] bg-white text-xs font-mono text-[#172321]"
                          />
                          <button
                            type="button"
                            aria-label="Remove pricing hypothesis"
                            onClick={() =>
                              updateWorkspace((ws) => ({
                                ...ws,
                                wtpAssumptions: ws.wtpAssumptions.filter((w) => w.id !== wtp.id),
                              }))
                            }
                            className="p-1.5 text-[#68736F] hover:text-red-600"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                      <textarea
                        rows={2}
                        value={wtp.evidenceNote}
                        onChange={(e) =>
                          updateWorkspace((ws) => ({
                            ...ws,
                            wtpAssumptions: ws.wtpAssumptions.map((w) =>
                              w.id === wtp.id ? { ...w, evidenceNote: e.target.value } : w
                            ),
                          }))
                        }
                        placeholder="Objections, existing spend displaced, or pilot commitments..."
                        className="w-full p-2 rounded-md border border-[#C6CFC7] bg-white text-xs text-[#172321]"
                      />
                      <SourceMetaBar
                        source={wtp.source}
                        date={wtp.date}
                        status={wtp.status}
                        onChangeSource={(v) =>
                          updateWorkspace((ws) => ({
                            ...ws,
                            wtpAssumptions: ws.wtpAssumptions.map((w) =>
                              w.id === wtp.id ? { ...w, source: v } : w
                            ),
                          }))
                        }
                        onChangeDate={(v) =>
                          updateWorkspace((ws) => ({
                            ...ws,
                            wtpAssumptions: ws.wtpAssumptions.map((w) =>
                              w.id === wtp.id ? { ...w, date: v } : w
                            ),
                          }))
                        }
                        onChangeStatus={(v) =>
                          updateWorkspace((ws) => ({
                            ...ws,
                            wtpAssumptions: ws.wtpAssumptions.map((w) =>
                              w.id === wtp.id ? { ...w, status: v } : w
                            ),
                          }))
                        }
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Section 06: Risks & unresolved questions */}
          {activeSection === 'risks' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#EAECE5] pb-3">
                <div>
                  <p className="text-[11px] font-mono text-[#24786A]">Section 06</p>
                  <h2 className="text-lg font-semibold text-[#172321] mt-0.5">
                    Risks &amp; unresolved questions
                  </h2>
                  <p className="text-xs text-[#68736F] mt-1">
                    Keep thesis-killing unknowns visible until concrete evidence resolves them.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    updateWorkspace((ws) => ({
                      ...ws,
                      risks: [
                        ...ws.risks,
                        {
                          id: makeId('rsk'),
                          description: '',
                          category: 'Demand',
                          severity: 'Medium',
                          mitigation: '',
                          resolution: 'open',
                          source: '',
                          date: todayIsoDate(),
                          status: 'needs-check',
                        },
                      ],
                    }))
                  }
                  className="h-8 px-3 rounded-lg bg-[#172321] hover:bg-[#172321] text-white text-xs font-medium inline-flex items-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add risk
                </button>
              </div>

              {currentWorkspace.risks.length === 0 ? (
                <p className="text-xs text-[#68736F] py-6 text-center">
                  No risks logged yet. Record your riskiest unverified assumptions here.
                </p>
              ) : (
                <div className="space-y-3">
                  {currentWorkspace.risks.map((risk: RiskItem) => (
                    <div
                      key={risk.id}
                      className="rounded-lg border border-[#DCE2DC] bg-[#F2F3ED] p-3.5 space-y-2.5"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <select
                          value={risk.category}
                          onChange={(e) =>
                            updateWorkspace((ws) => ({
                              ...ws,
                              risks: ws.risks.map((r) =>
                                r.id === risk.id ? { ...r, category: e.target.value as RiskCategory } : r
                              ),
                            }))
                          }
                          className="h-8 px-2 rounded-md border border-[#C6CFC7] bg-white text-[11px] font-medium text-[#364440]"
                        >
                          {RISK_CATEGORIES.map((cat) => (
                            <option key={cat} value={cat}>
                              {cat}
                            </option>
                          ))}
                        </select>
                        <select
                          value={risk.severity}
                          onChange={(e) =>
                            updateWorkspace((ws) => ({
                              ...ws,
                              risks: ws.risks.map((r) =>
                                r.id === risk.id ? { ...r, severity: e.target.value as RiskSeverity } : r
                              ),
                            }))
                          }
                          className="h-8 px-2 rounded-md border border-[#C6CFC7] bg-white text-[11px] font-medium text-[#364440]"
                        >
                          <option value="High">High severity</option>
                          <option value="Medium">Medium severity</option>
                          <option value="Low">Low severity</option>
                        </select>
                        <select
                          value={risk.resolution}
                          onChange={(e) =>
                            updateWorkspace((ws) => ({
                              ...ws,
                              risks: ws.risks.map((r) =>
                                r.id === risk.id
                                  ? { ...r, resolution: e.target.value as RiskResolutionStatus }
                                  : r
                              ),
                            }))
                          }
                          className="h-8 px-2 rounded-md border border-[#C6CFC7] bg-white text-[11px] font-medium text-[#364440]"
                        >
                          <option value="open">Open</option>
                          <option value="testing">Testing</option>
                          <option value="resolved">Resolved</option>
                          <option value="accepted">Accepted</option>
                        </select>
                        <button
                          type="button"
                          aria-label="Remove risk"
                          onClick={() =>
                            updateWorkspace((ws) => ({
                              ...ws,
                              risks: ws.risks.filter((r) => r.id !== risk.id),
                            }))
                          }
                          className="ml-auto p-1.5 text-[#68736F] hover:text-red-600"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <textarea
                        rows={2}
                        value={risk.description}
                        onChange={(e) =>
                          updateWorkspace((ws) => ({
                            ...ws,
                            risks: ws.risks.map((r) =>
                              r.id === risk.id ? { ...r, description: e.target.value } : r
                            ),
                          }))
                        }
                        placeholder="Risk or unresolved question..."
                        className="w-full p-2 rounded-md border border-[#C6CFC7] bg-white text-xs text-[#172321]"
                      />
                      <input
                        type="text"
                        value={risk.mitigation}
                        onChange={(e) =>
                          updateWorkspace((ws) => ({
                            ...ws,
                            risks: ws.risks.map((r) =>
                              r.id === risk.id ? { ...r, mitigation: e.target.value } : r
                            ),
                          }))
                        }
                        placeholder="Next test or mitigation to resolve this..."
                        className="w-full h-8 px-2.5 rounded-md border border-[#C6CFC7] bg-white text-xs text-[#172321]"
                      />
                      <SourceMetaBar
                        source={risk.source}
                        date={risk.date}
                        status={risk.status}
                        onChangeSource={(v) =>
                          updateWorkspace((ws) => ({
                            ...ws,
                            risks: ws.risks.map((r) =>
                              r.id === risk.id ? { ...r, source: v } : r
                            ),
                          }))
                        }
                        onChangeDate={(v) =>
                          updateWorkspace((ws) => ({
                            ...ws,
                            risks: ws.risks.map((r) =>
                              r.id === risk.id ? { ...r, date: v } : r
                            ),
                          }))
                        }
                        onChangeStatus={(v) =>
                          updateWorkspace((ws) => ({
                            ...ws,
                            risks: ws.risks.map((r) =>
                              r.id === risk.id ? { ...r, status: v } : r
                            ),
                          }))
                        }
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Section 07: Experiments */}
          {activeSection === 'experiments' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#EAECE5] pb-3">
                <div>
                  <p className="text-[11px] font-mono text-[#24786A]">Section 07</p>
                  <h2 className="text-lg font-semibold text-[#172321] mt-0.5">
                    Experiments to test assumptions
                  </h2>
                  <p className="text-xs text-[#68736F] mt-1">
                    Define the pass/fail threshold before running each test so outcomes stay objective.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    updateWorkspace((ws) => ({
                      ...ws,
                      experiments: [
                        ...ws.experiments,
                        {
                          id: makeId('exp'),
                          hypothesis: '',
                          method: '',
                          successMetric: '',
                          sampleTarget: '',
                          result: '',
                          status: 'planned',
                          source: '',
                          date: todayIsoDate(),
                          evidenceStatus: 'assumption',
                        },
                      ],
                    }))
                  }
                  className="h-8 px-3 rounded-lg bg-[#172321] hover:bg-[#172321] text-white text-xs font-medium inline-flex items-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add experiment
                </button>
              </div>

              {currentWorkspace.experiments.length === 0 ? (
                <p className="text-xs text-[#68736F] py-6 text-center">
                  No experiments logged yet. Turn your riskiest assumption into a concrete test.
                </p>
              ) : (
                <div className="space-y-3">
                  {currentWorkspace.experiments.map((exp: ExperimentItem) => (
                    <div
                      key={exp.id}
                      className="rounded-lg border border-[#DCE2DC] bg-[#F2F3ED] p-3.5 space-y-2.5"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <select
                          value={exp.status}
                          onChange={(e) =>
                            updateWorkspace((ws) => ({
                              ...ws,
                              experiments: ws.experiments.map((x) =>
                                x.id === exp.id
                                  ? { ...x, status: e.target.value as ExperimentStatus }
                                  : x
                              ),
                            }))
                          }
                          className="h-8 px-2 rounded-md border border-[#C6CFC7] bg-white text-[11px] font-semibold text-[#172321]"
                        >
                          {EXPERIMENT_STATUS_OPTIONS.map((opt) => (
                            <option key={opt.id} value={opt.id}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                        <input
                          type="text"
                          value={exp.sampleTarget}
                          onChange={(e) =>
                            updateWorkspace((ws) => ({
                              ...ws,
                              experiments: ws.experiments.map((x) =>
                                x.id === exp.id ? { ...x, sampleTarget: e.target.value } : x
                              ),
                            }))
                          }
                          placeholder="Sample target (e.g. 10 calls)"
                          className="w-40 h-8 px-2.5 rounded-md border border-[#C6CFC7] bg-white text-xs text-[#172321]"
                        />
                        <button
                          type="button"
                          aria-label="Remove experiment"
                          onClick={() =>
                            updateWorkspace((ws) => ({
                              ...ws,
                              experiments: ws.experiments.filter((x) => x.id !== exp.id),
                            }))
                          }
                          className="ml-auto p-1.5 text-[#68736F] hover:text-red-600"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <textarea
                        rows={2}
                        value={exp.hypothesis}
                        onChange={(e) =>
                          updateWorkspace((ws) => ({
                            ...ws,
                            experiments: ws.experiments.map((x) =>
                              x.id === exp.id ? { ...x, hypothesis: e.target.value } : x
                            ),
                          }))
                        }
                        placeholder="Hypothesis being tested..."
                        className="w-full p-2 rounded-md border border-[#C6CFC7] bg-white text-xs text-[#172321]"
                      />
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <input
                          type="text"
                          value={exp.method}
                          onChange={(e) =>
                            updateWorkspace((ws) => ({
                              ...ws,
                              experiments: ws.experiments.map((x) =>
                                x.id === exp.id ? { ...x, method: e.target.value } : x
                              ),
                            }))
                          }
                          placeholder="Test method (concierge, form, interviews)"
                          className="h-8 px-2.5 rounded-md border border-[#C6CFC7] bg-white text-xs text-[#172321]"
                        />
                        <input
                          type="text"
                          value={exp.successMetric}
                          onChange={(e) =>
                            updateWorkspace((ws) => ({
                              ...ws,
                              experiments: ws.experiments.map((x) =>
                                x.id === exp.id ? { ...x, successMetric: e.target.value } : x
                              ),
                            }))
                          }
                          placeholder="Pass/fail metric threshold"
                          className="h-8 px-2.5 rounded-md border border-[#C6CFC7] bg-white text-xs text-[#172321]"
                        />
                      </div>
                      <textarea
                        rows={2}
                        value={exp.result}
                        onChange={(e) =>
                          updateWorkspace((ws) => ({
                            ...ws,
                            experiments: ws.experiments.map((x) =>
                              x.id === exp.id ? { ...x, result: e.target.value } : x
                            ),
                          }))
                        }
                        placeholder="Observed result & what surprised you..."
                        className="w-full p-2 rounded-md border border-[#C6CFC7] bg-white text-xs text-[#172321]"
                      />
                      <SourceMetaBar
                        source={exp.source}
                        date={exp.date}
                        status={exp.evidenceStatus}
                        onChangeSource={(v) =>
                          updateWorkspace((ws) => ({
                            ...ws,
                            experiments: ws.experiments.map((x) =>
                              x.id === exp.id ? { ...x, source: v } : x
                            ),
                          }))
                        }
                        onChangeDate={(v) =>
                          updateWorkspace((ws) => ({
                            ...ws,
                            experiments: ws.experiments.map((x) =>
                              x.id === exp.id ? { ...x, date: v } : x
                            ),
                          }))
                        }
                        onChangeStatus={(v) =>
                          updateWorkspace((ws) => ({
                            ...ws,
                            experiments: ws.experiments.map((x) =>
                              x.id === exp.id ? { ...x, evidenceStatus: v } : x
                            ),
                          }))
                        }
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Section 08: Decision based on what was learned */}
          {activeSection === 'decision' && (
            <div className="space-y-5">
              <div className="border-b border-[#EAECE5] pb-3">
                <p className="text-[11px] font-mono text-[#24786A]">Section 08</p>
                <h2 className="text-lg font-semibold text-[#172321] mt-0.5">
                  Decision based on what was learned
                </h2>
                <p className="text-xs text-[#68736F] mt-1">
                  Commit to a dated, evidence-backed verdict alongside what contradicted your starting assumptions.
                </p>
              </div>

              {audit.decisionWarnings.length > 0 && (
                <div className="rounded-lg border border-[#F5D0A9] bg-[#FFFBEB] p-3.5 space-y-1.5">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[#92400E]">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                    <span>Evidence checks before locking this decision</span>
                  </div>
                  <ul className="list-disc pl-4 text-xs text-[#78350F] space-y-1">
                    {audit.decisionWarnings.map((w) => (
                      <li key={w}>{w}</li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2 space-y-1">
                  <label className="block text-xs font-medium text-[#364440]">Verdict</label>
                  <select
                    value={currentWorkspace.decision.verdict}
                    onChange={(e) =>
                      updateWorkspace((ws) => ({
                        ...ws,
                        decision: {
                          ...ws.decision,
                          verdict: e.target.value as DecisionVerdict,
                        },
                      }))
                    }
                    className="w-full h-9 px-3 rounded-lg border border-[#C6CFC7] bg-white text-xs font-medium text-[#172321]"
                  >
                    {DECISION_VERDICT_OPTIONS.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-[#364440]">Decision date</label>
                  <input
                    type="date"
                    value={currentWorkspace.decision.date}
                    onChange={(e) =>
                      updateWorkspace((ws) => ({
                        ...ws,
                        decision: { ...ws.decision, date: e.target.value },
                      }))
                    }
                    className="w-full h-9 px-2.5 rounded-lg border border-[#C6CFC7] bg-white text-xs font-mono text-[#172321]"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="block text-xs font-medium text-[#364440]">Confidence level</span>
                <div className="grid grid-cols-3 gap-2">
                  {(['low', 'medium', 'high'] as const).map((lvl) => {
                    const active = currentWorkspace.decision.confidence === lvl;
                    return (
                      <button
                        key={lvl}
                        type="button"
                        aria-pressed={active}
                        onClick={() =>
                          updateWorkspace((ws) => ({
                            ...ws,
                            decision: { ...ws.decision, confidence: lvl },
                          }))
                        }
                        className={`h-9 rounded-lg border text-xs font-medium capitalize transition-colors ${
                          active
                            ? 'border-[#172321] bg-[#172321] text-white'
                            : 'border-[#DCE2DC] bg-[#F2F3ED] text-[#43504C] hover:border-[#9CA3AF]'
                        }`}
                      >
                        {lvl}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-[#364440]">
                    Evidence supporting this decision
                  </label>
                  <textarea
                    rows={3}
                    value={currentWorkspace.decision.supportingEvidence}
                    onChange={(e) =>
                      updateWorkspace((ws) => ({
                        ...ws,
                        decision: { ...ws.decision, supportingEvidence: e.target.value },
                      }))
                    }
                    placeholder="Cite specific interviews, experiment results, or verified sources..."
                    className="w-full p-2.5 rounded-lg border border-[#C6CFC7] text-xs text-[#172321]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-[#364440]">
                    Contradicting evidence or surprises
                  </label>
                  <textarea
                    rows={3}
                    value={currentWorkspace.decision.contradictingEvidence}
                    onChange={(e) =>
                      updateWorkspace((ws) => ({
                        ...ws,
                        decision: { ...ws.decision, contradictingEvidence: e.target.value },
                      }))
                    }
                    placeholder="What pushed back against your starting thesis?"
                    className="w-full p-2.5 rounded-lg border border-[#C6CFC7] text-xs text-[#172321]"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-medium text-[#364440]">
                  Single concrete next action
                </label>
                <input
                  type="text"
                  value={currentWorkspace.decision.nextAction}
                  onChange={(e) =>
                    updateWorkspace((ws) => ({
                      ...ws,
                      decision: { ...ws.decision, nextAction: e.target.value },
                    }))
                  }
                  placeholder="e.g. Run 5 scoping calls with clinic ops leads by Jan 15"
                  className="w-full h-9 px-3 rounded-lg border border-[#C6CFC7] text-xs text-[#172321]"
                />
              </div>
            </div>
          )}

          {/* Footer prev/next section navigation */}
          <div className="flex items-center justify-between gap-3 pt-4 border-t border-[#EAECE5]">
            {prevSection ? (
              <button
                type="button"
                onClick={() => setActiveSection(prevSection.id)}
                className="h-9 px-3 rounded-lg border border-[#C6CFC7] bg-white hover:bg-[#EAECE5] text-xs font-medium text-[#172321] inline-flex items-center gap-1.5 transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                {prevSection.shortLabel}
              </button>
            ) : (
              <span />
            )}
            {nextSection ? (
              <button
                type="button"
                onClick={() => setActiveSection(nextSection.id)}
                className="h-9 px-3.5 rounded-lg bg-[#172321] hover:bg-[#172321] text-white text-xs font-medium inline-flex items-center gap-1.5 transition-colors"
              >
                {nextSection.shortLabel}
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleExportMarkdown}
                className="h-9 px-3.5 rounded-lg bg-[#24786A] hover:bg-[#1C6055] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                Export brief (.md)
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
