import 'dotenv/config';
import express from 'express';
import http from 'http';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';
import { ALL_VENTURES } from './src/data/ventures.ts';
import { cosineSimilarity } from './src/utils/economics.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', true);
app.use(express.json({ limit: '1mb' }));

// Handle malformed JSON payloads cleanly without leaking stack traces
app.use((err: unknown, _req: express.Request, res: express.Response, next: express.NextFunction) => {
  if (err instanceof SyntaxError && 'status' in err && (err as { status?: number }).status === 400) {
    return res.status(400).json({ error: 'Invalid JSON request body.' });
  }
  next(err);
});

// HTTP security headers (iframe-compatible: uses frame-ancestors * and allow-popups COOP for Google Sign-In)
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-DNS-Prefetch-Control', 'off');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), geolocation=(), microphone=(self)');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
  res.setHeader('Strict-Transport-Security', 'max-age=15552000; includeSubDomains');
  res.setHeader(
    'Content-Security-Policy',
    [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' https://apis.google.com https://www.gstatic.com",
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "font-src 'self' https://fonts.gstatic.com data:",
      "img-src 'self' data: blob: https:",
      "connect-src 'self' https://*.googleapis.com https://*.firebaseio.com https://*.firebaseapp.com https://*.gstatic.com https://identitytoolkit.googleapis.com https://securetoken.googleapis.com wss://*.firebaseio.com ws: wss:",
      "frame-src 'self' https://*.firebaseapp.com https://accounts.google.com",
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      'frame-ancestors *',
    ].join('; ')
  );
  next();
});

// Guard AI & search endpoints against cross-site browser requests
function enforceSameOrigin(req: express.Request, res: express.Response, next: express.NextFunction) {
  const fetchSite = String(req.headers['sec-fetch-site'] || '').toLowerCase();
  if (fetchSite === 'cross-site') {
    return res.status(403).json({ error: 'Cross-site requests to this endpoint are not allowed.' });
  }
  const origin = req.headers.origin;
  if (typeof origin === 'string' && origin.length > 0) {
    try {
      const originHost = new URL(origin).host.toLowerCase();
      const forwardedHost = String(req.headers['x-forwarded-host'] || '')
        .split(',')[0]
        .trim()
        .toLowerCase();
      const host = String(req.headers.host || '').toLowerCase();
      const matchesHost =
        originHost === host || (forwardedHost.length > 0 && originHost === forwardedHost);
      if (!matchesHost) {
        return res.status(403).json({ error: 'Origin mismatch rejected.' });
      }
    } catch {
      return res.status(403).json({ error: 'Invalid Origin header.' });
    }
  }
  next();
}

// Sliding-window in-memory rate limiter for AI endpoints
const rateBuckets = new Map<string, { count: number; resetAt: number }>();
function checkAiRateLimit(
  ip: string,
  limitPerMinute = 25
): { allowed: boolean; remaining: number; retryAfterSec: number } {
  const now = Date.now();
  const entry = rateBuckets.get(ip);
  if (!entry || now > entry.resetAt) {
    rateBuckets.set(ip, { count: 1, resetAt: now + 60_000 });
    if (rateBuckets.size > 500) {
      for (const [k, v] of rateBuckets) {
        if (now > v.resetAt) rateBuckets.delete(k);
      }
    }
    return { allowed: true, remaining: limitPerMinute - 1, retryAfterSec: 0 };
  }
  if (entry.count >= limitPerMinute) {
    const retryAfterSec = Math.max(1, Math.ceil((entry.resetAt - now) / 1000));
    return { allowed: false, remaining: 0, retryAfterSec };
  }
  entry.count += 1;
  return { allowed: true, remaining: Math.max(0, limitPerMinute - entry.count), retryAfterSec: 0 };
}

