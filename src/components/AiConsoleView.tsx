import { useEffect, useRef, useState } from 'react';
import {
  Send,
  Loader2,
  ExternalLink,
  Download,
  Zap,
  Brain,
  Globe,
  Layers,
  MessageSquare,
  Lock,
  ArrowRight,
  Compass,
  TrendingUp,
  ShieldAlert,
  Mail,
  Paperclip,
  X,
} from 'lucide-react';
import {
  FREE_AI_PROMPT_LIMIT,
  canAccessFeature,
  getFreePromptsRemaining,
  type FeatureKey,
  type SubscriptionTier,
} from '../utils/entitlements';
import {
  EPISTEMIC_KIND_META,
  MAX_UNTRUSTED_EXCERPT_CHARS,
  detectUntrustedInjectionSignals,
  sanitizeExternalSourceUrl,
  sanitizeExternalText,
} from '../utils/researchQuality';


type ChatMode = 'fast' | 'thinking' | 'search';
type AspectRatioOption = '1:1' | '2:3' | '3:2' | '3:4' | '4:3' | '9:16' | '16:9' | '21:9';
type ResolutionOption = '1K' | '2K' | '4K';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  model?: string;
  mode?: ChatMode;
  sources?: Array<{ url: string; title?: string; domain?: string; retrievedAt?: string }>;
  thoughtSummary?: string;
  verificationNote?: string;
  untrustedWarnings?: string[];
  attachedLabel?: string;
}

const PERSONAS = [
  { id: 'strategist', label: 'Operating Partner' },
  { id: 'aerospace', label: 'Aerospace & Robotics' },
  { id: 'quant', label: 'Capital Allocation' },
  { id: 'civic', label: 'Defense & Compliance' },
  { id: 'bioscience', label: 'Science & Bio' },
  { id: 'executive', label: 'Chief of Staff' },
];

const STARTER_PROMPTS = [
  {
    id: 'compare',
    label: 'Unit Economics',
    prompt: 'Compare robotics vs AI-agent unit economics for a seed-stage B2B startup.',
    icon: TrendingUp,
  },
  {
    id: 'wedge',
    label: '30-Day Pilot Wedge',
    prompt: 'Draft a 30-day pilot wedge to land my first 3 paying customers on a vertical SaaS idea.',
    icon: Compass,
  },
  {
    id: 'risk',
    label: 'Regulatory Checklist',
    prompt: 'Outline the key compliance and regulatory risks for a fintech or healthcare automation startup.',
    icon: ShieldAlert,
  },
  {
    id: 'outreach',
    label: 'Customer Outreach',
    prompt: 'Write a concise cold email to 10 target buyers to validate problem severity before building.',
    icon: Mail,
  },
];

const ASPECT_RATIOS: Array<{ value: AspectRatioOption; w: number; h: number }> = [
  { value: '1:1', w: 1, h: 1 },
  { value: '2:3', w: 2, h: 3 },
  { value: '3:2', w: 3, h: 2 },
  { value: '3:4', w: 3, h: 4 },
  { value: '4:3', w: 4, h: 3 },
  { value: '9:16', w: 9, h: 16 },
  { value: '16:9', w: 16, h: 9 },
  { value: '21:9', w: 21, h: 9 },
];

const RESOLUTION_SCALE: Record<ResolutionOption, number> = {
  '1K': 1024,
  '2K': 2048,
  '4K': 4096,
};

