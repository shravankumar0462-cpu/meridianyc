export interface VentureAllocationItem {
  number: number;
  title: string;
  division: string;
  tamBillions: number;
  allocatedMillions: number;
  convictionScore: number;
  status: 'research' | 'building' | 'scaling' | 'active';
}

export function cosineSimilarity(a: readonly number[], b: readonly number[]): number {
  const len = Math.min(a.length, b.length);
  if (len === 0) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < len; i++) {
    const va = a[i];
    const vb = b[i];
    dot += va * vb;
    normA += va * va;
    normB += vb * vb;
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  if (denom === 0) return 0;
  return dot / denom;
}

export function rankBySimilarity<T>(
  items: readonly T[],
  scores: readonly number[],
  topK?: number
): Array<{ item: T; score: number }> {
  const paired = items.map((item, idx) => ({
    item,
    score: Number.isFinite(scores[idx]) ? scores[idx] : 0,
  }));
  paired.sort((a, b) => b.score - a.score);
  return topK && topK > 0 ? paired.slice(0, topK) : paired;
}

export function calculatePortfolioSummary(items: readonly VentureAllocationItem[]) {
  let totalTamBillions = 0;
  let totalAllocatedMillions = 0;
  let weightedConvictionNumerator = 0;
  let activeCount = 0;
  let scalingCount = 0;
  let buildingCount = 0;
  let researchCount = 0;

  for (const item of items) {
    totalTamBillions += item.tamBillions;
    totalAllocatedMillions += item.allocatedMillions;
    weightedConvictionNumerator += item.convictionScore * Math.max(item.allocatedMillions, 1);
    if (item.status === 'active') activeCount++;
    else if (item.status === 'scaling') scalingCount++;
    else if (item.status === 'building') buildingCount++;
    else researchCount++;
  }

  const totalWeight = items.reduce((acc, i) => acc + Math.max(i.allocatedMillions, 1), 0);
  const avgConviction = totalWeight > 0 ? weightedConvictionNumerator / totalWeight : 0;

  // Projected 5-year combined enterprise value (conservative blended multiple)
  const projectedEvBillions = totalAllocatedMillions * 0.042 + totalTamBillions * 0.0085;

  return {
    count: items.length,
    totalTamBillions: Math.round(totalTamBillions * 10) / 10,
    totalAllocatedMillions: Math.round(totalAllocatedMillions * 10) / 10,
    avgConviction: Math.round(avgConviction * 10) / 10,
    projectedEvBillions: Math.round(projectedEvBillions * 10) / 10,
    activeCount,
    scalingCount,
    buildingCount,
    researchCount,
  };
}

export function computeVentureModel(
  ventureNumber: number,
  primaryInput: number,
  secondaryInput: number
): { metricLabel: string; metricValue: string; marginPct: number; annualSavingsM: number } {
  const safePrimary = Math.max(1, Number.isFinite(primaryInput) ? primaryInput : 1);
  const safeSecondary = Math.max(1, Number.isFinite(secondaryInput) ? secondaryInput : 1);

  if (ventureNumber === 1 || ventureNumber === 30 || ventureNumber === 31) {
    const costPerKg = Math.max(45, Math.round(2800 / (1 + safePrimary * 0.14) - safeSecondary * 4));
    const marginPct = Math.min(82, Math.max(18, Math.round(24 + safePrimary * 1.15)));
    const annualSavingsM = Math.round(((2800 - costPerKg) * safeSecondary * 42) / 1000);
    return {
      metricLabel: 'Projected Orbit Cost',
      metricValue: `$${costPerKg.toLocaleString()}/kg`,
      marginPct,
      annualSavingsM: Math.max(1, annualSavingsM),
    };
  }

  if (ventureNumber === 45 || ventureNumber === 47 || ventureNumber === 15 || ventureNumber === 67 || ventureNumber === 6) {
    const yieldPct = Math.min(24, Math.max(3.2, +(3.5 + safePrimary * 0.22).toFixed(1)));
    const aum = safeSecondary * 18;
    const annualSavingsM = Math.round((aum * yieldPct) / 100);
    return {
      metricLabel: 'Net Annualized Yield',
      metricValue: `${yieldPct}%`,
      marginPct: Math.min(92, Math.round(48 + safePrimary * 0.85)),
      annualSavingsM: Math.max(1, annualSavingsM),
    };
  }

  if (ventureNumber === 35) {
    const reductionPct = Math.min(88, Math.max(12, Math.round(safePrimary * 1.6 + safeSecondary * 0.4)));
    const annualSavingsM = Math.round(safeSecondary * reductionPct * 0.08);
    return {
      metricLabel: 'Pesticide Reduction',
      metricValue: `${reductionPct}%`,
      marginPct: Math.min(76, Math.round(36 + safePrimary * 0.9)),
      annualSavingsM: Math.max(1, annualSavingsM),
    };
  }

  if (ventureNumber === 53) {
    const revPerEmployeeM = Math.max(1.2, +((safePrimary * 0.65) / Math.max(1, safeSecondary * 0.12)).toFixed(1));
    return {
      metricLabel: 'Revenue per Employee',
      metricValue: `$${revPerEmployeeM}M`,
      marginPct: Math.min(91, Math.round(62 + safePrimary * 0.6)),
      annualSavingsM: Math.max(1, Math.round(revPerEmployeeM * 4.2)),
    };
  }

  const efficiencyPct = Math.min(94, Math.max(15, Math.round(28 + safePrimary * 1.1)));
  const annualSavingsM = Math.max(1, Math.round((safePrimary * safeSecondary * 0.18)));
  return {
    metricLabel: 'Efficiency Multiplier',
    metricValue: `${(1 + safePrimary * 0.11).toFixed(1)}x`,
    marginPct: efficiencyPct,
    annualSavingsM,
  };
}