function enforceAiRateLimit(req: express.Request, res: express.Response, next: express.NextFunction) {
  const ip = String(req.ip || req.socket.remoteAddress || 'unknown');
  const limit = 25;
  const result = checkAiRateLimit(ip, limit);
  res.setHeader('X-RateLimit-Limit', String(limit));
  res.setHeader('X-RateLimit-Remaining', String(result.remaining));
  if (!result.allowed) {
    res.setHeader('Retry-After', String(result.retryAfterSec));
    return res.status(429).json({
      error: 'Rate limit reached. Please wait a moment before sending another AI request.',
    });
  }
  next();
}

app.use('/api/gemini', enforceSameOrigin, enforceAiRateLimit);
app.use('/api/search', enforceSameOrigin, enforceAiRateLimit);

// Cached venture embeddings from gemini-embedding-2 (server-side in memory)
let ventureEmbeddingsCache: number[][] | null = null;
let embeddingPromise: Promise<number[][]> | null = null;

async function getVentureEmbeddings(): Promise<number[][]> {
  if (ventureEmbeddingsCache) return ventureEmbeddingsCache;
  if (embeddingPromise) return embeddingPromise;

  embeddingPromise = (async () => {
    const texts = ALL_VENTURES.map(
      (v) => `${v.number}. ${v.title} — ${v.division}. ${v.summary} ${v.thesis}`
    );
    // Batch into chunks to stay comfortably inside API limits
    const chunkSize = 25;
    const allVectors: number[][] = [];
    for (let i = 0; i < texts.length; i += chunkSize) {
      const slice = texts.slice(i, i + chunkSize);
      const result = await ai.models.embedContent({
        model: 'gemini-embedding-2',
        contents: slice,
      });
      const embeddings = result.embeddings ?? [];
      for (const emb of embeddings) {
        allVectors.push(emb.values ?? []);
      }
    }
    if (allVectors.length === ALL_VENTURES.length) {
      ventureEmbeddingsCache = allVectors;
    }
    return allVectors;
  })().finally(() => {
    embeddingPromise = null;
  });

  return embeddingPromise;
}

const ROLE_INSTRUCTIONS: Record<string, string> = {
  strategist:
    'You are the Chief Strategy Officer of Meridian, a growing startup library and venture workspace inspired by Y Combinator Request-for-Startups tracks. Be concise, analytical, concrete, and structured with practical unit economics.',
  aerospace:
    'You are Meridian’s Chief Aerospace & Robotics Architect specializing in reusable launch, orbital manufacturing, space computing, semiconductors, and American-made robotics. Focus on physics, BOM cost, and manufacturing cadence.',
  quant:
    'You are Meridian’s Quantitative Portfolio Manager specializing in AI hedge funds, stablecoin rails, physical AI financing, and capital allocation across our venture library. Quantify tradeoffs clearly.',
  civic:
    'You are Meridian’s Civic, Defense & Compliance Advisor covering government benefits infrastructure, municipal AI, drone swarm defense, human verification, and AI regulatory auditing.',
  bioscience:
    'You are Meridian’s Director of Science, Personalized Medicine & Precision Agriculture. Discuss experimental cycles, diagnostics, eldercare, and low-pesticide systems with scientific precision.',
  executive:
    'You are Meridian’s Autonomous Executive Assistant helping prioritize decisions, draft voice-ready emails, build PRDs, and synthesize operational briefings concisely.',
};

interface ChatTurn {
  role: 'user' | 'assistant';
  text: string;
}

