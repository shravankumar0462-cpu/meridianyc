import type { VentureIdea } from '../data/ventures';

export interface ShareCardPayload {
  venture: VentureIdea;
  fitScore: number;
  timeToFirstRevenue?: string;
}

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines: number): string[] {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width <= maxWidth) {
      current = test;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length === maxLines - 1) break;
    }
  }
  if (current && lines.length < maxLines) {
    let tail = current;
    while (tail.length > 4 && ctx.measureText(`${tail}…`).width > maxWidth) {
      tail = tail.slice(0, -1);
    }
    if (tail !== current) tail = `${tail.trimEnd()}…`;
    lines.push(tail);
  }
  return lines;
}

/**
 * Generates a crisp 1200x630 editorial startup thesis scorecard PNG via HTML Canvas
 * ready to share on X, LinkedIn, or Slack.
 */
export function buildShareCardDataUrl(payload: ShareCardPayload): string | null {
  const canvas = document.createElement('canvas');
  canvas.width = 1200;
  canvas.height = 630;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // Clean dark ink editorial canvas
  ctx.fillStyle = '#0D1017';
  ctx.fillRect(0, 0, 1200, 630);

  // Subtle structural grid lines
  ctx.strokeStyle = 'rgba(255,255,255,0.04)';
  ctx.lineWidth = 1;
  for (let x = 80; x < 1200; x += 80) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 630);
    ctx.stroke();
  }
  for (let y = 70; y < 630; y += 70) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(1200, y);
    ctx.stroke();
  }

  // Top YC Orange hairline bar
  ctx.fillStyle = '#F26522';
  ctx.fillRect(0, 0, 1200, 8);

  // Top metadata line
  ctx.fillStyle = '#FFA072';
  ctx.font = '600 20px "JetBrains Mono", monospace';
  ctx.fillText(
    `TRACK #${String(payload.venture.number).padStart(2, '0')}  ·  ${payload.venture.division.toUpperCase()}`,
    72,
    84
  );

  // Brand mark top right
  ctx.fillStyle = '#F4F5F7';
  ctx.font = '700 26px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('Meridian', 1128, 84);
  ctx.textAlign = 'left';

  // Main headline title
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 62px "Plus Jakarta Sans", system-ui, sans-serif';
  const titleLines = wrapLines(ctx, payload.venture.title, 760, 2);
  let y = 186;
  for (const line of titleLines) {
    ctx.fillText(line, 72, y);
    y += 72;
  }

  // Summary paragraph
  ctx.fillStyle = '#B8C0CC';
  ctx.font = '400 25px "Plus Jakarta Sans", system-ui, sans-serif';
  const sumLines = wrapLines(ctx, payload.venture.summary, 740, 3);
  y += 16;
  for (const line of sumLines) {
    ctx.fillText(line, 72, y);
    y += 38;
  }

  // Right-side Fit Score column
  ctx.fillStyle = '#151A24';
  ctx.strokeStyle = 'rgba(242,101,34,0.45)';
  ctx.lineWidth = 2;
  ctx.fillRect(880, 140, 248, 250);
  ctx.strokeRect(880, 140, 248, 250);

  ctx.fillStyle = '#9CA3AF';
  ctx.font = '500 18px "JetBrains Mono", monospace';
  ctx.fillText('FOUNDER FIT SCORE', 908, 192);

  ctx.fillStyle = '#F26522';
  ctx.font = '700 96px "JetBrains Mono", monospace';
  ctx.fillText(`${payload.fitScore}`, 906, 296);

  ctx.fillStyle = '#D1D5DB';
  ctx.font = '500 18px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('out of 100 match', 908, 344);

  // Bottom quantitative divider strip
  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(72, 470);
  ctx.lineTo(1128, 470);
  ctx.stroke();

  const stats = [
    { label: 'EST. MARKET TAM', value: `$${payload.venture.tamBillions.toLocaleString('en-US')}B` },
    { label: 'MODELLED CAPITAL', value: `$${payload.venture.allocatedMillions.toLocaleString('en-US')}M` },
    { label: 'FIRST REVENUE', value: payload.timeToFirstRevenue ?? '3–6 weeks' },
  ];
  stats.forEach((st, idx) => {
    const sx = 72 + idx * 320;
    ctx.fillStyle = '#9CA3AF';
    ctx.font = '500 15px "JetBrains Mono", monospace';
    ctx.fillText(st.label, sx, 514);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '600 32px "JetBrains Mono", monospace';
    ctx.fillText(st.value, sx, 558);
  });

  // Subtle watermark footer right
  ctx.fillStyle = '#6B7280';
  ctx.font = '400 16px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('Scored by Kip · Weekly YC Startup Library · meridian', 1128, 596);

  return canvas.toDataURL('image/png');
}

