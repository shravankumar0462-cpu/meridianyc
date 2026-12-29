import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Calendar,
  Check,
  ChevronDown,
  ChevronUp,
  Download,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import {
  EXPERIMENT_RESULT_META,
  EXPERIMENT_STATUS_META,
  TRACKED_RESULT_OPTIONS,
  TRACKED_STATUS_OPTIONS,
  addDaysIso,
  createExperiment,
  exportExperimentsCsv,
  filterExperiments,
  getDueState,
  loadTrackedExperiments,
  markExperimentOutcome,
  saveTrackedExperimentsSafe,
  summarizeExperiments,
  type TrackedExperiment,
  type TrackedExperimentResult,
  type TrackedExperimentStatus,
} from '../utils/experimentTracker';
import {
  createJournalDecision,
  loadJournalEntries,
  saveJournalEntriesSafe,
} from '../utils/decisionJournal';
import { formatSaveClock } from '../utils/workspaceBackup';

export function ExperimentTrackerView() {
  const [items, setItems] = useState<TrackedExperiment[]>(() => loadTrackedExperiments());
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [showCreateForm, setShowCreateForm] = useState(false);

  const [newTitle, setNewTitle] = useState('');
  const [newIdea, setNewIdea] = useState('');
  const [newHypothesis, setNewHypothesis] = useState('');
  const [newDueDate, setNewDueDate] = useState(() => addDaysIso(new Date().toISOString(), 7));
  const [newStatus, setNewStatus] = useState<TrackedExperimentStatus>('planned');

  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<TrackedExperimentStatus | 'all'>('all');
  const [dueFilter, setDueFilter] = useState<'all' | 'overdue' | 'due-soon'>('all');
  const [exported, setExported] = useState(false);
  const [loggedDecisionIds, setLoggedDecisionIds] = useState<Record<string, boolean>>({});
  const [saveState, setSaveState] = useState<{ ok: boolean; savedAtIso: string; error?: string }>({
    ok: true,
    savedAtIso: new Date().toISOString(),
  });

  useEffect(() => {
    setSaveState(saveTrackedExperimentsSafe(items));
  }, [items]);

  const handleLogDecision = (item: TrackedExperiment) => {
    const existing = loadJournalEntries();
    const outcome =
      item.result === 'validated'
        ? 'go'
        : item.result === 'invalidated'
        ? 'stop'
        : 'pending';
    const evidenceLines = [
      item.resultSummary.trim() && `Result summary: ${item.resultSummary.trim()}`,
      item.observations.trim() && `Observations: ${item.observations.trim()}`,
    ]
      .filter(Boolean)
      .join('\n');
    const created = createJournalDecision({
      title: `Outcome: ${item.title}`,
      ideaLabel: item.ideaLabel,
      originalAssumption: item.hypothesis || item.title,
      evidenceAtTime: evidenceLines || 'Experiment completed — add supporting observations.',
      whatChanged: item.resultSummary || 'Experiment result recorded.',
      decisionMade: outcome,
      reason:
        item.resultSummary ||
        'Recorded from Experiment tracker to preserve full reasoning history.',
      nextReviewDate: addDaysIso(new Date().toISOString(), 14),
    });
    const res = saveJournalEntriesSafe([created, ...existing]);
    if (res.ok) {
      setLoggedDecisionIds((prev) => ({ ...prev, [item.id]: true }));
      setSaveState(res);
    } else {
      setSaveState(res);
    }
  };

  const summary = useMemo(() => summarizeExperiments(items), [items]);
  const filtered = useMemo(
    () => filterExperiments(items, { query, status: statusFilter, dueFilter }),
    [items, query, statusFilter, dueFilter]
  );

  const updateItem = (id: string, updater: (item: TrackedExperiment) => TrackedExperiment) => {
    setItems((prev) =>
      prev.map((item) =>
        item.id === id
          ? { ...updater(item), updatedAtIso: new Date().toISOString() }
          : item
      )
    );
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const created = createExperiment({
      title: newTitle,
      ideaLabel: newIdea,
      hypothesis: newHypothesis,
      dueDate: newDueDate,
      status: newStatus,
    });
    setItems((prev) => [created, ...prev]);
    setExpandedId(created.id);
    setNewTitle('');
    setNewIdea('');
    setNewHypothesis('');
    setNewDueDate(addDaysIso(new Date().toISOString(), 7));
    setNewStatus('planned');
    setShowCreateForm(false);
  };

  const handleDelete = (id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
    if (expandedId === id) setExpandedId(null);
  };

  const handleAppendDatedNote = (id: string) => {
    const today = new Date().toISOString().slice(0, 10);
    updateItem(id, (item) => ({
      ...item,
      observations: item.observations.trim()
        ? `${item.observations.trim()}\n[${today}] `
        : `[${today}] `,
    }));
  };

  const handleExportCsv = () => {
    const csv = exportExperimentsCsv(items);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `meridian-experiments-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    setExported(true);
    window.setTimeout(() => setExported(false), 2000);
  };

  return (
    <div className="space-y-5">
      {/* Summary & Primary Action Bar */}
      <div className="rounded-xl border border-[#DCE2DC] bg-white p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs font-mono text-[#43504C]">
            <span>
              <strong className="text-[#172321]">{summary.total}</strong> tests
            </span>
            <span>
              <strong className="text-[#8A562B]">{summary.inProgress}</strong> in progress
            </span>
            <span>
              <strong className="text-sky-700">{summary.planned}</strong> planned
            </span>
            <span>
              <strong className="text-emerald-700">{summary.completed}</strong> completed
            </span>
            {summary.overdue > 0 && (
              <span className="inline-flex items-center gap-1 text-red-700 font-semibold">
                <AlertTriangle className="w-3.5 h-3.5" />
                {summary.overdue} overdue
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleExportCsv}
              className="h-9 px-3 rounded-lg border border-[#C6CFC7] bg-white hover:bg-[#EAECE5] text-xs font-medium text-[#172321] inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
            >
              {exported ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-700" />
                  Exported CSV
                </>
              ) : (
                <>
                  <Download className="w-3.5 h-3.5" />
                  Export CSV
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => setShowCreateForm((v) => !v)}
              className="h-9 px-3.5 rounded-lg bg-[#24786A] hover:bg-[#1C6055] text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              Create test
            </button>
          </div>
        </div>

        {/* Create Test Form */}
        {showCreateForm && (
          <form
            onSubmit={handleCreate}
            className="rounded-lg border border-[#DCE2DC] bg-[#F2F3ED] p-4 space-y-3"
          >
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
              <div className="sm:col-span-5 space-y-1">
                <label htmlFor="new-exp-title" className="block text-[11px] font-medium text-[#364440]">
                  Experiment name
                </label>
                <input
                  id="new-exp-title"
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="e.g. Run 5 pricing-anchor calls"
                  className="w-full h-9 px-3 rounded-lg border border-[#C6CFC7] bg-white text-xs text-[#172321] focus:outline-none focus:ring-2 focus:ring-[#24786A]/30"
                />
              </div>
              <div className="sm:col-span-3 space-y-1">
                <label htmlFor="new-exp-idea" className="block text-[11px] font-medium text-[#364440]">
                  Idea / project (optional)
                </label>
                <input
                  id="new-exp-idea"
                  type="text"
                  value={newIdea}
                  onChange={(e) => setNewIdea(e.target.value)}
                  placeholder="e.g. Collaborative AI Workspaces"
                  className="w-full h-9 px-3 rounded-lg border border-[#C6CFC7] bg-white text-xs text-[#172321]"
                />
              </div>
              <div className="sm:col-span-2 space-y-1">
                <label htmlFor="new-exp-status" className="block text-[11px] font-medium text-[#364440]">
                  Status
                </label>
                <select
                  id="new-exp-status"
                  value={newStatus}
                  onChange={(e) => setNewStatus(e.target.value as TrackedExperimentStatus)}
                  className="w-full h-9 px-2 rounded-lg border border-[#C6CFC7] bg-white text-xs text-[#172321]"
                >
                  {TRACKED_STATUS_OPTIONS.map((st) => (
                    <option key={st} value={st}>
                      {EXPERIMENT_STATUS_META[st].label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2 space-y-1">
                <label htmlFor="new-exp-due" className="block text-[11px] font-medium text-[#364440]">
                  Due date
                </label>
                <input
                  id="new-exp-due"
                  type="date"
                  value={newDueDate}
                  onChange={(e) => setNewDueDate(e.target.value)}
                  className="w-full h-9 px-2 rounded-lg border border-[#C6CFC7] bg-white text-xs font-mono text-[#172321]"
                />
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-end gap-3">
              <div className="flex-1 space-y-1">
                <label htmlFor="new-exp-hyp" className="block text-[11px] font-medium text-[#364440]">
                  Hypothesis / success threshold
                </label>
                <input
                  id="new-exp-hyp"
                  type="text"
                  value={newHypothesis}
                  onChange={(e) => setNewHypothesis(e.target.value)}
                  placeholder="What result proves or disproves this assumption?"
                  className="w-full h-9 px-3 rounded-lg border border-[#C6CFC7] bg-white text-xs text-[#172321]"
                />
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  className="h-9 px-4 rounded-lg bg-[#172321] hover:bg-[#172321] text-white text-xs font-semibold whitespace-nowrap"
                >
                  Save test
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
              placeholder="Search experiments, ideas, or observations..."
              className="w-full h-9 pl-8 pr-3 rounded-lg border border-[#DCE2DC] bg-[#F2F3ED] text-xs text-[#172321] focus:outline-none focus:ring-2 focus:ring-[#24786A]/30"
            />
          </div>
          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as TrackedExperimentStatus | 'all')}
            className="h-9 px-3 rounded-lg border border-[#DCE2DC] bg-[#F2F3ED] text-xs font-medium text-[#364440]"
          >
            <option value="all">All statuses</option>
            {TRACKED_STATUS_OPTIONS.map((st) => (
              <option key={st} value={st}>
                {EXPERIMENT_STATUS_META[st].label}
              </option>
            ))}
          </select>
          <select
            aria-label="Filter by due date"
            value={dueFilter}
            onChange={(e) => setDueFilter(e.target.value as 'all' | 'overdue' | 'due-soon')}
            className="h-9 px-3 rounded-lg border border-[#DCE2DC] bg-[#F2F3ED] text-xs font-medium text-[#364440]"
          >
            <option value="all">All due dates</option>
            <option value="due-soon">Due in 7 days / overdue</option>
            <option value="overdue">Overdue only</option>
          </select>
        </div>
      </div>

      {/* Experiments Table (Desktop) / Stacked Cards (Mobile) */}
      <div className="rounded-xl border border-[#DCE2DC] bg-white overflow-hidden">
        {/* Desktop Header */}
        <div className="hidden lg:grid grid-cols-12 gap-3 px-5 py-3 bg-[#F2F3ED] border-b border-[#DCE2DC] text-[11px] font-semibold text-[#68736F] uppercase tracking-wider">
          <div className="col-span-4">Experiment</div>
          <div className="col-span-2">Status</div>
          <div className="col-span-2">Due date</div>
          <div className="col-span-2">Result</div>
          <div className="col-span-2 text-right">Notes &amp; actions</div>
        </div>

        {filtered.length === 0 ? (
          <div className="px-5 py-12 text-center space-y-2">
            <p className="text-sm font-medium text-[#172321]">No experiments match these filters</p>
            <p className="text-xs text-[#68736F]">
              Clear your filters or click <strong>Create test</strong> to add a new validation experiment.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#EAECE5]">
            {filtered.map((item) => {
              const isOpen = expandedId === item.id;
              const dueState = getDueState(item.dueDate, item.status);
              const obsCount = item.observations.trim()
                ? item.observations.trim().split('\n').length
                : 0;

              return (
                <div key={item.id} className={isOpen ? 'bg-[#FFFCFA]' : 'bg-white'}>
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 px-4 sm:px-5 py-4 items-center">
                    {/* Experiment title & idea */}
                    <div className="lg:col-span-4 min-w-0 space-y-0.5">
                      <button
                        type="button"
                        onClick={() => setExpandedId(isOpen ? null : item.id)}
                        className="text-sm font-semibold text-[#172321] hover:text-[#24786A] text-left transition-colors"
                      >
                        {item.title}
                      </button>
                      <div className="text-[11px] text-[#68736F] flex flex-wrap items-center gap-x-2">
                        {item.ideaLabel && <span>{item.ideaLabel}</span>}
                        {obsCount > 0 && (
                          <span className="font-mono text-[#43504C]">
                            · {obsCount} note{obsCount === 1 ? '' : 's'}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Status inline select */}
                    <div className="lg:col-span-2">
                      <label className="lg:hidden block text-[10px] font-medium text-[#68736F] mb-1">
                        Status
                      </label>
                      <select
                        aria-label={`Status for ${item.title}`}
                        value={item.status}
                        onChange={(e) => {
                          const nextStatus = e.target.value as TrackedExperimentStatus;
                          updateItem(item.id, (curr) => ({
                            ...curr,
                            status: nextStatus,
                          }));
                        }}
                        className={`w-full h-8 px-2 rounded-md border text-[11px] font-medium focus:outline-none focus:ring-2 focus:ring-[#24786A]/30 ${EXPERIMENT_STATUS_META[item.status].className}`}
                      >
                        {TRACKED_STATUS_OPTIONS.map((st) => (
                          <option key={st} value={st}>
                            {EXPERIMENT_STATUS_META[st].label}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Due date inline picker */}
                    <div className="lg:col-span-2 space-y-0.5">
                      <label className="lg:hidden block text-[10px] font-medium text-[#68736F] mb-1">
                        Due date
                      </label>
                      <div className="relative flex items-center">
                        <Calendar className="w-3 h-3 text-[#9CA3AF] absolute left-2 pointer-events-none" />
                        <input
                          type="date"
                          aria-label={`Due date for ${item.title}`}
                          value={item.dueDate}
                          onChange={(e) =>
                            updateItem(item.id, (curr) => ({ ...curr, dueDate: e.target.value }))
                          }
                          className={`w-full h-8 pl-6 pr-1.5 rounded-md border text-[11px] font-mono bg-white text-[#172321] focus:outline-none focus:ring-2 focus:ring-[#24786A]/30 ${
                            dueState === 'overdue'
                              ? 'border-red-300 text-red-700'
                              : dueState === 'due-soon'
                                ? 'border-amber-300'
                                : 'border-[#C6CFC7]'
                          }`}
                        />
                      </div>
                      {dueState === 'overdue' && (
                        <div className="text-[10px] font-medium text-red-600">Overdue</div>
                      )}
                      {dueState === 'due-soon' && (
                        <div className="text-[10px] font-medium text-[#8A562B]">Due within 7 days</div>
                      )}
                    </div>

                    {/* Result inline select */}
                    <div className="lg:col-span-2 space-y-0.5">
                      <label className="lg:hidden block text-[10px] font-medium text-[#68736F] mb-1">
                        Result
                      </label>
                      <select
                        aria-label={`Result for ${item.title}`}
                        value={item.result}
                        onChange={(e) => {
                          const nextResult = e.target.value as TrackedExperimentResult;
                          updateItem(item.id, (curr) => ({
                            ...curr,
                            result: nextResult,
                            resultSummary: EXPERIMENT_RESULT_META[nextResult].label,
                            status:
                              nextResult === 'validated' ||
                              nextResult === 'invalidated' ||
                              nextResult === 'inconclusive'
                                ? 'completed'
                                : curr.status,
                          }));
                        }}
                        className={`w-full h-8 px-2 rounded-md border border-[#C6CFC7] bg-white text-[11px] focus:outline-none focus:ring-2 focus:ring-[#24786A]/30 ${EXPERIMENT_RESULT_META[item.result].className}`}
                      >
                        {TRACKED_RESULT_OPTIONS.map((res) => (
                          <option key={res} value={res}>
                            {EXPERIMENT_RESULT_META[res].label}
                          </option>
                        ))}
                      </select>
                      {item.resultSummary &&
                        item.resultSummary !== EXPERIMENT_RESULT_META[item.result].label && (
                          <div className="text-[10px] text-[#43504C] truncate">
                            {item.resultSummary}
                          </div>
                        )}
                    </div>

                    {/* Expand / Delete */}
                    <div className="lg:col-span-2 flex items-center lg:justify-end gap-1.5">
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        onClick={() => setExpandedId(isOpen ? null : item.id)}
                        className="h-8 px-2.5 rounded-md border border-[#C6CFC7] bg-white hover:bg-[#EAECE5] text-[11px] font-medium text-[#172321] inline-flex items-center gap-1 whitespace-nowrap"
                      >
                        {isOpen ? 'Hide notes' : 'Observations'}
                        {isOpen ? (
                          <ChevronUp className="w-3.5 h-3.5" />
                        ) : (
                          <ChevronDown className="w-3.5 h-3.5" />
                        )}
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete ${item.title}`}
                        onClick={() => handleDelete(item.id)}
                        className="p-1.5 rounded-md text-[#68736F] hover:text-red-600 hover:bg-red-50 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Expanded Observations & Mark Result panel */}
                  {isOpen && (
                    <div className="px-4 sm:px-5 pb-5 pt-1 border-t border-[#F3E5D8] space-y-4">
                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-3">
                        <div className="space-y-1">
                          <label className="block text-[11px] font-medium text-[#364440]">
                            Hypothesis / pass threshold
                          </label>
                          <textarea
                            rows={2}
                            value={item.hypothesis}
                            onChange={(e) =>
                              updateItem(item.id, (curr) => ({
                                ...curr,
                                hypothesis: e.target.value,
                              }))
                            }
                            placeholder="What measurable outcome validates or disproves this test?"
                            className="w-full p-2.5 rounded-lg border border-[#C6CFC7] bg-white text-xs text-[#172321] focus:outline-none focus:ring-2 focus:ring-[#24786A]/30"
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="block text-[11px] font-medium text-[#364440]">
                            Result summary (1-line takeaway)
                          </label>
                          <textarea
                            rows={2}
                            value={item.resultSummary}
                            onChange={(e) =>
                              updateItem(item.id, (curr) => ({
                                ...curr,
                                resultSummary: e.target.value,
                              }))
                            }
                            placeholder="e.g. 6/10 confirmed weekly manual pain; 2 agreed to pilot"
                            className="w-full p-2.5 rounded-lg border border-[#C6CFC7] bg-white text-xs text-[#172321] focus:outline-none focus:ring-2 focus:ring-[#24786A]/30"
                          />
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <label className="text-[11px] font-medium text-[#364440]">
                            Observations &amp; field notes
                          </label>
                          <button
                            type="button"
                            onClick={() => handleAppendDatedNote(item.id)}
                            className="text-[11px] font-medium text-[#24786A] hover:text-[#1C6055] transition-colors"
                          >
                            + Add dated note
                          </button>
                        </div>
                        <textarea
                          rows={3}
                          value={item.observations}
                          onChange={(e) =>
                            updateItem(item.id, (curr) => ({
                              ...curr,
                              observations: e.target.value,
                            }))
                          }
                          placeholder="Log interview quotes, conversion numbers, objections, or surprises..."
                          className="w-full p-2.5 rounded-lg border border-[#C6CFC7] bg-white text-xs text-[#172321] leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#24786A]/30"
                        />
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#EAECE5]">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[11px] font-medium text-[#68736F]">Mark result:</span>
                          <button
                            type="button"
                            onClick={() =>
                              updateItem(item.id, (curr) =>
                                markExperimentOutcome(curr, 'validated', curr.resultSummary)
                              )
                            }
                            className="h-8 px-3 rounded-md border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-[11px] font-semibold transition-colors"
                          >
                            Validated
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              updateItem(item.id, (curr) =>
                                markExperimentOutcome(curr, 'invalidated', curr.resultSummary)
                              )
                            }
                            className="h-8 px-3 rounded-md border border-red-200 bg-red-50 hover:bg-red-100 text-red-800 text-[11px] font-semibold transition-colors"
                          >
                            Invalidated
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              updateItem(item.id, (curr) =>
                                markExperimentOutcome(curr, 'inconclusive', curr.resultSummary)
                              )
                            }
                            className="h-8 px-3 rounded-md border border-sky-200 bg-sky-50 hover:bg-sky-100 text-sky-800 text-[11px] font-semibold transition-colors"
                          >
                            Inconclusive
                          </button>
                        </div>
                        <div className="flex flex-wrap items-center gap-3">
                          <button
                            type="button"
                            disabled={Boolean(loggedDecisionIds[item.id])}
                            onClick={() => handleLogDecision(item)}
                            className={`h-8 px-3 rounded-md border text-[11px] font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                              loggedDecisionIds[item.id]
                                ? 'border-emerald-200 bg-emerald-50 text-emerald-800 cursor-default'
                                : 'border-[#C6CFC7] bg-white hover:bg-[#EAF3F0] hover:border-[#24786A] text-[#172321]'
                            }`}
                          >
                            {loggedDecisionIds[item.id] ? (
                              <Check className="w-3 h-3" />
                            ) : (
                              <BookOpen className="w-3 h-3 text-[#24786A]" />
                            )}
                            {loggedDecisionIds[item.id]
                              ? 'Logged in Decision journal'
                              : 'Log in Decision journal'}
                          </button>
                          <span
                            className={`text-[10px] font-mono ${
                              saveState.ok ? 'text-[#68736F]' : 'text-red-700 font-semibold'
                            }`}
                          >
                            {saveState.ok
                              ? `Saved locally · ${formatSaveClock(saveState.savedAtIso)}`
                              : saveState.error || 'Save failed'}
                          </span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