app.post('/api/gemini/chat', async (req, res) => {
  try {
    if (!process.env.GEMINI_API_KEY) {
      return res.status(503).json({
        error: 'Gemini API key is not configured. Check Settings > Secrets.',
      });
    }

    if (!req.body || typeof req.body !== 'object') {
      return res.status(400).json({ error: 'Invalid request body.' });
    }

    const { messages, mode, persona } = req.body as {
      messages?: unknown;
      mode?: unknown;
      persona?: unknown;
    };

    if (!Array.isArray(messages) || messages.length === 0 || messages.length > 24) {
      return res.status(400).json({ error: 'Provide between 1 and 24 chat messages.' });
    }

    const validMessages: ChatTurn[] = [];
    for (const item of messages) {
      if (!item || typeof item !== 'object') {
        return res.status(400).json({ error: 'Each message must be a valid object.' });
      }
      const role = (item as { role?: unknown }).role;
      const text = (item as { text?: unknown }).text;
      if ((role !== 'user' && role !== 'assistant') || typeof text !== 'string') {
        return res.status(400).json({ error: 'Each message must include a valid role and text string.' });
      }
      const cleanText = text.trim();
      if (!cleanText || cleanText.length > 6000) {
        return res.status(400).json({ error: 'Each message must be between 1 and 6,000 characters.' });
      }
      validMessages.push({ role, text: cleanText });
    }

    const allowedModes = new Set(['fast', 'thinking', 'search']);
    const safeMode: 'fast' | 'thinking' | 'search' =
      typeof mode === 'string' && allowedModes.has(mode)
        ? (mode as 'fast' | 'thinking' | 'search')
        : 'thinking';
    const model = safeMode === 'fast' ? 'gemini-3.5-flash-lite' : 'gemini-helium';
    const personaKey =
      typeof persona === 'string' && Object.prototype.hasOwnProperty.call(ROLE_INSTRUCTIONS, persona)
        ? persona
        : 'strategist';
    const systemInstruction = ROLE_INSTRUCTIONS[personaKey];

    const historyLines = validMessages.slice(-12).map((m) => ({
      type: m.role === 'user' ? ('user_input' as const) : ('model_output' as const),
      content: [{ type: 'text' as const, text: m.text }],
    }));

    const params: Parameters<typeof ai.interactions.create>[0] & { stream: false } = {
      model,
      input: historyLines.length === 1 ? validMessages[0].text : historyLines,
      system_instruction: systemInstruction,
      store: false,
      stream: false,
    };

    if (safeMode === 'thinking') {
      params.generation_config = { thinking_level: 'high' };
    } else if (safeMode === 'search') {
      params.tools = [{ type: 'google_search' }];
    }

    const interaction = await ai.interactions.create(params);
    const sources: Array<{ url: string; title?: string }> = [];
    const seenUrls = new Set<string>();
    const thoughtParts: string[] = [];

    for (const step of interaction.steps ?? []) {
      if (step.type === 'thought' && Array.isArray(step.summary)) {
        const textOnly = (step.summary as Array<{ type?: string; text?: string }>)
          .filter((c): c is { type: 'text'; text: string } => c.type === 'text' && typeof c.text === 'string')
          .map((c) => c.text)
          .join('');
        if (textOnly) thoughtParts.push(textOnly);
      } else if (step.type === 'model_output' && Array.isArray(step.content)) {
        for (const block of step.content) {
          if (block.type === 'text' && Array.isArray(block.annotations)) {
            for (const ann of block.annotations) {
              if (ann.type === 'url_citation' && ann.url && !seenUrls.has(ann.url)) {
                seenUrls.add(ann.url);
                sources.push({ url: ann.url, title: ann.title });
              }
            }
          }
        }
      }
    }

    return res.json({
      text: interaction.output_text ?? 'No response text was returned.',
      model,
      mode: safeMode,
      sources,
      thoughtSummary: thoughtParts.join('\n').trim() || undefined,
    });
  } catch (err: unknown) {
    console.error('Chat API error:', err instanceof Error ? err.message : err);
    return res.status(502).json({ error: 'The advisor service is temporarily unavailable. Please try again.' });
  }
});