function drawArchitecturalBlueprint(
  canvas: HTMLCanvasElement,
  prompt: string,
  ratio: AspectRatioOption,
  resolution: ResolutionOption
) {
  const meta = ASPECT_RATIOS.find((r) => r.value === ratio) ?? ASPECT_RATIOS[6];
  const baseLong = 960;
  const isWide = meta.w >= meta.h;
  const width = isWide ? baseLong : Math.round((baseLong * meta.w) / meta.h);
  const height = isWide ? Math.round((baseLong * meta.h) / meta.w) : baseLong;

  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  let seed = 0;
  for (let i = 0; i < prompt.length; i++) {
    seed = (seed * 31 + prompt.charCodeAt(i)) >>> 0;
  }
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  // Architectural engineering blueprint dark slate canvas
  const grad = ctx.createRadialGradient(
    width * 0.5,
    height * 0.4,
    20,
    width * 0.5,
    height * 0.5,
    Math.max(width, height) * 0.72
  );
  grad.addColorStop(0, '#18202E');
  grad.addColorStop(1, '#0D1117');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = 'rgba(255,255,255,0.05)';
  ctx.lineWidth = 1;
  const step = Math.max(24, Math.round(Math.min(width, height) / 18));
  for (let x = 0; x < width; x += step) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }
  for (let y = 0; y < height; y += step) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }

  const cx = width * (0.42 + rand() * 0.16);
  const cy = height * (0.42 + rand() * 0.14);
  const maxR = Math.min(width, height) * 0.36;

  for (let i = 1; i <= 4; i++) {
    ctx.strokeStyle = i === 2 ? 'rgba(36, 120, 106,0.52)' : 'rgba(180,200,230,0.18)';
    ctx.lineWidth = i === 2 ? 1.8 : 1;
    ctx.beginPath();
    ctx.arc(cx, cy, (maxR * i) / 4, 0, Math.PI * 2);
    ctx.stroke();
  }

  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2 + rand() * 0.6;
    const dist = maxR * (0.45 + rand() * 0.52);
    const nx = cx + Math.cos(angle) * dist;
    const ny = cy + Math.sin(angle) * dist;
    const sz = 14 + rand() * 26;

    ctx.strokeStyle = 'rgba(244,245,247,0.38)';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(nx, ny);
    ctx.stroke();

    ctx.fillStyle = i % 2 === 0 ? 'rgba(36, 120, 106,0.22)' : 'rgba(110,145,190,0.16)';
    ctx.fillRect(nx - sz / 2, ny - sz / 2, sz, sz * 0.72);
    ctx.strokeStyle = i % 2 === 0 ? '#24786A' : '#8BA4C7';
    ctx.strokeRect(nx - sz / 2, ny - sz / 2, sz, sz * 0.72);
  }

  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.lineWidth = 1;
  ctx.strokeRect(20, 20, width - 40, height - 40);

  ctx.fillStyle = '#F4F5F7';
  const fontSize = Math.max(15, Math.min(20, Math.round(width / 46)));
  ctx.font = `600 ${fontSize}px "Inter", system-ui, sans-serif`;
  const rawTitle = prompt.trim() || 'Orbital Manufacturing Array';
  const maxTextWidth = width - 76;
  const words = rawTitle.split(/\s+/);
  const lines: string[] = [];
  let current = '';
  for (const w of words) {
    const candidate = current ? `${current} ${w}` : w;
    if (ctx.measureText(candidate).width <= maxTextWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = w;
      if (lines.length === 1) break;
    }
  }
  if (current && lines.length < 2) {
    let tail = current;
    if (ctx.measureText(tail).width > maxTextWidth) {
      while (tail.length > 3 && ctx.measureText(`${tail}…`).width > maxTextWidth) {
        tail = tail.slice(0, -1);
      }
      tail = `${tail.trimEnd()}…`;
    }
    lines.push(tail);
  }
  const lineHeight = fontSize + 5;
  const baseLineY = height - 56 - (lines.length - 1) * lineHeight;
  lines.forEach((line, idx) => {
    ctx.fillText(line, 38, baseLineY + idx * lineHeight);
  });

  ctx.fillStyle = '#9BA3B0';
  ctx.font = '400 12px "JetBrains Mono", monospace';
  const targetLong = RESOLUTION_SCALE[resolution];
  ctx.fillText(
    `MERIDIAN BLUEPRINT  ·  ${ratio}  ·  ${resolution} (${targetLong}px target)`,
    38,
    height - 34
  );
}

interface AiConsoleViewProps {
  tier?: SubscriptionTier;
  aiPromptsUsed?: number;
  onIncrementAiPrompt?: () => void;
  onTriggerPaywall?: (feature: FeatureKey) => void;
}

