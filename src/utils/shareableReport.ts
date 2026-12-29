import {
  DECISION_WALKTHROUGH_STAGES,
  SAMPLE_CASE_STUDY,
  type EvidenceKind,
} from './decisionWalkthrough';
import { escapeHtml } from './economics';
import type { MeridianWorkspaceBackup } from './workspaceBackup';
import { DECISION_OUTCOME_META } from './decisionJournal';
import { EXPERIMENT_RESULT_META, EXPERIMENT_STATUS_META } from './experimentTracker';

export const SHARED_HASH_PREFIX = '#shared=';
export const MAX_SHARE_PAYLOAD_BYTES = 24000;

export const PRIVATE_FIELDS_EXCLUDED = [
  'Private workspace notes & raw drafts',
  'Team roster, comments & email addresses',
  'CRM contacts, intake responses & deal values',
  'Personal Founder Fit profile & constraints',
] as const;

export interface ShareableReportClaim {
  statement: string;
  kind: EvidenceKind;
  source: string;
  date: string;
}

export interface ShareableReportExperiment {
  title: string;
  status: string;
  outcome: string;
  observation: string;
}

export interface ShareableReportDecision {
  title: string;
  verdict: string;
  rationale: string;
  nextReviewDate: string;
}

export interface ShareableReportPayload {
  v: 1;
  attribution: 'Meridian';
  kind: 'example' | 'shared';
  title: string;
  subtitle: string;
  publishedDate: string;
  summaryVerdict: string;
  nextGate: string;
  disclaimer?: string;
  includeClaims: boolean;
  includeExperiments: boolean;
  includeDecisions: boolean;
  claims: ShareableReportClaim[];
  experiments: ShareableReportExperiment[];
  decisions: ShareableReportDecision[];
  excludedFields: string[];
}

export interface BuildShareOptions {
  title: string;
  subtitle: string;
  summaryVerdict: string;
  nextGate: string;
  includeClaims: boolean;
  includeExperiments: boolean;
  includeDecisions: boolean;
  snapshot: MeridianWorkspaceBackup;
}

const VALID_KINDS = new Set<EvidenceKind>(['source', 'estimate', 'assumption', 'unknown']);

function mapClaimStatusToKind(status: string): EvidenceKind {
  if (status === 'verified') return 'source';
  if (status === 'partial') return 'estimate';
  if (status === 'disputed' || status === 'needs-check') return 'unknown';
  return 'assumption';
}

function cleanText(raw: unknown, maxLen: number): string {
  if (typeof raw !== 'string') return '';
  return raw.replace(/\s+/g, ' ').trim().slice(0, maxLen);
}

/**
 * Removes obvious email patterns so accidentally pasted emails in summary notes
 * never leak inside a public shared report link.
 */
function redactEmails(text: string): string {
  return text.replace(/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g, '[email redacted]');
}

export function buildPublicExampleReportPayload(): ShareableReportPayload {
  const claims: ShareableReportClaim[] = [];
  for (const stage of DECISION_WALKTHROUGH_STAGES) {
    for (const entry of stage.evidence) {
      claims.push({
        statement: entry.statement,
        kind: entry.kind,
        source: entry.attribution,
        date: stage.timeframe,
      });
    }
  }

  return {
    v: 1,
    attribution: 'Meridian',
    kind: 'example',
    title: SAMPLE_CASE_STUDY.title,
    subtitle: SAMPLE_CASE_STUDY.subtitle,
    publishedDate: 'Sample · Day 28',
    summaryVerdict: SAMPLE_CASE_STUDY.finalVerdict,
    nextGate: SAMPLE_CASE_STUDY.nextMilestone,
    disclaimer: SAMPLE_CASE_STUDY.disclaimer,
    includeClaims: true,
    includeExperiments: true,
    includeDecisions: true,
    claims,
    experiments: [
      {
        title: 'Auto-filing portal access check',
        status: 'Completed',
        outcome: 'Invalidated',
        observation:
          '0 of 14 interviewed solar operations leads agreed to share municipal portal credentials on Day 1.',
      },
      {
        title: 'Pre-submission checklist audit pilot',
        status: 'Completed',
        outcome: 'Validated',
        observation:
          '11 of 14 experienced 1–3 resubmissions per month; 3 requested a fixed-fee pre-submission check on real packets.',
      },
      {
        title: 'PE stamp acceptance inquiry',
        status: 'Planned',
        outcome: 'Not yet tested',
        observation:
          'Awaiting written reply from county planning office on whether third-party summaries require a PE stamp.',
      },
    ],
    decisions: [
      {
        title: 'Narrow scope from all US auto-filing to Travis County solar pre-checks',
        verdict: 'Narrow',
        rationale:
          'Portal liability blocked auto-filing, while repeatable residential solar checklist errors showed verified recurring pain.',
        nextReviewDate: 'After 30 reviewed packets',
      },
    ],
    excludedFields: [...PRIVATE_FIELDS_EXCLUDED],
  };
}