app.post('/api/gemini/analyze', async (req, res) => {
  try {
    if (!process.env.GEMINI_API_KEY) {
      return res.status(503).json({
        error: 'Gemini API key is not configured. Check Settings > Secrets.',
      });
    }

    if (!req.body || typeof req.body !== 'object') {
      return res.status(400).json({ error: 'Invalid request body.' });
    }

    const { ventureNumber, taskPrompt, memoType } = req.body as {
      ventureNumber?: unknown;
      taskPrompt?: unknown;
      memoType?: unknown;
    };

    const parsedNum = Number(ventureNumber);
    if (!Number.isInteger(parsedNum) || parsedNum < 1 || parsedNum > 67) {
      return res.status(400).json({ error: 'Invalid venture number. Expected an integer between 1 and 67.' });
    }
    const venture = ALL_VENTURES.find((v) => v.number === parsedNum);
    if (!venture) {
      return res.status(400).json({ error: 'Invalid venture number.' });
    }

    const allowedMemos = new Set(['launch', 'risk', 'pitch', 'deal']);
    const safeMemo =
      typeof memoType === 'string' && allowedMemos.has(memoType) ? memoType : 'launch';

    if (taskPrompt !== undefined && typeof taskPrompt !== 'string') {
      return res.status(400).json({ error: 'Task prompt must be a string.' });
    }

    const modePrompts: Record<string, string> = {
      launch: `Deliver a crisp executive memo for Venture #${venture.number}: ${venture.title}. Include: (1) 90-day launch plan, (2) primary technical or regulatory bottleneck, (3) cross-synergy leverage inside our growing startup library, and (4) key metric target.`,
      risk: `Perform a concise risk & compliance audit for Venture #${venture.number}: ${venture.title} (${venture.division}). Cover: (1) top 3 failure modes, (2) regulatory/security controls required, (3) capital risk mitigation, and (4) go/no-go gate metric.`,
      pitch: `Draft a crisp Series-A partner narrative for Venture #${venture.number}: ${venture.title}. Include: (1) the sharp insight, (2) why now, (3) moat via our connected venture network, and (4) 18-month milestone target.`,
      deal: `Prepare an enterprise deal brief for Venture #${venture.number}: ${venture.title}. Cover: (1) buyer persona, (2) 3 sharp discovery questions, (3) likely objections and counters, and (4) recommended pilot scope.`,
    };

    const prompt =
      typeof taskPrompt === 'string' && taskPrompt.trim().length > 0
        ? `Venture #${venture.number}: ${venture.title} (${venture.division}). ${venture.summary}\nTask: ${taskPrompt.trim().slice(0, 1200)}`
        : modePrompts[safeMemo];

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: prompt,
      system_instruction:
        'You are the Chief Operating Strategist for Meridian. Write crisp, realistic, actionable startup execution memos in plain Markdown (max 240 words).',
      store: false,
    });

    return res.json({
      text: interaction.output_text ?? '',
      model: 'gemini-helium',
      memoType: safeMemo,
    });
  } catch (err: unknown) {
    console.error('Analyze API error:', err instanceof Error ? err.message : err);
    return res.status(502).json({ error: 'Analysis could not be completed right now. Please try again.' });
  }
});

