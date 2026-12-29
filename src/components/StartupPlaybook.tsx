import { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight, Check, Compass, FileText, RotateCcw } from 'lucide-react';
import { ALL_VENTURES } from '../data/ventures';
import { computeStartupMatch } from '../utils/entitlements';
import {
  PLAYBOOK_STORAGE_KEY,
  deduplicateTaskIds,
  downloadFounderProgressReport,
  loadLastMatchInput,
  loadSavedPlaybookIds,
} from '../utils/founderReport';
import {
  STARTUP_PLAYBOOK_STAGES,
  computePlaybookProgress,
  type PlaybookStage,
} from '../utils/playbook';

interface Props {
  onAction: (target: PlaybookStage['actionTarget']) => void;
}

export function StartupPlaybook({ onAction }: Props) {
  const [selectedStageId, setSelectedStageId] = useState<string>(STARTUP_PLAYBOOK_STAGES[0].id);
  const [completedIds, setCompletedIds] = useState<string[]>(() =>
    typeof window === 'undefined' ? [] : loadSavedPlaybookIds()
  );
  const [reportExported, setReportExported] = useState(false);

  const progress = useMemo(() => computePlaybookProgress(completedIds), [completedIds]);
  const activeStage =
    STARTUP_PLAYBOOK_STAGES.find((s) => s.id === selectedStageId) ?? STARTUP_PLAYBOOK_STAGES[0];

  const toggleTask = (taskId: string) => {
    setCompletedIds((prev) => {
      const next = prev.includes(taskId)
        ? prev.filter((id) => id !== taskId)
        : deduplicateTaskIds([...prev, taskId]);
      try {
        window.localStorage.setItem(PLAYBOOK_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  const handleExportReport = () => {
    const savedInput = loadLastMatchInput();
    const match = savedInput ? computeStartupMatch(ALL_VENTURES, savedInput) : null;
    downloadFounderProgressReport({
      match,
      matchInput: savedInput,
      completedTaskIds: completedIds,
    });
    setReportExported(true);
    window.setTimeout(() => setReportExported(false), 2400);
  };

  const resetProgress = () => {
    setCompletedIds([]);
    try {
      window.localStorage.removeItem(PLAYBOOK_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  };

  return (
    <section id="playbook" className="scroll-mt-24 max-w-[1360px] mx-auto px-6 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 text-xs font-mono text-[#24786A]">
            <Compass className="w-3.5 h-3.5" />
            YC-Inspired Operating Guide
          </div>
          <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#172321]">
            Step-by-step guide to building a winning startup
          </h2>
          <p className="text-sm text-[#43504C] max-w-2xl">
            Check off each execution milestone from first customer discovery to automated weekly growth. Progress saves automatically in your browser.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <div className="text-right">
            <div className="text-xs font-mono text-[#68736F]">Checklist Progress</div>
            <div className="text-lg font-mono font-semibold text-[#172321] tabular-nums">
              {progress.completedCount}/{progress.totalCount} · {progress.percent}%
            </div>
          </div>
          <button
            type="button"
            onClick={handleExportReport}
            className="h-9 px-3.5 rounded-lg border border-[#C6CFC7] bg-white hover:bg-[#EAECE5] text-xs font-medium text-[#172321] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            {reportExported ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-700" />
                Report Saved
              </>
            ) : (
              <>
                <FileText className="w-3.5 h-3.5 text-[#24786A]" />
                Share Progress Report
              </>
            )}
          </button>
          {progress.completedCount > 0 && (
            <button
              type="button"
              onClick={resetProgress}
              title="Reset checklist"
              aria-label="Reset playbook checklist"
              className="h-9 w-9 rounded-lg border border-[#DCE2DC] bg-white hover:border-[#C6CFC7] text-[#68736F] hover:text-[#172321] inline-flex items-center justify-center transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Overall progress hairline */}
      <div className="h-1.5 rounded-full bg-[#EAECE5] overflow-hidden">
        <motion.div
          className="h-full bg-[#24786A] rounded-full"
          initial={false}
          animate={{ width: `${progress.percent}%` }}
          transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: 6 interactive stages */}
        <div className="lg:col-span-5 space-y-2">
          {STARTUP_PLAYBOOK_STAGES.map((stage) => {
            const active = stage.id === activeStage.id;
            const stat = progress.stageCompletion[stage.id] ?? { done: 0, total: stage.tasks.length };
            const complete = stat.done === stat.total && stat.total > 0;
            return (
              <button
                key={stage.id}
                type="button"
                onClick={() => setSelectedStageId(stage.id)}
                className={`w-full rounded-xl border p-4 text-left transition-colors flex items-center justify-between gap-3 ${
                  active
                    ? 'border-[#24786A] bg-[#EAF3F0]'
                    : 'border-[#DCE2DC] bg-white hover:border-[#C6CFC7]'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`h-7 w-7 rounded-md font-mono text-xs font-semibold inline-flex items-center justify-center shrink-0 ${
                      complete
                        ? 'bg-emerald-600 text-white'
                        : active
                        ? 'bg-[#24786A] text-white'
                        : 'bg-[#F2F3ED] text-[#43504C]'
                    }`}
                  >
                    {complete ? <Check className="w-3.5 h-3.5" /> : stage.stepNumber}
                  </span>
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-[#172321] truncate">{stage.title}</div>
                    <div className="text-[11px] font-mono text-[#68736F]">{stage.timeframe}</div>
                  </div>
                </div>
                <span className="text-xs font-mono tabular-nums text-[#68736F] shrink-0">
                  {stat.done}/{stat.total}
                </span>
              </button>
            );
          })}
        </div>

        {/* Right: Active stage detail & interactive checkboxes */}
        <div className="lg:col-span-7">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeStage.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="h-full rounded-2xl border border-[#DCE2DC] bg-white p-6 sm:p-8 flex flex-col justify-between gap-6"
            >
              <div className="space-y-5">
                <div className="space-y-1.5">
                  <div className="text-xs font-mono text-[#24786A]">
                    Phase {activeStage.stepNumber} · {activeStage.timeframe}
                  </div>
                  <h3 className="text-xl sm:text-2xl font-semibold tracking-tight text-[#172321]">
                    {activeStage.title}
                  </h3>
                  <p className="text-sm text-[#43504C] leading-relaxed">{activeStage.goal}</p>
                </div>

                <div className="rounded-xl border border-[#DCE2DC] bg-[#F2F3ED] px-4 py-3 text-xs text-[#43504C]">
                  <span className="font-mono font-semibold text-[#172321] mr-1.5">Core rule:</span>
                  {activeStage.principle}
                </div>

                <div className="space-y-2.5">
                  {activeStage.tasks.map((task) => {
                    const checked = completedIds.includes(task.id);
                    return (
                      <button
                        key={task.id}
                        type="button"
                        onClick={() => toggleTask(task.id)}
                        className={`w-full rounded-xl border p-3.5 text-left flex items-start gap-3 transition-colors ${
                          checked
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-700/60 dark:bg-emerald-950/60 dark:text-emerald-200'
                            : 'border-[#DCE2DC] bg-white hover:border-[#C6CFC7] text-[#172321] dark:border-[#2A3140] dark:bg-[#171B24] dark:hover:border-[#3A4356] dark:text-[#F4F6FA]'
                        }`}
                      >
                        <span
                          className={`mt-0.5 h-5 w-5 rounded border inline-flex items-center justify-center shrink-0 transition-colors ${
                            checked
                              ? 'border-emerald-600 bg-emerald-600 text-white dark:border-emerald-500 dark:bg-emerald-500'
                              : 'border-[#C6CFC7] bg-white dark:border-[#4B5670] dark:bg-[#0E1117]'
                          }`}
                        >
                          {checked && <Check className="w-3.5 h-3.5" />}
                        </span>
                        <span className={`text-sm leading-snug ${checked ? 'line-through opacity-85' : ''}`}>
                          {task.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="pt-4 border-t border-[#DCE2DC] flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs text-[#68736F] font-mono">
                  Saved locally · Zero sign-in needed to start
                </span>
                <button
                  type="button"
                  onClick={() => onAction(activeStage.actionTarget)}
                  className="h-10 px-5 rounded-lg bg-[#24786A] hover:bg-[#1C6055] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                >
                  {activeStage.actionLabel}
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
