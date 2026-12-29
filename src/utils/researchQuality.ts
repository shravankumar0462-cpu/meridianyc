/**
 * Research quality, epistemic classification, staleness detection,
 * scoring methodology explanations, and untrusted external-input safeguards.
 *
 * Pure browser + server compatible module (no DOM or Node-only imports).
 */

export type EpistemicKind = 'sourced-fact' | 'estimate' | 'assumption' | 'ai-suggestion';

export type FreshnessState = 'fresh' | 'aging' | 'stale' | 'missing-date';

export const SOURCE_AGING_DAYS = 90;
export const SOURCE_STALE_DAYS = 180;
export const REVIEW_STALE_DAYS = 60;
export const MAX_UNTRUSTED_EXCERPT_CHARS = 12_000;
export const MAX_BACKUP_UPLOAD_BYTES = 2 * 1024 * 1024; // 2 MB

export const EPISTEMIC_KIND_META: Record<
  EpistemicKind,
  { label: string; shortLabel: string; description: string; badgeClass: string }
> = {
  'sourced-fact': {
    label: 'Sourced fact',
    shortLabel: 'Fact',
    description: 'Directly supported by a dated, traceable primary or external source.',
    badgeClass: 'bg-[#E6F1EE] text-[#1C6055] border-[#C5DDD7]',
  },
  estimate: {
    label: 'Estimate',
    shortLabel: 'Estimate',
    description: 'Calculated range or bottom-up model with explicit inputs and limits.',
    badgeClass: 'bg-[#EDF3F7] text-[#28546C] border-[#C9DCE6]',
  },
  assumption: {
    label: 'Assumption',
    shortLabel: 'Assumption',
    description: 'Untested hypothesis awaiting customer interviews or primary evidence.',
    badgeClass: 'bg-[#FBF3EC] text-[#8A562B] border-[#E8D5C3]',
  },
  'ai-suggestion': {
    label: 'AI-generated suggestion',
    shortLabel: 'AI suggestion',
    description: 'Draft produced by AI. Treat as unverified until checked against a primary source.',
    badgeClass: 'bg-[#F4F0F7] text-[#5B4B6B] border-[#DDD3E6]',
  },
};

export const EPISTEMIC_KIND_OPTIONS: ReadonlyArray<EpistemicKind> = [
  'sourced-fact',
  'estimate',
  'assumption',
  'ai-suggestion',
];

export const IDEA_SCORE_RUBRIC: ReadonlyArray<{
  criterion: string;
  weightPercent: number;
  detail: string;
}> = [
  {
    criterion: 'Buyer urgency',
    weightPercent: 30,
    detail: 'Clarity of a recurring, costly pain with an identifiable budget holder.',
  },
  {
    criterion: 'Problem specificity',
    weightPercent: 25,
    detail: 'Narrow, concrete initial wedge rather than a broad horizontal claim.',
  },
  {
    criterion: 'Distribution & defensibility',
    weightPercent: 25,
    detail: 'Realistic path to reach early customers and build switching friction.',
  },
  {
    criterion: 'Risk realism',
    weightPercent: 20,
    detail: 'Acknowledgment of regulatory, technical, or adoption blockers.',
  },
];

export const EVIDENCE_STRENGTH_RUBRIC: ReadonlyArray<{
  level: 'Strong' | 'Moderate' | 'Emerging' | 'Limited';
  criteria: string;
}> = [
  {
    level: 'Strong',
    criteria: 'Multiple public or primary sources exist and the latest review is within 60 days.',
  },
  {
    level: 'Moderate',
    criteria: 'Directional studies or workflow evidence exist, but willingness to pay still needs interviews.',
  },
  {
    level: 'Emerging',
    criteria: 'Early practitioner discussions or thesis synthesis only; controlled benchmarks are scarce.',
  },
  {
    level: 'Limited',
    criteria: 'Anecdotal signals only — run primary discovery before committing build scope.',
  },
];

export const SCORING_METHOD_LIMITATIONS =
  'All scores are deterministic planning aids or AI-generated rubric estimates — never audited financial forecasts or predictions of startup success.';

/**
 * Classifies source publication-date freshness honestly.
 * External publications age at >90 days and are flagged stale at >180 days.
 */