app.post('/api/gemini/form-questions', async (req, res) => {
  try {
    if (!process.env.GEMINI_API_KEY) {
      return res.status(503).json({
        error: 'Gemini API key is not configured. Check Settings > Secrets.',
      });
    }
    if (!req.body || typeof req.body !== 'object') {
      return res.status(400).json({ error: 'Invalid request body.' });
    }
    const { ventureNumber, formTitle } = req.body as {
      ventureNumber?: unknown;
      formTitle?: unknown;
    };
    const parsedNum = Number(ventureNumber);
    if (!Number.isInteger(parsedNum) || parsedNum < 1 || parsedNum > 67) {
      return res.status(400).json({ error: 'Invalid venture number. Expected an integer between 1 and 67.' });
    }
    const venture = ALL_VENTURES.find((v) => v.number === parsedNum);
    if (!venture) {
      return res.status(400).json({ error: 'Invalid venture number.' });
    }
    if (formTitle !== undefined && typeof formTitle !== 'string') {
      return res.status(400).json({ error: 'Form title must be a string.' });
    }
    const safeTitle = (typeof formTitle === 'string' ? formTitle : '').trim().slice(0, 160) || `${venture.title} Intake`;
    const interaction = await ai.interactions.create({
      model: 'gemini-3.5-flash-lite',
      input: `Generate exactly 4 concise, high-signal intake form questions for a Google Form titled "${safeTitle}" linked to Venture #${venture.number}: ${venture.title} (${venture.summary}). Return ONLY a valid JSON array of 4 plain strings, with no markdown fences.`,
      system_instruction:
        'Return only a JSON array of 4 concise plain-text survey questions. No preamble, no markdown code blocks.',
      store: false,
    });
    const raw = (interaction.output_text ?? '').trim().replace(/^```(?:json)?\s*|\s*```$/g, '');
    let questions: string[] = [];
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        questions = parsed
          .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
          .map((q) => q.trim().slice(0, 220))
          .slice(0, 4);
      }
    } catch {
      questions = raw
        .split('\n')
        .map((l) => l.replace(/^\d+[\).\-\s]+/, '').trim())
        .filter((l) => l.length > 8)
        .slice(0, 4);
    }
    if (questions.length === 0) {
      return res.status(502).json({ error: 'Could not generate intake questions. Please try again.' });
    }
    return res.json({ questions, model: 'gemini-3.5-flash-lite' });
  } catch (err: unknown) {
    console.error('Form questions API error:', err instanceof Error ? err.message : err);
    return res.status(502).json({ error: 'Question drafting is temporarily unavailable. Please try again.' });
  }
});

app.post('/api/gemini/score-idea', async (req, res) => {
  try {
    if (!process.env.GEMINI_API_KEY) {
      return res.status(503).json({
        error: 'Gemini API key is not configured. Check Settings > Secrets.',
      });
    }
    if (!req.body || typeof req.body !== 'object') {
      return res.status(400).json({ error: 'Invalid request body.' });
    }
    const { title, division, summary } = req.body as {
      title?: unknown;
      division?: unknown;
      summary?: unknown;
    };
    const cleanTitle = typeof title === 'string' ? title.trim().slice(0, 120) : '';
    const cleanDivision = typeof division === 'string' ? division.trim().slice(0, 80) : 'General';
    const cleanSummary = typeof summary === 'string' ? summary.trim().slice(0, 600) : '';
    if (!cleanTitle || cleanSummary.length < 10) {
      return res.status(400).json({ error: 'Provide an idea title and a concise summary (at least 10 characters).' });
    }

    const interaction = await ai.interactions.create({
      model: 'gemini-3.5-flash-lite',
      input: `Score this startup pitch like a pragmatic Y Combinator partner.\nTitle: ${cleanTitle}\nDivision: ${cleanDivision}\nPitch: ${cleanSummary}\n\nReturn ONLY valid JSON with no markdown fences:\n{"score": <integer 1-100>, "verdict": "<crisp 2-3 sentence VC critique covering buyer urgency, defensibility, and biggest risk, max 420 chars>"}`,
      system_instruction: 'Return ONLY valid JSON with integer "score" (1-100) and string "verdict" (max 420 chars). No markdown fences, no extra keys.',
      store: false,
    });

    const raw = (interaction.output_text ?? '').trim().replace(/^```(?:json)?\s*|\s*```$/g, '');
    let score = 72;
    let verdict = raw.slice(0, 420);
    try {
      const parsed = JSON.parse(raw) as { score?: unknown; verdict?: unknown };
      if (typeof parsed.score === 'number' && Number.isFinite(parsed.score)) {
        score = Math.max(1, Math.min(100, Math.round(parsed.score)));
      }
      if (typeof parsed.verdict === 'string' && parsed.verdict.trim().length > 0) {
        verdict = parsed.verdict.trim().slice(0, 560);
      }
    } catch {
      const numMatch = raw.match(/\b([1-9][0-9]?|100)\b/);
      if (numMatch) score = Math.max(1, Math.min(100, Number(numMatch[1])));
      if (!verdict) verdict = 'Evaluated thesis — sharpen the initial buyer wedge and distribution advantage.';
    }

    return res.json({ score, verdict, model: 'gemini-3.5-flash-lite' });
  } catch (err: unknown) {
    console.error('Score idea API error:', err instanceof Error ? err.message : err);
    return res.status(502).json({ error: 'Live scoring is temporarily unavailable. Please try again.' });
  }
});

