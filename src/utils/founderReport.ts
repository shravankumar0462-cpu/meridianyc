import { escapeHtml } from './economics';
import {
  FOUNDER_FIT_FORMULA_SUMMARY,
  type FounderDomain,
  type GoalProfile,
  type MatchmakerResult,
  type TeamProfile,
} from './entitlements';
import { STARTUP_PLAYBOOK_STAGES, computePlaybookProgress } from './playbook';

export const PLAYBOOK_STORAGE_KEY = 'meridian_playbook_done_v1';
export const LAST_MATCH_STORAGE_KEY = 'meridian_last_match_v1';

export interface SavedMatchInput {
  domain: FounderDomain;
  team: TeamProfile;
  goal: GoalProfile;
  updatedAtIso?: string;
}

export function deduplicateTaskIds(ids: readonly string[]): string[] {
  return Array.from(new Set(ids.filter((x) => typeof x === 'string' && x.length > 0)));
}

export function loadSavedPlaybookIds(): string[] {
  try {
    if (typeof window === 'undefined') return [];
    const raw = window.localStorage.getItem(PLAYBOOK_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? deduplicateTaskIds(parsed) : [];
  } catch {
    return [];
  }
}

export function saveLastMatchInput(input: SavedMatchInput): void {
  try {
    if (typeof window === 'undefined') return;
    window.localStorage.setItem(
      LAST_MATCH_STORAGE_KEY,
      JSON.stringify({ ...input, updatedAtIso: new Date().toISOString() })
    );
  } catch {
    // Ignore storage quota errors
  }
}

export function loadLastMatchInput(): SavedMatchInput | null {
  try {
    if (typeof window === 'undefined') return null;
    const raw = window.localStorage.getItem(LAST_MATCH_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SavedMatchInput>;
    if (!parsed.domain || !parsed.team || !parsed.goal) return null;
    return {
      domain: parsed.domain,
      team: parsed.team,
      goal: parsed.goal,
      updatedAtIso: parsed.updatedAtIso,
    };
  } catch {
    return null;
  }
}

export interface FounderProgressReportInput {
  match?: MatchmakerResult | null;
  matchInput?: SavedMatchInput | null;
  completedTaskIds: readonly string[];
  generatedAtIso?: string;
}

export function buildFounderProgressReportHtml(data: FounderProgressReportInput): string {
  const uniqueIds = deduplicateTaskIds(data.completedTaskIds);
  const doneSet = new Set(uniqueIds);
  const progress = computePlaybookProgress(uniqueIds);
  const dateLabel = (data.generatedAtIso ?? new Date().toISOString()).slice(0, 10);

  const matchSection = data.match
    ? (() => {
        const top = data.match.topMatch;
        const b = top.breakdown;
        const inputLine = data.matchInput
          ? `${escapeHtml(data.matchInput.domain)} · ${escapeHtml(data.matchInput.team)} team · ${escapeHtml(data.matchInput.goal)}`
          : 'Latest selected profile';
        const reasonsHtml = b.reasons
          .map((r) => `<li>${escapeHtml(r)}</li>`)
          .join('');
        const planHtml = top.first30DayPlaybook
          .map((s) => `<li>${escapeHtml(s)}</li>`)
          .join('');
        return `
  <section class="card">
    <div class="eyebrow">Step 2 &amp; 3 · Recommended Startup Match &amp; 30-Day Plan</div>
    <h2>#${String(top.venture.number).padStart(2, '0')} ${escapeHtml(top.venture.title)}</h2>
    <p class="muted">${escapeHtml(top.venture.division)} · Inputs: ${inputLine}</p>
    <div class="kpis">
      <div class="kpi"><div class="lbl">Fit Score</div><div class="val accent">${top.fitScore}/100</div></div>
      <div class="kpi"><div class="lbl">Illustrative TAM</div><div class="val">$${top.venture.tamBillions.toLocaleString('en-US')}B</div></div>
      <div class="kpi"><div class="lbl">Est. First Revenue</div><div class="val">${escapeHtml(top.timeToFirstRevenue)}</div></div>
    </div>
    <h3>Scoring Formula Breakdown</h3>
    <p class="formula">${escapeHtml(FOUNDER_FIT_FORMULA_SUMMARY)}</p>
    <p class="muted">Base ${b.base} + Edge ${b.domainBonus >= 0 ? `+${b.domainBonus}` : b.domainBonus} + Conviction ${b.convictionBonus >= 0 ? `+${b.convictionBonus}` : b.convictionBonus} + Goal ${b.goalBonus >= 0 ? `+${b.goalBonus}` : b.goalBonus} + Team ${b.teamBonus >= 0 ? `+${b.teamBonus}` : b.teamBonus} = Raw ${b.rawScore} → Clamped ${b.fitScore}/100</p>
    <ul>${reasonsHtml}</ul>
    <h3>30-Day Validation Plan</h3>
    <ol>${planHtml}</ol>
  </section>`;
      })()
    : `
  <section class="card">
    <div class="eyebrow">Step 2 &amp; 3 · Startup Match</div>
    <p class="muted">Run the Founder Fit Engine on Meridian to populate your matched startup track and 30-day validation plan.</p>
  </section>`;

  const stagesHtml = STARTUP_PLAYBOOK_STAGES.map((stage) => {
    const stat = progress.stageCompletion[stage.id] ?? { done: 0, total: stage.tasks.length };
    const tasksHtml = stage.tasks
      .map((t) => {
        const checked = doneSet.has(t.id);
        return `<li class="${checked ? 'done' : ''}">${checked ? '☑' : '☐'} ${escapeHtml(t.label)}</li>`;
      })
      .join('');
    return `
    <div class="stage">
      <div class="stage-head">
        <strong>${escapeHtml(stage.stepNumber)}. ${escapeHtml(stage.title)}</strong>
        <span class="mono">${stat.done}/${stat.total} · ${escapeHtml(stage.timeframe)}</span>
      </div>
      <ul class="checklist">${tasksHtml}</ul>
    </div>`;
  }).join('');

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>Meridian — Founder Progress &amp; Opportunity Report</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; color: #172321; background: #F2F3ED; margin: 0; padding: 32px 16px; line-height: 1.5; }
    .wrap { max-width: 820px; margin: 0 auto; display: flex; flex-direction: column; gap: 20px; }
    header { display: flex; justify-content: space-between; align-items: flex-end; border-bottom: 2px solid #172321; padding-bottom: 14px; flex-wrap: wrap; gap: 12px; }
    h1 { margin: 0; font-size: 26px; letter-spacing: -0.02em; }
    h2 { margin: 4px 0 6px; font-size: 20px; }
    h3 { margin: 16px 0 6px; font-size: 14px; }
    .card { background: #fff; border: 1px solid #DCE2DC; border-radius: 12px; padding: 22px; }
    .eyebrow { font-family: ui-monospace, monospace; font-size: 11px; color: #24786A; font-weight: 600; text-transform: uppercase; letter-spacing: 0.04em; }
    .muted { color: #68736F; font-size: 13px; margin: 4px 0; }
    .mono { font-family: ui-monospace, monospace; font-size: 12px; color: #43504C; }
    .formula { font-family: ui-monospace, monospace; font-size: 12px; background: #F2F3ED; border: 1px solid #DCE2DC; border-radius: 8px; padding: 8px 10px; }
    .kpis { display: grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); gap: 10px; margin: 14px 0; }
    .kpi { border: 1px solid #DCE2DC; background: #F2F3ED; border-radius: 8px; padding: 12px; }
    .lbl { font-size: 11px; color: #68736F; }
    .val { font-size: 22px; font-weight: 700; font-family: ui-monospace, monospace; margin-top: 2px; }
    .accent { color: #24786A; }
    .stage { border-top: 1px solid #EAECE5; padding-top: 12px; margin-top: 12px; }
    .stage-head { display: flex; justify-content: space-between; gap: 12px; font-size: 14px; flex-wrap: wrap; }
    .checklist { list-style: none; padding-left: 0; margin: 8px 0 0; font-size: 13px; }
    .checklist li { padding: 3px 0; }
    .checklist li.done { color: #065F46; }
    .note { font-size: 12px; color: #68736F; text-align: center; }
  </style>
</head>
<body>
  <div class="wrap">
    <header>
      <div>
        <div class="eyebrow">Meridian · Step 5 Share Report</div>
        <h1>Founder Progress &amp; Opportunity Report</h1>
      </div>
      <div class="mono">Generated ${escapeHtml(dateLabel)}</div>
    </header>
    ${matchSection}
    <section class="card">
      <div class="eyebrow">Step 4 · Founder Operating Guide</div>
      <h2>Execution Progress: ${progress.completedCount}/${progress.totalCount} milestones (${progress.percent}%)</h2>
      ${stagesHtml}
    </section>
    <p class="note">Market sizes, timelines, and Fit Scores are deterministic planning estimates computed from editable inputs — not audited financial forecasts. No live payment processor is connected in this release.</p>
  </div>
</body>
</html>`;
}

export function downloadFounderProgressReport(data: FounderProgressReportInput): void {
  const html = buildFounderProgressReportHtml(data);
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `meridian-founder-report-${(data.generatedAtIso ?? new Date().toISOString()).slice(0, 10)}.html`;
  a.click();
  URL.revokeObjectURL(url);
}