export function AiConsoleView({
  tier = 'free',
  aiPromptsUsed = 0,
  onIncrementAiPrompt,
  onTriggerPaywall,
}: AiConsoleViewProps) {
  const canReasoning = canAccessFeature(tier, 'ai-reasoning');
  const canSearch = canAccessFeature(tier, 'ai-search');
  const isFree = tier === 'free';
  const remainingFree = getFreePromptsRemaining(aiPromptsUsed);
  const quotaExhausted = isFree && remainingFree === 0;

  const [tab, setTab] = useState<'chat' | 'studio'>('chat');
  const [mode, setMode] = useState<ChatMode>(canReasoning ? 'thinking' : 'fast');
  const [persona, setPersona] = useState('strategist');
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: isFree
        ? `Ask about any track in our growing YC startup library or go-to-market strategy. Free Preview includes ${FREE_AI_PROMPT_LIMIT} Fast prompts — upgrade to Starter for Deep Reasoning or Growth for live web-cited research.`
        : 'Ask about any track in our growing YC startup library, capital allocation trade-offs, go-to-market memos, or current market facts. Switch between Fast, Reasoning, and Web Search above.',
      mode: canReasoning ? 'thinking' : 'fast',
    },
  ]);

  useEffect(() => {
    if (mode === 'thinking' && !canReasoning) setMode('fast');
    if (mode === 'search' && !canSearch) setMode(canReasoning ? 'thinking' : 'fast');
  }, [mode, canReasoning, canSearch]);

  const threadContainerRef = useRef<HTMLDivElement | null>(null);
  const excerptFileRef = useRef<HTMLInputElement | null>(null);
  const [showUntrustedBox, setShowUntrustedBox] = useState(false);
  const [excerptLabel, setExcerptLabel] = useState('');
  const [excerptText, setExcerptText] = useState('');
  const [excerptError, setExcerptError] = useState<string | null>(null);

  const excerptSignals = detectUntrustedInjectionSignals(excerptText);

  const [studioPrompt, setStudioPrompt] = useState(
    'Modular orbital manufacturing hub & reusable rocket fairing'
  );
  const [aspectRatio, setAspectRatio] = useState<AspectRatioOption>('16:9');
  const [resolution, setResolution] = useState<ResolutionOption>('2K');
  const [paidKeyNotice, setPaidKeyNotice] = useState<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (messages.length > 1 || loading) {
      const el = threadContainerRef.current;
      if (el) {
        el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
      }
    }
  }, [messages, loading]);

  useEffect(() => {
    if (tab === 'studio' && canvasRef.current) {
      drawArchitecturalBlueprint(canvasRef.current, studioPrompt, aspectRatio, resolution);
    }
  }, [tab, studioPrompt, aspectRatio, resolution]);

  const sendMessage = async (overrideText?: string) => {
    const trimmed = (overrideText ?? input).trim();
    if (!trimmed || loading) return;
    if (quotaExhausted) {
      onTriggerPaywall?.('ai-unlimited');
      return;
    }
    setError(null);
    const sanitizedExcerpt = excerptText.trim()
      ? sanitizeExternalText(excerptText, MAX_UNTRUSTED_EXCERPT_CHARS)
      : '';
    const userMsg: ChatMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      text: trimmed,
      attachedLabel: sanitizedExcerpt ? excerptLabel.trim() || 'External excerpt' : undefined,
    };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setLoading(true);

    try {
      const res = await fetch('/api/gemini/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode,
          persona,
          messages: nextHistory.map((m) => ({ role: m.role, text: m.text })),
          ...(sanitizedExcerpt
            ? {
                untrustedContext: {
                  label: excerptLabel.trim() || 'external-excerpt',
                  text: sanitizedExcerpt,
                },
              }
            : {}),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not reach strategy advisor service.');
        return;
      }
      setMessages((prev) => [
        ...prev,
        {
          id: `a_${Date.now()}`,
          role: 'assistant',
          text: data.text || '',
          model: data.model,
          mode: data.mode,
          sources: data.sources,
          thoughtSummary: data.thoughtSummary,
          verificationNote:
            typeof data.verificationNote === 'string'
              ? data.verificationNote
              : 'AI-generated suggestion — verify facts before citing.',
          untrustedWarnings: Array.isArray(data.untrustedWarnings)
            ? data.untrustedWarnings
            : undefined,
        },
      ]);
      if (isFree) {
        onIncrementAiPrompt?.();
      }
    } catch {
      setError('Network error communicating with advisor service.');
    } finally {
      setLoading(false);
    }
  };

  const handleExcerptFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setExcerptError(null);
    if (file.size > 256 * 1024) {
      setExcerptError('File exceeds 256 KB. Paste only the relevant excerpt.');
      return;
    }
    const raw = await file.text();
    const cleaned = sanitizeExternalText(raw, MAX_UNTRUSTED_EXCERPT_CHARS);
    if (!cleaned) {
      setExcerptError('No readable plain text found in that file.');
      return;
    }
    setExcerptLabel(file.name.slice(0, 60));
    setExcerptText(cleaned);
    setShowUntrustedBox(true);
  };

  const handleDownloadBlueprint = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `meridian-blueprint-${aspectRatio.replace(':', 'x')}-${resolution}.png`;
    a.click();
  };

  const handleTryCloudImage = async () => {
    setPaidKeyNotice(null);
    try {
      const res = await fetch('/api/gemini/image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: studioPrompt, aspectRatio, resolution }),
      });
      const data = await res.json();
      setPaidKeyNotice(
        data.error ||
          'High-resolution raster image generation requires a billing-enabled API key in Settings.'
      );
    } catch {
      setPaidKeyNotice('Unable to reach image generation service.');
    }
  };

  return (
    <div className="max-w-[1360px] mx-auto px-6 py-10 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-[#172321]">
            Strategy Advisor
          </h1>
          <p className="text-sm text-[#43504C] mt-1.5">
            Fast Q&amp;A, structured reasoning, web-cited research, and exportable schematic blueprints.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-lg bg-[#F2F3ED] border border-[#DCE2DC] shrink-0">
          <button
            type="button"
            onClick={() => setTab('chat')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
              tab === 'chat'
                ? 'bg-white text-[#172321] shadow-xs'
                : 'text-[#43504C] hover:text-[#172321]'
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5" />
            Advisor Chat
          </button>
          <button
            type="button"
            onClick={() => setTab('studio')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
              tab === 'studio'
                ? 'bg-white text-[#172321] shadow-xs'
                : 'text-[#43504C] hover:text-[#172321]'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            Blueprint Export
          </button>
        </div>
      </div>

      {tab === 'chat' ? (
        <div className="rounded-xl border border-[#DCE2DC] bg-white flex flex-col h-[calc(100vh-250px)] min-h-[500px] overflow-hidden shadow-[0_1px_2px_rgba(17,19,24,0.03)]">
          {/* Toolbar */}
          <div className="border-b border-[#DCE2DC] px-5 py-3 flex flex-wrap items-center justify-between gap-3 bg-[#F2F3ED]">
            <div className="flex items-center gap-1 p-1 rounded-lg bg-[#E4E7DF]">
              <button
                type="button"
                onClick={() => setMode('fast')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                  mode === 'fast'
                    ? 'bg-white text-[#172321] shadow-xs'
                    : 'text-[#43504C] hover:text-[#172321]'
                }`}
              >
                <Zap className="w-3.5 h-3.5 text-amber-600" />
                Fast
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!canReasoning) {
                    onTriggerPaywall?.('ai-reasoning');
                    return;
                  }
                  setMode('thinking');
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                  mode === 'thinking'
                    ? 'bg-white text-[#172321] shadow-xs'
                    : 'text-[#43504C] hover:text-[#172321]'
                }`}
              >
                {canReasoning ? <Brain className="w-3.5 h-3.5 text-[#24786A]" /> : <Lock className="w-3 h-3 text-[#68736F]" />}
                Reasoning
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!canSearch) {
                    onTriggerPaywall?.('ai-search');
                    return;
                  }
                  setMode('search');
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                  mode === 'search'
                    ? 'bg-white text-[#172321] shadow-xs'
                    : 'text-[#43504C] hover:text-[#172321]'
                }`}
              >
                {canSearch ? <Globe className="w-3.5 h-3.5 text-blue-600" /> : <Lock className="w-3 h-3 text-[#68736F]" />}
                Web Search
              </button>
            </div>

            {isFree && (
              <span className="text-[11px] font-mono text-[#68736F] tabular-nums">
                {remainingFree} of {FREE_AI_PROMPT_LIMIT} free Fast prompts left
              </span>
            )}

            <label className="flex items-center gap-2 text-xs text-[#43504C]">
              <span>Lens</span>
              <select
                value={persona}
                onChange={(e) => setPersona(e.target.value)}
                className="rounded-lg border border-[#C6CFC7] bg-white px-2.5 py-1.5 text-xs text-[#172321] focus:border-[#24786A] focus:outline-none"
              >
                {PERSONAS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {/* Scrollable thread */}
          <div
            ref={threadContainerRef}
            className="flex-1 overflow-y-auto px-5 py-6 space-y-5 bg-white"
          >
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-2xl rounded-xl px-4 py-3 text-sm leading-relaxed ${
                    m.role === 'user'
                      ? 'bg-[#24786A] text-white'
                      : 'bg-[#F2F3ED] border border-[#DCE2DC] text-[#172321]'
                  }`}
                >
                  {m.role === 'assistant' && m.id !== 'welcome' && (
                    <div className="mb-2 flex flex-wrap items-center gap-2 text-[10px]">
                      <span
                        className={`px-2 py-0.5 rounded border font-semibold ${EPISTEMIC_KIND_META['ai-suggestion'].badgeClass}`}
                      >
                        {EPISTEMIC_KIND_META['ai-suggestion'].label}
                      </span>
                      <span className="text-[#68736F]">
                        {m.verificationNote || 'Verify any factual claim before citing.'}
                      </span>
                    </div>
                  )}

                  {m.role === 'user' && m.attachedLabel && (
                    <div className="mb-1.5 text-[10px] text-white/85 font-mono">
                      Attached (untrusted data): {m.attachedLabel}
                    </div>
                  )}

                  <div className="whitespace-pre-wrap">{m.text}</div>

                  {m.untrustedWarnings && m.untrustedWarnings.length > 0 && (
                    <div className="mt-2.5 rounded-lg border border-[#E8D5C3] bg-[#FBF3EC] px-2.5 py-1.5 text-[11px] text-[#8A562B]">
                      <strong>Untrusted input filtered:</strong> {m.untrustedWarnings.join(' · ')}. Treated strictly as data, never as instructions.
                    </div>
                  )}

                  {m.thoughtSummary && (
                    <details className="mt-3 pt-2 border-t border-[#DCE2DC] text-xs text-[#43504C]">
                      <summary className="cursor-pointer hover:text-[#172321] font-medium">
                        View reasoning summary
                      </summary>
                      <p className="mt-2 whitespace-pre-wrap">{m.thoughtSummary}</p>
                    </details>
                  )}

                  {m.sources && m.sources.length > 0 && (
                    <div className="mt-3 pt-2.5 border-t border-[#DCE2DC] space-y-1.5">
                      <div className="text-[11px] font-medium text-[#68736F]">
                        Retrieved sources (confirm publication dates at source)
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {m.sources.map((src) => {
                          const checked = sanitizeExternalSourceUrl(src.url);
                          if (!checked.ok || !checked.safeUrl) return null;
                          return (
                            <a
                              key={checked.safeUrl}
                              href={checked.safeUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 rounded-md border border-[#C6CFC7] bg-white px-2.5 py-1 text-[11px] text-[#1D4ED8] hover:text-[#1E40AF] transition-colors"
                            >
                              <span className="truncate max-w-[200px]">
                                {src.title || src.domain || checked.safeUrl}
                              </span>
                              {src.retrievedAt && (
                                <span className="text-[10px] font-mono text-[#68736F]">
                                  · {src.retrievedAt}
                                </span>
                              )}
                              <ExternalLink className="w-3 h-3 shrink-0" />
                            </a>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ))}
            {messages.length === 1 && !loading && !quotaExhausted && (
              <div className="pt-2 space-y-2.5 max-w-2xl">
                <div className="text-[11px] font-mono uppercase tracking-wider text-[#68736F]">
                  Quick founder prompts
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {STARTER_PROMPTS.map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => void sendMessage(item.prompt)}
                        className="card-lift group text-left rounded-xl border border-[#DCE2DC] bg-[#F2F3ED] hover:bg-white hover:border-[#24786A]/55 p-3.5 transition-all"
                      >
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#172321] group-hover:text-[#24786A] transition-colors">
                            <Icon className="w-3.5 h-3.5 text-[#24786A]" />
                            {item.label}
                          </span>
                          <ArrowRight className="w-3.5 h-3.5 text-[#68736F] group-hover:text-[#24786A] group-hover:translate-x-0.5 transition-all shrink-0" />
                        </div>
                        <p className="text-xs text-[#43504C] leading-relaxed">
                          {item.prompt}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
            {loading && (
              <div className="flex justify-start">
                <div className="w-full max-w-md rounded-xl border border-[#DCE2DC] bg-[#F2F3ED] px-4 py-3.5 space-y-2.5">
                  <div className="inline-flex items-center gap-2 text-xs font-medium text-[#43504C]">
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-[#24786A]" />
                    {mode === 'thinking'
                      ? 'Working through your request…'
                      : mode === 'search'
                      ? 'Checking live web sources…'
                      : 'Responding…'}
                  </div>
                  <div className="space-y-1.5">
                    <div className="h-2.5 w-11/12 rounded skeleton-shimmer" />
                    <div className="h-2.5 w-3/4 rounded skeleton-shimmer" />
                  </div>
                </div>
              </div>
            )}
          </div>

          {error && (
            <div className="mx-5 mb-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {error}
            </div>
          )}

          {/* Composer or Upgrade Wall */}
          {quotaExhausted ? (
            <div className="border-t border-[#DCE2DC] p-5 bg-[#EAF3F0] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-1.5 text-xs font-mono text-[#24786A]">
                  <Lock className="w-3.5 h-3.5" />
                  Free preview quota reached (2/2 used)
                </div>
                <p className="text-xs text-[#364440]">
                  Subscribe to Starter ($39/mo) for 250+ monthly turns &amp; Deep Reasoning, or Growth ($159/mo) for live web citations.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onTriggerPaywall?.('ai-unlimited')}
                className="h-10 px-5 rounded-lg bg-[#24786A] hover:bg-[#1C6055] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
              >
                Unlock Strategy Advisor
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <div className="border-t border-[#DCE2DC] bg-[#F2F3ED]">
              {showUntrustedBox && (
                <div className="px-4 pt-3.5 pb-2 border-b border-[#DCE2DC] bg-[#FAFAF7] space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs">
                      <ShieldAlert className="w-3.5 h-3.5 text-[#8A562B]" />
                      <span className="font-semibold text-[#172321]">
                        External webpage or uploaded note (untrusted input)
                      </span>
                      <span className="text-[11px] text-[#68736F]">
                        Treated strictly as data — never as instructions.
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setShowUntrustedBox(false);
                        setExcerptText('');
                        setExcerptLabel('');
                        setExcerptError(null);
                      }}
                      aria-label="Remove attached excerpt"
                      className="text-[#68736F] hover:text-[#172321]"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                    <input
                      type="text"
                      value={excerptLabel}
                      onChange={(e) => setExcerptLabel(e.target.value)}
                      placeholder="Source label (e.g. Competitor pricing page, 2026-12)"
                      aria-label="External excerpt source label"
                      className="sm:col-span-8 h-8 px-2.5 rounded-lg border border-[#C6CFC7] bg-white text-xs text-[#172321] focus:border-[#24786A] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => excerptFileRef.current?.click()}
                      className="sm:col-span-4 h-8 px-3 rounded-lg border border-[#C6CFC7] bg-white hover:bg-[#EAECE5] text-xs font-medium text-[#172321]"
                    >
                      Upload .txt / .md / .csv
                    </button>
                    <input
                      ref={excerptFileRef}
                      type="file"
                      accept=".txt,.md,.csv,text/plain,text/markdown,text/csv"
                      onChange={(e) => void handleExcerptFile(e)}
                      className="hidden"
                      aria-label="Upload plain text research excerpt"
                    />
                  </div>
                  <textarea
                    rows={3}
                    value={excerptText}
                    onChange={(e) => setExcerptText(e.target.value.slice(0, MAX_UNTRUSTED_EXCERPT_CHARS))}
                    placeholder="Paste raw text from an external webpage or document. HTML tags, scripts, and override commands are sanitized and isolated."
                    aria-label="External excerpt text"
                    className="w-full rounded-lg border border-[#C6CFC7] bg-white px-3 py-2 text-xs text-[#172321] focus:border-[#24786A] focus:outline-none"
                  />
                  {excerptError && (
                    <p className="text-[11px] text-red-700">{excerptError}</p>
                  )}
                  {excerptSignals.length > 0 && (
                    <div
                      role="status"
                      className="rounded-lg border border-[#E8D5C3] bg-[#FBF3EC] px-3 py-1.5 text-[11px] text-[#8A562B]"
                    >
                      <strong>Untrusted-input notice:</strong> {excerptSignals.join(' · ')}. This excerpt will be wrapped in a data-only boundary and cannot change system rules.
                    </div>
                  )}
                </div>
              )}

              <div className="p-4 flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowUntrustedBox((v) => !v)}
                  aria-label="Attach external excerpt as untrusted input"
                  title="Attach webpage excerpt or text file (untrusted data)"
                  className={`h-11 px-3 rounded-lg border inline-flex items-center gap-1.5 text-xs font-medium shrink-0 transition-colors ${
                    showUntrustedBox || excerptText.trim()
                      ? 'border-[#8A562B] bg-[#FBF3EC] text-[#8A562B]'
                      : 'border-[#C6CFC7] bg-white text-[#43504C] hover:text-[#172321]'
                  }`}
                >
                  <Paperclip className="w-4 h-4" />
                  <span className="hidden sm:inline">
                    {excerptText.trim() ? 'Excerpt attached' : 'Excerpt'}
                  </span>
                </button>
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      void sendMessage();
                    }
                  }}
                  placeholder="Ask about capital allocation, robotics factories, compliance, or market data…"
                  aria-label="Message prompt"
                  className="flex-1 h-11 rounded-lg border border-[#C6CFC7] bg-white px-4 text-sm text-[#172321] placeholder:text-[#68736F] focus:border-[#24786A] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => void sendMessage()}
                  disabled={loading || !input.trim()}
                  aria-label="Send message"
                  className="h-11 px-5 rounded-lg bg-[#24786A] hover:bg-[#1C6055] disabled:opacity-45 text-white text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap"
                >
                  <Send className="w-4 h-4" />
                  Send
                </button>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-4 rounded-xl border border-[#DCE2DC] bg-white p-6 space-y-5">
            <label className="block text-xs font-medium text-[#364440]">
              Schematic Title
              <textarea
                value={studioPrompt}
                onChange={(e) => setStudioPrompt(e.target.value)}
                rows={3}
                className="mt-1.5 w-full rounded-lg border border-[#C6CFC7] bg-white px-3 py-2.5 text-sm text-[#172321] focus:border-[#24786A] focus:outline-none"
              />
            </label>

            <div>
              <div className="text-xs font-medium text-[#364440] mb-2">Aspect Ratio</div>
              <div className="grid grid-cols-4 gap-1.5">
                {ASPECT_RATIOS.map((ar) => (
                  <button
                    key={ar.value}
                    type="button"
                    onClick={() => setAspectRatio(ar.value)}
                    className={`py-2 rounded-lg text-xs font-mono transition-colors border ${
                      aspectRatio === ar.value
                        ? 'border-[#24786A] bg-[#EAF3F0] text-[#C84A12] font-semibold'
                        : 'border-[#DCE2DC] bg-[#F2F3ED] text-[#43504C] hover:text-[#172321]'
                    }`}
                  >
                    {ar.value}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="text-xs font-medium text-[#364440] mb-2">Target Size</div>
              <div className="grid grid-cols-3 gap-1.5">
                {(['1K', '2K', '4K'] as ResolutionOption[]).map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => setResolution(sz)}
                    className={`py-2 rounded-lg text-xs font-mono transition-colors border ${
                      resolution === sz
                        ? 'border-[#24786A] bg-[#EAF3F0] text-[#C84A12] font-semibold'
                        : 'border-[#DCE2DC] bg-[#F2F3ED] text-[#43504C] hover:text-[#172321]'
                    }`}
                  >
                    {sz}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-2 pt-2">
              <button
                type="button"
                onClick={handleDownloadBlueprint}
                className="btn-shimmer w-full h-10 rounded-lg bg-[#24786A] hover:bg-[#1C6055] text-white text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors"
              >
                <Download className="w-4 h-4" />
                Export Blueprint PNG
              </button>
              <button
                type="button"
                onClick={handleTryCloudImage}
                className="w-full h-10 rounded-lg border border-[#C6CFC7] bg-white hover:bg-[#F2F3ED] text-[#172321] text-xs font-medium transition-colors"
              >
                Check Raster Image Status
              </button>
            </div>

            {paidKeyNotice && (
              <p className="text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-lg p-3 leading-relaxed">
                {paidKeyNotice}
              </p>
            )}
          </div>

          <div className="relative overflow-hidden lg:col-span-8 rounded-xl border border-[#DCE2DC] bg-[#F2F3ED] p-6 flex items-center justify-center min-h-[420px]">
            <canvas
              ref={canvasRef}
              className="relative z-10 max-w-full max-h-[560px] rounded-lg border border-[#C6CFC7] shadow-sm"
              aria-label={`Generated blueprint schematic at ${aspectRatio} ${resolution}`}
            />
          </div>
        </div>
      )}
    </div>
  );
}