app.post('/api/search/semantic', async (req, res) => {
  try {
    if (!process.env.GEMINI_API_KEY) {
      return res.status(503).json({
        error: 'Gemini API key is not configured. Check Settings > Secrets.',
      });
    }

    if (!req.body || typeof req.body.query !== 'string') {
      return res.status(400).json({ error: 'Search query must be a non-empty string.' });
    }

    const queryText = req.body.query.trim();
    if (!queryText || queryText.length > 500) {
      return res.status(400).json({ error: 'Search query must be between 1 and 500 characters.' });
    }

    const [queryResult, ventureVectors] = await Promise.all([
      ai.models.embedContent({
        model: 'gemini-embedding-2',
        contents: [queryText],
      }),
      getVentureEmbeddings(),
    ]);

    const qVec = queryResult.embeddings?.[0]?.values ?? [];
    if (qVec.length === 0 || ventureVectors.length !== ALL_VENTURES.length) {
      return res.status(502).json({ error: 'Semantic search is temporarily unavailable. Please try again.' });
    }

    const ranked = ALL_VENTURES.map((v, idx) => ({
      number: v.number,
      score: Math.round(cosineSimilarity(qVec, ventureVectors[idx]) * 1000) / 1000,
    })).sort((a, b) => b.score - a.score);

    return res.json({
      model: 'gemini-embedding-2',
      matches: ranked.slice(0, 12),
    });
  } catch (err: unknown) {
    console.error('Semantic search error:', err instanceof Error ? err.message : err);
    return res.status(502).json({ error: 'Semantic search is temporarily unavailable. Please try again.' });
  }
});

app.post('/api/gemini/image', (_req, res) => {
  return res.status(402).json({
    error:
      'High-resolution AI raster generation uses paid image models. Select a billing-enabled API key in Settings > Secrets, or use the built-in Blueprint Renderer below.',
    requiresPaidKey: true,
  });
});

interface YcNewsStory {
  id: string;
  title: string;
  url: string;
  hnUrl: string;
  author: string;
  points: number;
  comments: number;
  createdAt: string;
}

type NewsTopic = 'launches' | 'yc' | 'lessons';
const ycNewsCache = new Map<NewsTopic, { fetchedAt: number; stories: YcNewsStory[] }>();

function sanitizeHttpsUrl(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed.startsWith('https://')) return null;
  try {
    const u = new URL(trimmed);
    return u.protocol === 'https:' ? u.toString().slice(0, 500) : null;
  } catch {
    return null;
  }
}

const OFFICIAL_YC_FALLBACK_LINKS = [
  { label: 'Official YC Request for Startups', url: 'https://www.ycombinator.com/rfs' },
  { label: 'YC Startup Library', url: 'https://www.ycombinator.com/library' },
  { label: 'YC Company Directory', url: 'https://www.ycombinator.com/companies' },
  { label: 'Hacker News', url: 'https://news.ycombinator.com/' },
];

const OFF_TOPIC_NEWS_RE =
  /\b(strike on|military|missile|airstrike|bombing|election|senate|congress|trump|biden|putin|ukraine|gaza|israel|iran|cuba|tariff|supreme court|indictment|ceasefire|war\b|politics)\b/i;

function isRelevantNewsTitle(title: string, topic: NewsTopic): boolean {
  if (title.length <= 6) return false;
  if (OFF_TOPIC_NEWS_RE.test(title)) return false;
  const t = title.toLowerCase();
  if (topic === 'launches') {
    return (
      t.startsWith('launch hn') ||
      t.startsWith('show hn') ||
      /\b(yc|y combinator|startup|saas|ai agent|open source|api|developer|llm|devtools|platform|beta)\b/.test(t)
    );
  }
  if (topic === 'yc') {
    return /\b(yc|y combinator|request for startups|demo day|garry tan|paul graham|startup school|batch|founder)\b/.test(t);
  }
  return /\b(post-?mortem|startup|shutdown|lessons|failure|founder|outage|lessons learned|pivot|closed)\b/.test(t);
}