export function escapeHtml(str: string): string {
  return str
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function buildStandalonePreviewHtml(
  ventures: ReadonlyArray<{
    number: number;
    title: string;
    division: string;
    summary: string;
    tamBillions: number;
    allocatedMillions: number;
    status: string;
  }>
): string {
  const summary = calculatePortfolioSummary(
    ventures.map((v) => ({
      ...v,
      convictionScore: 84,
      status: v.status as VentureAllocationItem['status'],
    }))
  );
  const rows = ventures
    .map(
      (v) => `<tr>
        <td class="num">${String(v.number).padStart(2, '0')}</td>
        <td><strong>${escapeHtml(v.title)}</strong><div class="sub">${escapeHtml(v.summary)}</div></td>
        <td>${escapeHtml(v.division)}</td>
        <td class="num">$${v.tamBillions.toLocaleString()}B</td>
        <td class="num">$${v.allocatedMillions.toLocaleString()}M</td>
        <td>${escapeHtml(v.status)}</td>
      </tr>`
    )
    .join('\n');

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>Meridian — Startup Library Portfolio Preview</title>
<style>
  :root { color-scheme: dark; }
  body { margin:0; font-family:system-ui,-apple-system,sans-serif; background:#090B0E; color:#F4F5F7; line-height:1.5; }
  .wrap { max-width:1180px; margin:0 auto; padding:48px 24px; }
  header { border-bottom:1px solid rgba(255,255,255,0.1); padding-bottom:24px; margin-bottom:32px; display:flex; justify-content:space-between; align-items:flex-end; gap:24px; flex-wrap:wrap; }
  h1 { margin:0; font-size:36px; letter-spacing:-0.02em; }
  .muted { color:#A0A7B4; font-size:14px; }
  .kpis { display:grid; grid-template-columns:repeat(auto-fit,minmax(200px,1fr)); gap:16px; margin-bottom:36px; }
  .kpi { background:#11141A; border:1px solid rgba(255,255,255,0.08); border-radius:10px; padding:18px; }
  .kpi .lbl { color:#A0A7B4; font-size:12px; }
  .kpi .val { font-size:26px; font-weight:700; margin-top:4px; font-variant-numeric:tabular-nums; color:#F4F5F7; }
  table { width:100%; border-collapse:collapse; background:#11141A; border:1px solid rgba(255,255,255,0.08); border-radius:10px; overflow:hidden; }
  th, td { padding:12px 14px; text-align:left; border-bottom:1px solid rgba(255,255,255,0.06); font-size:13px; vertical-align:top; }
  th { color:#A0A7B4; font-weight:600; background:#161A22; }
  .num { font-family:ui-monospace,monospace; font-variant-numeric:tabular-nums; white-space:nowrap; }
  .sub { color:#8C94A4; font-size:12px; margin-top:3px; max-width:420px; }
  .accent { color:#E65A28; }
</style>
</head>
<body>
<div class="wrap">
  <header>
    <div>
      <div class="muted"><span class="accent">Meridian</span> · Frontier Venture Operating System</div>
      <h1>Startup Library Portfolio Snapshot</h1>
    </div>
    <div class="muted">Exported ${new Date().toISOString().slice(0, 10)}</div>
  </header>
  <div class="kpis">
    <div class="kpi"><div class="lbl">Active Tracks</div><div class="val">${summary.count}</div></div>
    <div class="kpi"><div class="lbl">Est. Combined TAM (Illustrative)</div><div class="val">$${(summary.totalTamBillions / 1000).toFixed(1)}T</div></div>
    <div class="kpi"><div class="lbl">Capital Modelled (Editable)</div><div class="val">$${summary.totalAllocatedMillions.toLocaleString()}M</div></div>
    <div class="kpi"><div class="lbl">Modelled 5-Yr EV (Illustrative)</div><div class="val">$${summary.projectedEvBillions.toLocaleString()}B</div></div>
  </div>
  <table>
    <thead><tr><th>#</th><th>Venture</th><th>Division</th><th>TAM</th><th>Capital</th><th>Stage</th></tr></thead>
    <tbody>${rows}</tbody>
  </table>
  <p class="muted" style="margin-top:18px;font-size:12px;">Illustrative planning estimates only: Combined TAM sums individual track estimates (category overlaps exist). Modelled 5-Yr EV = 0.042 × Capital($M) + 0.0085 × TAM($B).</p>
</div>
</body>
</html>`;
}
