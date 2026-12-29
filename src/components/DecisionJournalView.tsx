import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  Check,
  ChevronDown,
  ChevronUp,
  Download,
  History,
  Lock,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import {
  DECISION_OUTCOME_META,
  DECISION_OUTCOME_OPTIONS,
  appendDecisionReview,
  createJournalDecision,
  exportDecisionJournalMarkdown,
  filterJournalEntries,
  getReviewDueState,
  loadJournalEntries,
  saveJournalEntriesSafe,
  summarizeJournal,
  type DecisionOutcomeType,
  type JournalDecision,
} from '../utils/decisionJournal';
import { formatSaveClock } from '../utils/workspaceBackup';

function addDaysFromToday(days: number): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function DecisionJournalView() {
  const [entries, setEntries] = useState<JournalDecision[]>(() => loadJournalEntries());
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [reviewingId, setReviewingId] = useState<string | null>(null);
  const [historyOpenId, setHistoryOpenId] = useState<string | null>(null);
  const [exported, setExported] = useState(false);

  // Filters
  const [query, setQuery] = useState('');
  const [outcomeFilter, setOutcomeFilter] = useState<DecisionOutcomeType | 'all'>('all');
  const [reviewFilter, setReviewFilter] = useState<'all' | 'due-soon' | 'overdue' | 'pending'>('all');

  // New decision form state
  const [title, setTitle] = useState('');
  const [ideaLabel, setIdeaLabel] = useState('');
  const [originalAssumption, setOriginalAssumption] = useState('');
  const [evidenceAtTime, setEvidenceAtTime] = useState('');
  const [whatChanged, setWhatChanged] = useState('');
  const [decisionMade, setDecisionMade] = useState<DecisionOutcomeType>('pending');
  const [reason, setReason] = useState('');
  const [nextReviewDate, setNextReviewDate] = useState(() => addDaysFromToday(14));

  // Inline review / update form state
  const [revWhatChanged, setRevWhatChanged] = useState('');
  const [revEvidenceAdded, setRevEvidenceAdded] = useState('');
  const [revDecision, setRevDecision] = useState<DecisionOutcomeType>('narrow');
  const [revReason, setRevReason] = useState('');
  const [revNextDate, setRevNextDate] = useState(() => addDaysFromToday(21));

  const [saveState, setSaveState] = useState<{ ok: boolean; savedAtIso: string; error?: string }>({
    ok: true,
    savedAtIso: new Date().toISOString(),
  });

  useEffect(() => {
    setSaveState(saveJournalEntriesSafe(entries));
  }, [entries]);

  const summary = useMemo(() => summarizeJournal(entries), [entries]);
  const filtered = useMemo(
    () => filterJournalEntries(entries, { query, outcome: outcomeFilter, reviewFilter }),
    [entries, query, outcomeFilter, reviewFilter]
  );

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !originalAssumption.trim() || !reason.trim()) return;
    const created = createJournalDecision({
      title,
      ideaLabel,
      originalAssumption,
      evidenceAtTime,
      whatChanged,
      decisionMade,
      reason,
      nextReviewDate,
    });
    setEntries((prev) => [created, ...prev]);
    setTitle('');
    setIdeaLabel('');
    setOriginalAssumption('');
    setEvidenceAtTime('');
    setWhatChanged('');
    setDecisionMade('pending');
    setReason('');
    setNextReviewDate(addDaysFromToday(14));
    setShowCreateForm(false);
  };

  const openReviewForm = (entry: JournalDecision) => {
    if (reviewingId === entry.id) {
      setReviewingId(null);
      return;
    }
    setReviewingId(entry.id);
    setRevWhatChanged('');
    setRevEvidenceAdded('');
    setRevDecision(entry.decisionMade);
    setRevReason('');
    setRevNextDate(addDaysFromToday(21));
  };

  const handleSaveReview = (e: React.FormEvent, entryId: string) => {
    e.preventDefault();
    if (!revWhatChanged.trim() || !revReason.trim()) return;
    setEntries((prev) =>
      prev.map((entry) =>
        entry.id === entryId
          ? appendDecisionReview(entry, {
              whatChanged: revWhatChanged,
              evidenceAdded: revEvidenceAdded,
              decisionMade: revDecision,
              reason: revReason,
              nextReviewDate: revNextDate,
            })
          : entry
      )
    );
    setReviewingId(null);
    setHistoryOpenId(entryId);
  };

  const handleDelete = (id: string) => {
    setEntries((prev) => prev.filter((e) => e.id !== id));
    if (reviewingId === id) setReviewingId(null);
    if (historyOpenId === id) setHistoryOpenId(null);
  };

  const handleExport = () => {
    const md = exportDecisionJournalMarkdown(entries);
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `meridian-decision-journal-${new Date().toISOString().slice(0, 10)}.md`;
    a.click();
    URL.revokeObjectURL(url);
    setExported(true);
    window.setTimeout(() => setExported(false), 2000);
  };

  return (
    <div className="space-y-5">
      {/* Top summary & actions */}
      <div className="rounded-xl border border-[#DCE2DC] bg-white p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs font-mono text-[#43504C]">
            <span>
              <strong className="text-[#172321]">{summary.total}</strong>{' '}
              {summary.total === 1 ? 'decision' : 'decisions'}
            </span>
            <span>
              <strong className="text-[#364440]">{summary.pending}</strong> pending
            </span>
            {summary.dueSoonReview > 0 && (
              <span className="text-[#8A562B]">
                <strong>{summary.dueSoonReview}</strong> review due soon
              </span>
            )}
            {summary.overdueReview > 0 && (
              <span className="inline-flex items-center gap-1 text-red-700 font-semibold">
                <AlertTriangle className="w-3.5 h-3.5" />
                {summary.overdueReview} overdue review
              </span>
            )}
            <span>
              <strong className="text-[#172321]">{summary.revisionsTotal}</strong>{' '}
              {summary.revisionsTotal === 1 ? 'snapshot' : 'snapshots'}
            </span>
            <span
              className={saveState.ok ? 'text-[#68736F]' : 'text-red-700 font-semibold'}
            >
              {saveState.ok
                ? `Saved ${formatSaveClock(saveState.savedAtIso)}`
                : saveState.error || 'Save failed'}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleExport}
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
            <button
              type="button"
              onClick={() => setShowCreateForm((v) => !v)}
              className="h-9 px-3.5 rounded-lg bg-[#24786A] hover:bg-[#1C6055] text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              Log decision
            </button>
          </div>
        </div>

        {/* Create Decision Form */}
        {showCreateForm && (
          <form
            onSubmit={handleCreate}
            className="rounded-lg border border-[#DCE2DC] bg-[#F2F3ED] p-4 space-y-3"
          >
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
              <div className="sm:col-span-6 space-y-1">
                <label htmlFor="dj-title" className="block text-[11px] font-medium text-[#364440]">
                  Decision title
                </label>
                <input
                  id="dj-title"
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Target mid-market clinics before enterprise hospitals"
                  className="w-full h-9 px-3 rounded-lg border border-[#C6CFC7] bg-white text-xs text-[#172321]"
                />
              </div>
              <div className="sm:col-span-3 space-y-1">
                <label htmlFor="dj-idea" className="block text-[11px] font-medium text-[#364440]">
                  Idea / project
                </label>
                <input
                  id="dj-idea"
                  type="text"
                  value={ideaLabel}
                  onChange={(e) => setIdeaLabel(e.target.value)}
                  placeholder="Optional link label"
                  className="w-full h-9 px-3 rounded-lg border border-[#C6CFC7] bg-white text-xs text-[#172321]"
                />
              </div>
              <div className="sm:col-span-3 space-y-1">
                <label htmlFor="dj-review-date" className="block text-[11px] font-medium text-[#364440]">
                  Next review date
                </label>
                <input
                  id="dj-review-date"
                  type="date"
                  required
                  value={nextReviewDate}
                  onChange={(e) => setNextReviewDate(e.target.value)}
                  className="w-full h-9 px-2.5 rounded-lg border border-[#C6CFC7] bg-white text-xs font-mono text-[#172321]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label htmlFor="dj-assumption" className="block text-[11px] font-medium text-[#364440]">
                  Original assumption (preserved permanently)
                </label>
                <textarea
                  id="dj-assumption"
                  required
                  rows={2}
                  value={originalAssumption}
                  onChange={(e) => setOriginalAssumption(e.target.value)}
                  placeholder="What did you believe before testing?"
                  className="w-full p-2.5 rounded-lg border border-[#C6CFC7] bg-white text-xs text-[#172321]"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="dj-evidence" className="block text-[11px] font-medium text-[#364440]">
                  Evidence available at the time
                </label>
                <textarea
                  id="dj-evidence"
                  rows={2}
                  value={evidenceAtTime}
                  onChange={(e) => setEvidenceAtTime(e.target.value)}
                  placeholder="Calls, data, sources, or absence of evidence right now..."
                  className="w-full p-2.5 rounded-lg border border-[#C6CFC7] bg-white text-xs text-[#172321]"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="dj-changed" className="block text-[11px] font-medium text-[#364440]">
                  What changed
                </label>
                <textarea
                  id="dj-changed"
                  rows={2}
                  value={whatChanged}
                  onChange={(e) => setWhatChanged(e.target.value)}
                  placeholder="New signal, contradiction, or test outcome (optional on day 1)"
                  className="w-full p-2.5 rounded-lg border border-[#C6CFC7] bg-white text-xs text-[#172321]"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="dj-reason" className="block text-[11px] font-medium text-[#364440]">
                  Reason for this decision
                </label>
                <textarea
                  id="dj-reason"
                  required
                  rows={2}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Why this path instead of the alternatives?"
                  className="w-full p-2.5 rounded-lg border border-[#C6CFC7] bg-white text-xs text-[#172321]"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex items-center gap-2">
                <label htmlFor="dj-outcome" className="text-[11px] font-medium text-[#364440]">
                  Decision made:
                </label>
                <select
                  id="dj-outcome"
                  value={decisionMade}
                  onChange={(e) => setDecisionMade(e.target.value as DecisionOutcomeType)}
                  className="h-9 px-2.5 rounded-lg border border-[#C6CFC7] bg-white text-xs font-medium text-[#172321]"
                >
                  {DECISION_OUTCOME_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {DECISION_OUTCOME_META[opt].label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  className="h-9 px-4 rounded-lg bg-[#172321] hover:bg-[#172321] text-white text-xs font-semibold"
                >
                  Save decision
                </button>
                <button
                  type="button"
                  onClick={() => setShowCreateForm(false)}
                  className="h-9 px-3 rounded-lg border border-[#C6CFC7] bg-white text-xs font-medium text-[#43504C]"
                >
                  Cancel
                </button>
              </div>
            </div>
          </form>
        )}

        {/* Filter bar */}
        <div className="flex flex-col sm:flex-row gap-2.5 pt-3 border-t border-[#EAECE5]">
          <div className="relative flex-1">
            <Search className="w-3.5 h-3.5 text-[#9CA3AF] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search assumptions, evidence, reasons, or ideas..."
              className="w-full h-9 pl-8 pr-3 rounded-lg border border-[#DCE2DC] bg-[#F2F3ED] text-xs text-[#172321]"
            />
          </div>
          <select
            aria-label="Filter by decision outcome"
            value={outcomeFilter}
            onChange={(e) => setOutcomeFilter(e.target.value as DecisionOutcomeType | 'all')}
            className="h-9 px-3 rounded-lg border border-[#DCE2DC] bg-[#F2F3ED] text-xs font-medium text-[#364440]"
          >
            <option value="all">All decisions</option>
            {DECISION_OUTCOME_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {DECISION_OUTCOME_META[opt].label}
              </option>
            ))}
          </select>
          <select
            aria-label="Filter by review date"
            value={reviewFilter}
            onChange={(e) =>
              setReviewFilter(e.target.value as 'all' | 'due-soon' | 'overdue' | 'pending')
            }
            className="h-9 px-3 rounded-lg border border-[#DCE2DC] bg-[#F2F3ED] text-xs font-medium text-[#364440]"
          >
            <option value="all">All review dates</option>
            <option value="due-soon">Due within 7 days / overdue</option>
            <option value="overdue">Overdue reviews</option>
            <option value="pending">Pending evidence</option>
          </select>
        </div>
      </div>

      {/* Decision entries */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-[#DCE2DC] bg-white p-10 text-center space-y-2">
          <p className="text-sm font-medium text-[#172321]">No matching decisions</p>
          <p className="text-xs text-[#68736F]">
            Adjust your filters or click <strong>Log decision</strong> to preserve a new decision record.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((entry) => {
            const dueState = getReviewDueState(entry.nextReviewDate, entry.decisionMade);
            const isReviewing = reviewingId === entry.id;
            const isHistoryOpen = historyOpenId === entry.id;

            return (
              <article
                key={entry.id}
                className="rounded-xl border border-[#DCE2DC] bg-white p-5 sm:p-6 space-y-4"
              >
                {/* Header */}
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#EAECE5] pb-3.5">
                  <div className="space-y-1 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-[#68736F]">
                      <span>{entry.ideaLabel || 'General'}</span>
                      <span>·</span>
                      <span>Logged {entry.createdDate}</span>
                      {entry.isExample && (
                        <>
                          <span>·</span>
                          <span className="text-[#9CA3AF]">Example entry</span>
                        </>
                      )}
                    </div>
                    <h2 className="text-base sm:text-lg font-semibold tracking-tight text-[#172321] leading-snug">
                      {entry.title}
                    </h2>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <span
                      className={`px-2.5 py-1 rounded-md border text-[11px] font-semibold ${DECISION_OUTCOME_META[entry.decisionMade].className}`}
                    >
                      {DECISION_OUTCOME_META[entry.decisionMade].label}
                    </span>
                    <button
                      type="button"
                      aria-label={`Delete decision ${entry.title}`}
                      onClick={() => handleDelete(entry.id)}
                      className="p-1.5 rounded-md text-[#68736F] hover:text-red-600 hover:bg-red-50 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* All 6 preserved decision fields */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                  <div className="rounded-lg border border-[#DCE2DC] bg-[#F2F3ED] p-3.5 space-y-1">
                    <div className="flex items-center gap-1 text-[11px] font-semibold text-[#364440]">
                      <Lock className="w-3 h-3 text-[#68736F]" />
                      <span>Original assumption</span>
                    </div>
                    <p className="text-[#172321] leading-relaxed">{entry.originalAssumption}</p>
                  </div>

                  <div className="rounded-lg border border-[#DCE2DC] bg-[#F2F3ED] p-3.5 space-y-1">
                    <div className="text-[11px] font-semibold text-[#364440]">
                      Evidence available at the time
                    </div>
                    <p className="text-[#172321] leading-relaxed whitespace-pre-line">
                      {entry.evidenceAtTime || 'No evidence recorded yet.'}
                    </p>
                  </div>

                  <div className="rounded-lg border border-[#DCE2DC] bg-[#F2F3ED] p-3.5 space-y-1">
                    <div className="text-[11px] font-semibold text-[#364440]">What changed</div>
                    <p className="text-[#172321] leading-relaxed">{entry.whatChanged}</p>
                  </div>

                  <div className="rounded-lg border border-[#DCE2DC] bg-white p-3.5 space-y-1">
                    <div className="text-[11px] font-semibold text-[#364440]">Decision made</div>
                    <p className="text-sm font-semibold text-[#172321]">
                      {DECISION_OUTCOME_META[entry.decisionMade].label}
                    </p>
                  </div>

                  <div className="rounded-lg border border-[#DCE2DC] bg-white p-3.5 space-y-1">
                    <div className="text-[11px] font-semibold text-[#364440]">
                      Reason for that decision
                    </div>
                    <p className="text-[#172321] leading-relaxed">{entry.reason}</p>
                  </div>

                  <div className="rounded-lg border border-[#DCE2DC] bg-white p-3.5 space-y-1">
                    <div className="text-[11px] font-semibold text-[#364440]">Next review date</div>
                    <div className="flex items-center gap-1.5 font-mono text-sm font-semibold text-[#172321]">
                      <Calendar className="w-3.5 h-3.5 text-[#68736F]" />
                      <span>{entry.nextReviewDate || 'Unscheduled'}</span>
                    </div>
                    {dueState === 'overdue' && (
                      <div className="text-[10px] font-semibold text-red-600">Review overdue</div>
                    )}
                    {dueState === 'due-soon' && (
                      <div className="text-[10px] font-medium text-[#8A562B]">Due within 7 days</div>
                    )}
                    {dueState === 'closed' && (
                      <div className="text-[10px] text-[#68736F]">Closed decision</div>
                    )}
                  </div>
                </div>

                {/* Actions row */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#EAECE5]">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openReviewForm(entry)}
                      className="h-8 px-3 rounded-md border border-[#172321] bg-[#172321] hover:bg-[#172321] text-white text-[11px] font-semibold transition-colors"
                    >
                      {isReviewing ? 'Close review' : 'Log review / update'}
                    </button>

                    {entry.revisions.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setHistoryOpenId(isHistoryOpen ? null : entry.id)}
                        className="h-8 px-3 rounded-md border border-[#C6CFC7] bg-white hover:bg-[#EAECE5] text-[11px] font-medium text-[#172321] inline-flex items-center gap-1.5 transition-colors"
                      >
                        <History className="w-3.5 h-3.5 text-[#68736F]" />
                        Earlier snapshots ({entry.revisions.length})
                        {isHistoryOpen ? (
                          <ChevronUp className="w-3 h-3" />
                        ) : (
                          <ChevronDown className="w-3 h-3" />
                        )}
                      </button>
                    )}
                  </div>
                  <span className="text-[10px] font-mono text-[#68736F]">
                    Original assumption locked · saved locally
                  </span>
                </div>

                {/* Inline Review / Update Form */}
                {isReviewing && (
                  <form
                    onSubmit={(e) => handleSaveReview(e, entry.id)}
                    className="rounded-lg border border-[#F5D0A9] bg-[#FFFBEB] p-4 space-y-3"
                  >
                    <p className="text-[11px] font-medium text-[#92400E]">
                      Saves the current decision as an immutable snapshot before recording this update. Your original assumption stays untouched.
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <label className="block text-[11px] font-medium text-[#364440]">
                          What changed?
                        </label>
                        <textarea
                          required
                          rows={2}
                          value={revWhatChanged}
                          onChange={(e) => setRevWhatChanged(e.target.value)}
                          placeholder="What shifted since the last review?"
                          className="w-full p-2 rounded-md border border-[#C6CFC7] bg-white text-xs text-[#172321]"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="block text-[11px] font-medium text-[#364440]">
                          New evidence learned (optional)
                        </label>
                        <textarea
                          rows={2}
                          value={revEvidenceAdded}
                          onChange={(e) => setRevEvidenceAdded(e.target.value)}
                          placeholder="Experiment outcomes, interview count, signed pilots..."
                          className="w-full p-2 rounded-md border border-[#C6CFC7] bg-white text-xs text-[#172321]"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                      <div className="sm:col-span-5 space-y-1">
                        <label className="block text-[11px] font-medium text-[#364440]">
                          Reason for updated decision
                        </label>
                        <input
                          type="text"
                          required
                          value={revReason}
                          onChange={(e) => setRevReason(e.target.value)}
                          placeholder="Why update (or hold) this decision now?"
                          className="w-full h-9 px-2.5 rounded-md border border-[#C6CFC7] bg-white text-xs text-[#172321]"
                        />
                      </div>
                      <div className="sm:col-span-3 space-y-1">
                        <label className="block text-[11px] font-medium text-[#364440]">
                          Updated decision
                        </label>
                        <select
                          value={revDecision}
                          onChange={(e) => setRevDecision(e.target.value as DecisionOutcomeType)}
                          className="w-full h-9 px-2 rounded-md border border-[#C6CFC7] bg-white text-xs font-medium text-[#172321]"
                        >
                          {DECISION_OUTCOME_OPTIONS.map((opt) => (
                            <option key={opt} value={opt}>
                              {DECISION_OUTCOME_META[opt].label}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="sm:col-span-2 space-y-1">
                        <label className="block text-[11px] font-medium text-[#364440]">
                          Next review
                        </label>
                        <input
                          type="date"
                          value={revNextDate}
                          onChange={(e) => setRevNextDate(e.target.value)}
                          className="w-full h-9 px-2 rounded-md border border-[#C6CFC7] bg-white text-xs font-mono text-[#172321]"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <button
                          type="submit"
                          className="w-full h-9 px-3 rounded-md bg-[#24786A] hover:bg-[#1C6055] text-white text-xs font-semibold"
                        >
                          Record review
                        </button>
                      </div>
                    </div>
                  </form>
                )}

                {/* Immutable earlier snapshot trail */}
                {isHistoryOpen && entry.revisions.length > 0 && (
                  <div className="rounded-lg border border-[#DCE2DC] bg-[#F2F3ED] p-4 space-y-2.5">
                    <div className="text-[11px] font-semibold text-[#364440]">
                      Decision history (earlier snapshots)
                    </div>
                    <ol className="space-y-2">
                      {entry.revisions.map((rev) => (
                        <li
                          key={rev.id}
                          className="rounded-md border border-[#DCE2DC] bg-white p-3 text-xs space-y-1"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-mono text-[11px] text-[#68736F]">{rev.date}</span>
                            <span
                              className={`px-2 py-0.5 rounded border text-[10px] font-semibold ${DECISION_OUTCOME_META[rev.decisionMade].className}`}
                            >
                              {DECISION_OUTCOME_META[rev.decisionMade].shortLabel}
                            </span>
                          </div>
                          <p className="text-[#172321]">
                            <strong>Reason:</strong> {rev.reason}
                          </p>
                          <p className="text-[#43504C]">
                            <strong>What changed:</strong> {rev.whatChanged}
                          </p>
                          {rev.nextReviewDate && (
                            <p className="text-[11px] font-mono text-[#68736F]">
                              Review scheduled: {rev.nextReviewDate}
                            </p>
                          )}
                        </li>
                      ))}
                    </ol>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