app.get('/api/news/yc', async (req, res) => {
  const rawTopic = typeof req.query.topic === 'string' ? req.query.topic : 'launches';
  const topic: NewsTopic =
    rawTopic === 'yc' || rawTopic === 'lessons' ? rawTopic : 'launches';

  const now = Date.now();
  const cachedEntry = ycNewsCache.get(topic);
  if (cachedEntry && now - cachedEntry.fetchedAt < 10 * 60_000 && cachedEntry.stories.length > 0) {
    return res.json({
      source: 'Hacker News (Official Y Combinator API)',
      topic,
      liveAvailable: true,
      cached: true,
      stale: false,
      fetchedAt: new Date(cachedEntry.fetchedAt).toISOString(),
      stories: cachedEntry.stories,
    });
  }

  try {
    type HnHit = {
      objectID?: string;
      title?: string;
      url?: string;
      author?: string;
      points?: number;
      num_comments?: number;
      created_at?: string;
    };

    const fetchHnHits = async (url: string): Promise<HnHit[]> => {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 7500);
      try {
        const resp = await fetch(url, {
          signal: controller.signal,
          headers: { Accept: 'application/json', 'User-Agent': 'meridian-app' },
        });
        if (!resp.ok) return [];
        const payload = (await resp.json()) as { hits?: HnHit[] };
        return Array.isArray(payload.hits) ? payload.hits : [];
      } catch {
        return [];
      } finally {
        clearTimeout(timer);
      }
    };

    const collectHits = async (urls: string[]): Promise<HnHit[]> => {
      const results = await Promise.allSettled(urls.map((u) => fetchHnHits(u)));
      const merged: HnHit[] = [];
      for (const r of results) {
        if (r.status === 'fulfilled') merged.push(...r.value);
      }
      return merged;
    };

    const twoYearsAgoSec = Math.floor((Date.now() - 730 * 86_400_000) / 1000);
    const threeYearsAgoSec = Math.floor((Date.now() - 1095 * 86_400_000) / 1000);
    let combined: HnHit[] = [];
    if (topic === 'lessons') {
      combined = await collectHits([
        `https://hn.algolia.com/api/v1/search_by_date?query=startup%20postmortem&tags=story&hitsPerPage=12&numericFilters=points%3E5,created_at_i%3E${threeYearsAgoSec}`,
        `https://hn.algolia.com/api/v1/search?query=startup%20lessons%20shutdown&tags=story&hitsPerPage=12&numericFilters=points%3E15,created_at_i%3E${threeYearsAgoSec}`,
        `https://hn.algolia.com/api/v1/search_by_date?query=postmortem&tags=story&hitsPerPage=10&numericFilters=points%3E15,created_at_i%3E${twoYearsAgoSec}`,
      ]);
    } else if (topic === 'yc') {
      combined = await collectHits([
        `https://hn.algolia.com/api/v1/search_by_date?query=Y%20Combinator&tags=story&hitsPerPage=14&numericFilters=points%3E10,created_at_i%3E${twoYearsAgoSec}`,
        `https://hn.algolia.com/api/v1/search?query=Request%20for%20Startups&tags=story&hitsPerPage=10&numericFilters=points%3E5,created_at_i%3E${threeYearsAgoSec}`,
      ]);
    } else {
      combined = await collectHits([
        'https://hn.algolia.com/api/v1/search_by_date?query=%22Launch%20HN%22&tags=story&hitsPerPage=14',
        'https://hn.algolia.com/api/v1/search_by_date?query=%22Show%20HN%22&tags=story&hitsPerPage=14&numericFilters=points%3E10',
      ]);
    }

    const seenIds = new Set<string>();
    const seenTitles = new Set<string>();
    const stories: YcNewsStory[] = [];
    for (const h of combined) {
      if (typeof h.objectID !== 'string' || typeof h.title !== 'string') continue;
      const cleanTitle = h.title.trim();
      if (!isRelevantNewsTitle(cleanTitle, topic)) continue;
      const normTitle = cleanTitle.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 48);
      if (seenIds.has(h.objectID) || seenTitles.has(normTitle)) continue;
      seenIds.add(h.objectID);
      seenTitles.add(normTitle);
      const hnUrl = `https://news.ycombinator.com/item?id=${encodeURIComponent(h.objectID)}`;
      stories.push({
        id: String(h.objectID),
        title: cleanTitle.slice(0, 180),
        url: sanitizeHttpsUrl(h.url) ?? hnUrl,
        hnUrl,
        author: String(h.author ?? 'founder').slice(0, 60),
        points: Math.max(0, Number(h.points ?? 0)),
        comments: Math.max(0, Number(h.num_comments ?? 0)),
        createdAt: typeof h.created_at === 'string' ? h.created_at : new Date().toISOString(),
      });
      if (stories.length >= 9) break;
    }

    if (stories.length > 0) {
      ycNewsCache.set(topic, { fetchedAt: now, stories });
      return res.json({
        source: 'Hacker News (Official Y Combinator API)',
        topic,
        liveAvailable: true,
        cached: false,
        stale: false,
        fetchedAt: new Date(now).toISOString(),
        stories,
      });
    }

    // Serve last-known good stories if upstream temporarily returns empty
    if (cachedEntry && cachedEntry.stories.length > 0) {
      return res.json({
        source: 'Hacker News (Cached Snapshot)',
        topic,
        liveAvailable: false,
        cached: true,
        stale: true,
        message: 'Live updates are temporarily unavailable — showing the most recent cached snapshot.',
        fetchedAt: new Date(cachedEntry.fetchedAt).toISOString(),
        stories: cachedEntry.stories,
        officialSources: OFFICIAL_YC_FALLBACK_LINKS,
      });
    }

    return res.json({
      source: 'Official Y Combinator Sources',
      topic,
      liveAvailable: false,
      cached: false,
      stale: false,
      message: 'Live Hacker News / YC updates are temporarily unavailable. Use the official Y Combinator resources below.',
      fetchedAt: new Date(now).toISOString(),
      stories: [],
      officialSources: OFFICIAL_YC_FALLBACK_LINKS,
    });
  } catch (err: unknown) {
    console.warn('YC News fetch skipped:', err instanceof Error ? err.message : err);
    if (cachedEntry && cachedEntry.stories.length > 0) {
      return res.json({
        source: 'Hacker News (Cached Snapshot)',
        topic,
        liveAvailable: false,
        cached: true,
        stale: true,
        message: 'Live updates are temporarily unavailable — showing the most recent cached snapshot.',
        fetchedAt: new Date(cachedEntry.fetchedAt).toISOString(),
        stories: cachedEntry.stories,
        officialSources: OFFICIAL_YC_FALLBACK_LINKS,
      });
    }
    return res.json({
      source: 'Official Y Combinator Sources',
      topic,
      liveAvailable: false,
      cached: false,
      stale: false,
      message: 'Live Hacker News / YC updates are temporarily unavailable. Browse official Y Combinator resources below.',
      fetchedAt: new Date(now).toISOString(),
      stories: [],
      officialSources: OFFICIAL_YC_FALLBACK_LINKS,
    });
  }
});

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, ventures: ALL_VENTURES.length });
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';
  const port = Number(process.env.PORT ?? 3000);
  const httpServer = http.createServer(app);

  if (!isProd) {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build not found. Run npm run build first.');
      }
    });
  }

  httpServer.listen(port, '0.0.0.0', () => {
    console.log(`Meridian server running on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Meridian server:', err);
  process.exit(1);
});