export interface ArenaRankCardPayload {
  displayName: string;
  handle: string;
  studio: string;
  tierLabel: string;
  rank: number | null;
  portfolioValueFc: number;
  stealsWon: number;
  tracksHeld: number;
  streakDays: number;
}

/**
 * Generates a crisp 1200x630 editorial Arena Standings & Streak PNG scorecard
 * ready to share on X, LinkedIn, or founder communities.
 */
export function buildArenaBadgeDataUrl(payload: ArenaRankCardPayload): string | null {
  const canvas = document.createElement('canvas');
  canvas.width = 1200;
  canvas.height = 630;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#0B0D12';
  ctx.fillRect(0, 0, 1200, 630);

  ctx.strokeStyle = 'rgba(255,255,255,0.04)';
  ctx.lineWidth = 1;
  for (let x = 80; x < 1200; x += 80) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 630);
    ctx.stroke();
  }
  for (let y = 70; y < 630; y += 70) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(1200, y);
    ctx.stroke();
  }

  ctx.fillStyle = '#F26522';
  ctx.fillRect(0, 0, 1200, 8);

  ctx.fillStyle = '#FFA072';
  ctx.font = '600 18px "JetBrains Mono", monospace';
  ctx.fillText(
    `MERIDIAN ARENA  ·  LIVE STANDINGS  ·  ${payload.tierLabel.toUpperCase()}`,
    72,
    84
  );

  ctx.fillStyle = '#F3F4F6';
  ctx.font = '700 26px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('Meridian', 1128, 84);
  ctx.textAlign = 'left';

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 58px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(payload.displayName.slice(0, 26), 72, 194);

  ctx.fillStyle = '#9CA3AF';
  ctx.font = '500 24px "JetBrains Mono", monospace';
  ctx.fillText(`${payload.handle}  ·  ${payload.studio}`.slice(0, 48), 72, 244);

  ctx.fillStyle = '#CBD5E1';
  ctx.font = '400 24px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(
    'Live multi-user YC startup track bidding, steals, weekly drops & builder streaks.',
    72,
    316
  );

  // Rank box on right
  ctx.fillStyle = '#141824';
  ctx.strokeStyle = 'rgba(242,101,34,0.5)';
  ctx.lineWidth = 2;
  ctx.fillRect(880, 134, 248, 250);
  ctx.strokeRect(880, 134, 248, 250);

  ctx.fillStyle = '#94A3B8';
  ctx.font = '500 17px "JetBrains Mono", monospace';
  ctx.fillText('GLOBAL RANK', 908, 186);

  ctx.fillStyle = '#F26522';
  ctx.font = '700 84px "JetBrains Mono", monospace';
  ctx.fillText(payload.rank ? `#${payload.rank}` : 'LIVE', 904, 286);

  ctx.fillStyle = '#E2E8F0';
  ctx.font = '500 18px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(`${payload.streakDays}-day builder streak`, 908, 338);

  // Bottom quantitative divider
  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(72, 466);
  ctx.lineTo(1128, 466);
  ctx.stroke();

  const metrics = [
    { label: 'CLAIM VALUE', value: `${payload.portfolioValueFc.toLocaleString('en-US')} FC` },
    { label: 'TRACKS HELD', value: `${payload.tracksHeld}` },
    { label: 'STEALS WON', value: `${payload.stealsWon}` },
    { label: 'DAILY STREAK', value: `${payload.streakDays}d` },
  ];
  metrics.forEach((m, i) => {
    const sx = 72 + i * 260;
    ctx.fillStyle = '#94A3B8';
    ctx.font = '500 15px "JetBrains Mono", monospace';
    ctx.fillText(m.label, sx, 512);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '600 34px "JetBrains Mono", monospace';
    ctx.fillText(m.value, sx, 558);
  });

  ctx.fillStyle = '#6B7280';
  ctx.font = '400 15px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('Founder Credits are non-monetary · Zero bots · meridian', 1128, 598);

  return canvas.toDataURL('image/png');
}