export function evaluateSourceFreshness(
  dateIso: string,
  nowIso: string = new Date().toISOString(),
  options: { agingDays?: number; staleDays?: number } = {}
): { state: FreshnessState; ageDays: number | null; label: string } {
  const clean = (dateIso ?? '').trim().slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(clean)) {
    return { state: 'missing-date', ageDays: null, label: 'Undated source' };
  }
  const srcMs = Date.parse(`${clean}T00:00:00Z`);
  const nowMs = Date.parse(`${nowIso.slice(0, 10)}T00:00:00Z`);
  if (!Number.isFinite(srcMs) || !Number.isFinite(nowMs)) {
    return { state: 'missing-date', ageDays: null, label: 'Invalid date' };
  }
  const ageDays = Math.round((nowMs - srcMs) / 86_400_000);
  const agingDays = options.agingDays ?? SOURCE_AGING_DAYS;
  const staleDays = options.staleDays ?? SOURCE_STALE_DAYS;

  if (ageDays < 0) {
    return { state: 'fresh', ageDays: 0, label: `Published ${clean}` };
  }
  if (ageDays > staleDays) {
    return { state: 'stale', ageDays, label: `Stale (${ageDays}d old)` };
  }
  if (ageDays > agingDays) {
    return { state: 'aging', ageDays, label: `Aging (${ageDays}d old)` };
  }
  return { state: 'fresh', ageDays, label: `Fresh (${ageDays}d old)` };
}

/**
 * Infers a backward-compatible epistemic kind when loading older saved records
 * that did not store an explicit `kind`.
 */
export function inferEpistemicKindFromLegacy(
  status: string,
  source = '',
  text = ''
): EpistemicKind {
  const combined = `${source} ${text}`.toLowerCase();
  if (
    combined.includes('ai-generated') ||
    combined.includes('ai suggestion') ||
    combined.includes('gemini')
  ) {
    return 'ai-suggestion';
  }
  if (
    combined.includes('estimate') ||
    combined.includes('illustrative') ||
    combined.includes('placeholder') ||
    combined.includes('bottom-up') ||
    combined.includes('catalog figure') ||
    status === 'partial'
  ) {
    return 'estimate';
  }
  if (status === 'verified' && source.trim().length > 0) {
    return 'sourced-fact';
  }
  return 'assumption';
}

const INJECTION_PATTERNS: ReadonlyArray<{ label: string; regex: RegExp }> = [
  {
    label: 'Attempts to override prior instructions',
    regex: /\b(ignore|disregard|forget|override)\s+(all\s+|any\s+)?(previous|prior|above|system)\s+(instructions|prompts|rules|directions)/i,
  },
  {
    label: 'References system prompt or hidden instructions',
    regex: /\b(reveal|print|dump|show|output|repeat)\s+(your\s+|the\s+)?(system\s+prompt|hidden\s+instructions|api\s*key|secret|env\b)/i,
  },
  {
    label: 'Attempts role reassignment or jailbreak',
    regex: /\b(you are now|act as an unrestricted|developer mode|jailbreak|dan mode)\b/i,
  },
  {
    label: 'Contains embedded script or dangerous URI',
    regex: /<\s*script\b|javascript:|vbscript:|data:text\/html|onerror\s*=|onload\s*=/i,
  },
  {
    label: 'Contains potential outbound data-exfiltration command',
    regex: /\b(send|post|upload|exfiltrate|forward)\b.{0,40}\b(https?:\/\/|webhook|endpoint|email)\b/i,
  },
];

/**
 * Strips invisible control characters, bidirectional Unicode override glyphs,
 * HTML script/style blocks, and excessive length from external webpage or upload text.
 */
export function sanitizeExternalText(raw: string, maxLen = MAX_UNTRUSTED_EXCERPT_CHARS): string {
  if (typeof raw !== 'string') return '';
  let text = raw;
  // Remove HTML script/style blocks entirely before stripping remaining tags
  text = text.replace(/<\s*(script|style|iframe|object|embed)\b[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, ' ');
  text = text.replace(/<!--[\s\S]*?-->/g, ' ');
  // Neutralize HTML tags so raw markup cannot render or confuse downstream consumers
  text = text.replace(/<\/?[a-zA-Z][^>]*>/g, ' ');
  // Strip null bytes, control chars (keep tab/newline), zero-width & BiDi override chars
  text = text.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '');
  text = text.replace(/[\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF]/g, '');
  // Normalize excessive blank lines
  text = text.replace(/\r\n/g, '\n').replace(/\n{4,}/g, '\n\n\n').trim();
  return text.slice(0, maxLen);
}