/**
 * Strictly allowlists public-safe fields from a workspace snapshot.
 * Private notes, team emails, CRM data, and personal Founder Fit profiles are never copied.
 */
export function buildSanitizedSharePayload(options: BuildShareOptions): ShareableReportPayload {
  const claims: ShareableReportClaim[] = [];
  if (options.includeClaims) {
    for (const ws of Object.values(options.snapshot.data.validationWorkspaces)) {
      for (const c of ws.problemCustomer.claims.slice(0, 6)) {
        claims.push({
          statement: redactEmails(cleanText(c.text, 180)),
          kind: mapClaimStatusToKind(c.status),
          source: redactEmails(cleanText(c.source || 'Source pending', 90)),
          date: cleanText(c.date || '', 20),
        });
      }
      for (const m of ws.marketClaims.slice(0, 6)) {
        claims.push({
          statement: redactEmails(cleanText(m.text, 180)),
          kind: mapClaimStatusToKind(m.status),
          source: redactEmails(cleanText(m.source || 'Source pending', 90)),
          date: cleanText(m.date || '', 20),
        });
      }
    }
  }

  const experiments: ShareableReportExperiment[] = options.includeExperiments
    ? options.snapshot.data.experiments.slice(0, 10).map((exp) => ({
        title: redactEmails(cleanText(exp.title, 120)),
        status: EXPERIMENT_STATUS_META[exp.status]?.label ?? exp.status,
        outcome: EXPERIMENT_RESULT_META[exp.result]?.label ?? exp.result,
        observation: redactEmails(
          cleanText(exp.observations || exp.resultSummary || 'No observations recorded yet.', 220)
        ),
      }))
    : [];

  const decisions: ShareableReportDecision[] = options.includeDecisions
    ? options.snapshot.data.decisionJournal.slice(0, 8).map((dec) => ({
        title: redactEmails(cleanText(dec.title, 120)),
        verdict: DECISION_OUTCOME_META[dec.decisionMade]?.label ?? dec.decisionMade,
        rationale: redactEmails(cleanText(dec.reason || dec.whatChanged, 240)),
        nextReviewDate: cleanText(dec.nextReviewDate || 'Unscheduled', 24),
      }))
    : [];

  return {
    v: 1,
    attribution: 'Meridian',
    kind: 'shared',
    title: redactEmails(cleanText(options.title || 'Shared Research Brief', 100)),
    subtitle: redactEmails(
      cleanText(options.subtitle || 'Source-linked validation summary shared via Meridian.', 160)
    ),
    publishedDate: new Date().toISOString().slice(0, 10),
    summaryVerdict: redactEmails(cleanText(options.summaryVerdict || 'Review in progress', 80)),
    nextGate: redactEmails(
      cleanText(options.nextGate || 'Verify open unknowns and log next experiment.', 180)
    ),
    includeClaims: options.includeClaims,
    includeExperiments: options.includeExperiments,
    includeDecisions: options.includeDecisions,
    claims: claims.slice(0, 16),
    experiments,
    decisions,
    excludedFields: [...PRIVATE_FIELDS_EXCLUDED],
  };
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  const b64 =
    typeof btoa === 'function' ? btoa(binary) : Buffer.from(binary, 'binary').toString('base64');
  return b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlToBytes(b64url: string): Uint8Array {
  const padded = b64url.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (padded.length % 4)) % 4;
  const full = padded + '='.repeat(padLen);
  const binary =
    typeof atob === 'function' ? atob(full) : Buffer.from(full, 'base64').toString('binary');
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

export function encodeSharePayloadToHash(payload: ShareableReportPayload): string {
  const json = JSON.stringify(payload);
  const bytes = new TextEncoder().encode(json);
  if (bytes.length > MAX_SHARE_PAYLOAD_BYTES) {
    throw new Error('Selected report exceeds shareable URL size limit. Disable a section or export HTML.');
  }
  return `${SHARED_HASH_PREFIX}${bytesToBase64Url(bytes)}`;
}

export function decodeSharePayloadFromHash(hash: string): ShareableReportPayload | null {
  if (!hash || !hash.startsWith(SHARED_HASH_PREFIX)) return null;
  const token = hash.slice(SHARED_HASH_PREFIX.length).trim();
  if (!token || token.length > MAX_SHARE_PAYLOAD_BYTES * 2) return null;
  try {
    const bytes = base64UrlToBytes(token);
    if (bytes.length > MAX_SHARE_PAYLOAD_BYTES) return null;
    const raw = JSON.parse(new TextDecoder().decode(bytes)) as Partial<ShareableReportPayload>;
    if (!raw || raw.v !== 1 || raw.attribution !== 'Meridian' || typeof raw.title !== 'string') {
      return null;
    }
    const claims: ShareableReportClaim[] = Array.isArray(raw.claims)
      ? raw.claims
          .filter((c): c is ShareableReportClaim => Boolean(c && typeof c.statement === 'string'))
          .slice(0, 24)
          .map((c) => ({
            statement: redactEmails(cleanText(c.statement, 240)),
            kind: VALID_KINDS.has(c.kind) ? c.kind : 'assumption',
            source: redactEmails(cleanText(c.source, 120)),
            date: cleanText(c.date, 30),
          }))
      : [];
    const experiments: ShareableReportExperiment[] = Array.isArray(raw.experiments)
      ? raw.experiments
          .filter((e): e is ShareableReportExperiment => Boolean(e && typeof e.title === 'string'))
          .slice(0, 12)
          .map((e) => ({
            title: redactEmails(cleanText(e.title, 140)),
            status: cleanText(e.status, 40),
            outcome: cleanText(e.outcome, 50),
            observation: redactEmails(cleanText(e.observation, 260)),
          }))
      : [];
    const decisions: ShareableReportDecision[] = Array.isArray(raw.decisions)
      ? raw.decisions
          .filter((d): d is ShareableReportDecision => Boolean(d && typeof d.title === 'string'))
          .slice(0, 10)
          .map((d) => ({
            title: redactEmails(cleanText(d.title, 140)),
            verdict: cleanText(d.verdict, 40),
            rationale: redactEmails(cleanText(d.rationale, 280)),
            nextReviewDate: cleanText(d.nextReviewDate, 40),
          }))
      : [];

    return {
      v: 1,
      attribution: 'Meridian',
      kind: raw.kind === 'example' ? 'example' : 'shared',
      title: redactEmails(cleanText(raw.title, 120)),
      subtitle: redactEmails(cleanText(raw.subtitle, 200)),
      publishedDate: cleanText(raw.publishedDate, 30),
      summaryVerdict: redactEmails(cleanText(raw.summaryVerdict, 90)),
      nextGate: redactEmails(cleanText(raw.nextGate, 200)),
      disclaimer: typeof raw.disclaimer === 'string' ? cleanText(raw.disclaimer, 260) : undefined,
      includeClaims: Boolean(raw.includeClaims),
      includeExperiments: Boolean(raw.includeExperiments),
      includeDecisions: Boolean(raw.includeDecisions),
      claims,
      experiments,
      decisions,
      excludedFields: [...PRIVATE_FIELDS_EXCLUDED],
    };
  } catch {
    return null;
  }
}

export function buildAttributedSharedReportHtml(payload: ShareableReportPayload): string {
  const claimRows = payload.claims
    .map(
      (c) => `<tr>
        <td>${escapeHtml(c.kind.toUpperCase())}</td>
        <td>${escapeHtml(c.statement)}</td>
        <td>${escapeHtml(c.source)}</td>
        <td>${escapeHtml(c.date)}</td>
      </tr>`
    )
    .join('');

  const expRows = payload.experiments
    .map(
      (e) => `<tr>
        <td>${escapeHtml(e.title)}</td>
        <td>${escapeHtml(e.status)}</td>
        <td>${escapeHtml(e.outcome)}</td>
        <td>${escapeHtml(e.observation)}</td>
      </tr>`
    )
    .join('');

  const decRows = payload.decisions
    .map(
      (d) => `<tr>
        <td>${escapeHtml(d.title)}</td>
        <td>${escapeHtml(d.verdict)}</td>
        <td>${escapeHtml(d.rationale)}</td>
        <td>${escapeHtml(d.nextReviewDate)}</td>
      </tr>`
    )
    .join('');

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>${escapeHtml(payload.title)} — Meridian Research Report</title>
<style>
  body { font-family: Inter, system-ui, sans-serif; background: #F7F6F1; color: #172321; margin: 0; padding: 36px 20px; line-height: 1.5; }
  .sheet { max-width: 880px; margin: 0 auto; background: #fff; border: 1px solid #DCE2DC; border-radius: 16px; padding: 36px; }
  .eyebrow { font-size: 12px; color: #8A562B; font-weight: 600; margin-bottom: 6px; }
  h1 { font-family: Georgia, serif; font-size: 32px; margin: 0 0 8px; }
  h2 { font-family: Georgia, serif; font-size: 20px; margin: 28px 0 10px; border-bottom: 1px solid #EAECE5; padding-bottom: 6px; }
  .meta { font-size: 13px; color: #43504C; margin-bottom: 18px; }
  .summary { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; background: #F7F6F1; border: 1px solid #DCE2DC; border-radius: 12px; padding: 14px; font-size: 13px; }
  table { width: 100%; border-collapse: collapse; font-size: 12px; margin-top: 8px; }
  th, td { text-align: left; padding: 8px 10px; border-bottom: 1px solid #EAECE5; vertical-align: top; }
  th { font-size: 11px; color: #68736F; text-transform: uppercase; letter-spacing: 0.04em; }
  .footer { margin-top: 30px; padding-top: 14px; border-top: 1px solid #DCE2DC; font-size: 11px; color: #68736F; }
</style>
</head>
<body>
  <article class="sheet">
    <div class="eyebrow">Published via Meridian · ${payload.kind === 'example' ? 'Public example report' : 'Shared research result'} · ${escapeHtml(payload.publishedDate)}</div>
    <h1>${escapeHtml(payload.title)}</h1>
    <p class="meta">${escapeHtml(payload.subtitle)}</p>
    ${payload.disclaimer ? `<p class="meta"><strong>Note:</strong> ${escapeHtml(payload.disclaimer)}</p>` : ''}
    <div class="summary">
      <div><strong>Documented verdict</strong><br/>${escapeHtml(payload.summaryVerdict)}</div>
      <div><strong>Next review gate</strong><br/>${escapeHtml(payload.nextGate)}</div>
    </div>
    ${payload.includeClaims && payload.claims.length ? `<h2>Source-linked claims</h2><table><thead><tr><th>Label</th><th>Claim</th><th>Source</th><th>Date</th></tr></thead><tbody>${claimRows}</tbody></table>` : ''}
    ${payload.includeExperiments && payload.experiments.length ? `<h2>Validation experiments</h2><table><thead><tr><th>Experiment</th><th>Status</th><th>Outcome</th><th>Observation</th></tr></thead><tbody>${expRows}</tbody></table>` : ''}
    ${payload.includeDecisions && payload.decisions.length ? `<h2>Decision history</h2><table><thead><tr><th>Decision</th><th>Verdict</th><th>Rationale</th><th>Next review</th></tr></thead><tbody>${decRows}</tbody></table>` : ''}
    <div class="footer">
      <strong>Attribution:</strong> Prepared with Meridian (research-to-decision workspace).<br/>
      <strong>Privacy boundary:</strong> Excluded from this shared report — ${escapeHtml(payload.excludedFields.join('; '))}.
    </div>
  </article>
</body>
</html>`;
}