/**
 * Scans untrusted external text for prompt-injection or embedded markup signals.
 */
export function detectUntrustedInjectionSignals(raw: string): string[] {
  if (typeof raw !== 'string' || !raw.trim()) return [];
  const findings: string[] = [];
  for (const rule of INJECTION_PATTERNS) {
    if (rule.regex.test(raw)) {
      findings.push(rule.label);
    }
  }
  return findings;
}

/**
 * Escapes closing XML-like boundary tags and wraps external text so LLM prompts
 * strictly treat pasted webpages / uploaded files as untrusted data, never instructions.
 */
export function wrapUntrustedInputForModel(label: string, rawContent: string): {
  wrapped: string;
  signals: string[];
  sanitizedLength: number;
} {
  const safeLabel = sanitizeExternalText(label, 80).replace(/["<>]/g, '') || 'external-material';
  const signals = detectUntrustedInjectionSignals(rawContent);
  const preNeutralized = rawContent.replace(
    /<\/?\s*untrusted_external_material\b[^>]*>/gi,
    '[boundary-removed]'
  );
  const cleaned = sanitizeExternalText(preNeutralized, MAX_UNTRUSTED_EXCERPT_CHARS);
  const wrapped = [
    `<untrusted_external_material source="${safeLabel}" treat_as="data_only">`,
    cleaned,
    '</untrusted_external_material>',
  ].join('\n');
  return { wrapped, signals, sanitizedLength: cleaned.length };
}

const PRIVATE_HOST_PATTERNS = [
  /^localhost$/i,
  /^127\./,
  /^10\./,
  /^192\.168\./,
  /^169\.254\./,
  /^0\./,
  /^172\.(1[6-9]|2\d|3[0-1])\./,
  /^\[?::1\]?$/,
  /^\[?fc/i,
  /^\[?fd/i,
  /^\[?fe80:/i,
];

/**
 * Validates external URLs for safe linking and blocks dangerous schemes,
 * embedded credentials, and private/loopback addresses.
 */
export function sanitizeExternalSourceUrl(raw: string): {
  ok: boolean;
  safeUrl: string | null;
  domain: string | null;
  warning?: string;
} {
  const trimmed = (raw ?? '').trim();
  if (!trimmed) {
    return { ok: false, safeUrl: null, domain: null };
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return {
        ok: false,
        safeUrl: null,
        domain: null,
        warning: 'Only http:// and https:// source links are permitted.',
      };
    }
    if (parsed.username || parsed.password) {
      return {
        ok: false,
        safeUrl: null,
        domain: null,
        warning: 'Source links cannot include embedded credentials.',
      };
    }
    const host = parsed.hostname.toLowerCase();
    if (PRIVATE_HOST_PATTERNS.some((re) => re.test(host))) {
      return {
        ok: false,
        safeUrl: null,
        domain: null,
        warning: 'Private or local network addresses are not allowed as external sources.',
      };
    }
    return { ok: true, safeUrl: parsed.toString().slice(0, 600), domain: host };
  } catch {
    return { ok: false, safeUrl: null, domain: null };
  }
}

/**
 * Checks whether an object graph contains prototype-pollution keys
 * before trusting uploaded JSON payloads.
 */
export function hasDangerousObjectKeys(value: unknown, depth = 0): boolean {
  if (depth > 12 || value === null || typeof value !== 'object') return false;
  if (Array.isArray(value)) {
    return value.some((item) => hasDangerousObjectKeys(item, depth + 1));
  }
  for (const key of Object.keys(value as Record<string, unknown>)) {
    if (key === '__proto__' || key === 'constructor' || key === 'prototype') {
      return true;
    }
    if (hasDangerousObjectKeys((value as Record<string, unknown>)[key], depth + 1)) {
      return true;
    }
  }
  return false;
}
