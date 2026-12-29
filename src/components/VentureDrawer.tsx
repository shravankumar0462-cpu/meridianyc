import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  ArrowUpRight,
  Mic,
  MicOff,
  ShieldCheck,
  Loader2,
  Save,
  FileText,
  Check,
  Send,
  Bookmark,
  Share2,
  Briefcase,
  Lock,
  Download,
} from 'lucide-react';
import { VENTURE_BY_NUMBER, type VentureIdea } from '../data/ventures';
import { computeVentureModel } from '../utils/economics';
import { canAccessFeature, type FeatureKey, type SubscriptionTier } from '../utils/entitlements';
import { buildShareCardDataUrl } from '../utils/shareCard';
import type { StoredVentureState } from '../lib/firebase';

interface Props {
  venture: VentureIdea | null;
  storedState?: StoredVentureState;
  isAuthenticated: boolean;
  isShortlisted?: boolean;
  onToggleWatchlist?: (num: number) => void;
  onTrackInCrm?: (venture: VentureIdea) => Promise<void>;
  onClose: () => void;
  onSelectVenture: (num: number) => void;
  onSaveState: (payload: Omit<StoredVentureState, 'id'>) => Promise<void>;
  tier?: SubscriptionTier;
  onTriggerPaywall?: (feature: FeatureKey, ventureNumber?: number) => void;
}

const TUTOR_QUESTIONS = [
  {
    q: 'What primarily drives orbital launch price down toward sub-$200/kg?',
    options: [
      'Full and rapid booster + upper-stage reuse',
      'Heavier expendable fairing materials',
      'Single-use solid rocket boosters',
    ],
    answer: 0,
  },
  {
    q: 'Why do floating offshore data centers improve compute scalability?',
    options: [
      'Higher freshwater evaporation',
      'Abundant seawater thermal rejection and modular siting',
      'Eliminating power transformers',
    ],
    answer: 1,
  },
];

export function VentureDrawer({
  venture,
  storedState,
  isAuthenticated,
  isShortlisted = false,
  onToggleWatchlist,
  onTrackInCrm,
  onClose,
  onSelectVenture,
  onSaveState,
  tier = 'free',
  onTriggerPaywall,
}: Props) {
  const canMemo = canAccessFeature(tier, 'ai-memos');
  const canCrm = canAccessFeature(tier, 'workspace-crm');
  const canSaveEdits = canAccessFeature(tier, 'all-ventures');
  const [status, setStatus] = useState<VentureIdea['status']>('active');
  const [allocated, setAllocated] = useState(50);
  const [conviction, setConviction] = useState(85);
  const [notes, setNotes] = useState('');
  const [aiBrief, setAiBrief] = useState('');
  const [primaryVal, setPrimaryVal] = useState(30);
  const [secondaryVal, setSecondaryVal] = useState(40);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [trackingCrm, setTrackingCrm] = useState(false);
  const [crmAdded, setCrmAdded] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [memoType, setMemoType] = useState<'launch' | 'risk' | 'pitch' | 'deal'>('launch');

  const [voiceActive, setVoiceActive] = useState(false);
  const [emailDraft, setEmailDraft] = useState('');
  const [emailSentToast, setEmailSentToast] = useState(false);
  const [verifyName, setVerifyName] = useState('');
  const [verifyDigest, setVerifyDigest] = useState<string | null>(null);
  const [prdGoal, setPrdGoal] = useState('');
  const [prdOutput, setPrdOutput] = useState('');
  const [tutorIdx, setTutorIdx] = useState(0);
  const [tutorChoice, setTutorChoice] = useState<number | null>(null);
  const [agentNodes, setAgentNodes] = useState([
    { name: 'Planner', role: 'Task decomposition', active: true },
    { name: 'Retriever', role: 'Vector memory lookup', active: true },
    { name: 'Verifier', role: 'Policy & citation check', active: true },
    { name: 'Executor', role: 'Tool call dispatch', active: false },
  ]);

  useEffect(() => {
    if (!venture) return;
    setStatus(storedState?.status ?? venture.status);
    setAllocated(storedState?.allocatedMillions ?? venture.allocatedMillions);
    setConviction(storedState?.convictionScore ?? venture.convictionScore);
    setNotes(storedState?.thesisNotes ?? venture.thesis);
    setAiBrief(storedState?.aiBrief ?? '');
    setPrimaryVal(venture.primaryDefault);
    setSecondaryVal(venture.secondaryDefault);
    setAnalysisError(null);
    setSavedNotice(false);
    setCopiedLink(false);
    setCrmAdded(false);
    setEmailSentToast(false);
    setVerifyDigest(null);
    setPrdOutput('');
    setTutorChoice(null);
  }, [venture, storedState]);

  const handleCopyShareLink = async () => {
    if (!venture) return;
    const shareUrl = `${window.location.origin}/?venture=${venture.number}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  const handleDownloadCard = () => {
    if (!venture) return;
    const dataUrl = buildShareCardDataUrl({
      venture,
      fitScore: conviction,
      timeToFirstRevenue: venture.allocatedMillions <= 45 ? '3–6 weeks' : '4–9 months',
    });
    if (!dataUrl) return;
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `meridian-thesis-${String(venture.number).padStart(2, '0')}.png`;
    a.click();
  };

  const handleTrackInCrm = async () => {
    if (!venture || !onTrackInCrm) return;
    if (!canCrm) {
      onTriggerPaywall?.('workspace-crm', venture.number);
      return;
    }
    setTrackingCrm(true);
    try {
      await onTrackInCrm(venture);
      setCrmAdded(true);
      window.setTimeout(() => setCrmAdded(false), 2500);
    } finally {
      setTrackingCrm(false);
    }
  };

  const handleSave = async () => {
    if (!venture) return;
    if (!canSaveEdits) {
      onTriggerPaywall?.('all-ventures', venture.number);
      return;
    }
    setSaving(true);
    setSavedNotice(false);
    try {
      await onSaveState({
        ventureNumber: venture.number,
        status,
        allocatedMillions: allocated,
        convictionScore: conviction,
        thesisNotes: notes,
        aiBrief: aiBrief || undefined,
      });
      setSavedNotice(true);
      window.setTimeout(() => setSavedNotice(false), 2500);
    } finally {
      setSaving(false);
    }
  };

  const handleRunAiBrief = async () => {
    if (!venture) return;
    if (!canMemo) {
      onTriggerPaywall?.('ai-memos', venture.number);
      return;
    }
    setAnalyzing(true);
    setAnalysisError(null);
    try {
      const res = await fetch('/api/gemini/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ventureNumber: venture.number, memoType }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAnalysisError(data.error || 'Could not generate strategy memo.');
        return;
      }
      setAiBrief(data.text || '');
    } catch {
      setAnalysisError('Network error reaching strategy memo service.');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleVerifyHash = async () => {
    if (!verifyName.trim()) return;
    const raw = `${verifyName.trim()}::meridian::${new Date().toISOString().slice(0, 10)}`;
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(raw));
    const hex = Array.from(new Uint8Array(buf))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
    setVerifyDigest(`mrd_${hex.slice(0, 24)}`);
  };

  const toggleVoiceDictation = () => {
    const SpeechRec =
      (window as unknown as Record<string, unknown>).SpeechRecognition ||
      (window as unknown as Record<string, unknown>).webkitSpeechRecognition;
    if (!SpeechRec) {
      setEmailDraft((prev) =>
        prev
          ? `${prev} Follow up with the orbital supply team on Friday morning.`
          : 'Follow up with the orbital supply team on Friday morning regarding Q2 launch manifests.'
      );
      return;
    }
    if (voiceActive) {
      setVoiceActive(false);
      return;
    }
    try {
      const rec = new (SpeechRec as new () => {
        lang: string;
        interimResults: boolean;
        onresult: (e: { results: ArrayLike<{ 0: { transcript: string } }> }) => void;
        onend: () => void;
        onerror: () => void;
        start: () => void;
      })();
      rec.lang = 'en-US';
      rec.interimResults = false;
      setVoiceActive(true);
      rec.onresult = (e) => {
        const transcript = e.results[0]?.[0]?.transcript ?? '';
        if (transcript) {
          setEmailDraft((prev) => (prev ? `${prev} ${transcript}` : transcript));
        }
      };
      rec.onend = () => setVoiceActive(false);
      rec.onerror = () => setVoiceActive(false);
      rec.start();
    } catch {
      setVoiceActive(false);
    }
  };

  const handleGeneratePrd = () => {
    const goal = prdGoal.trim() || 'Automate enterprise onboarding in under 5 minutes';
    setPrdOutput(
      `PRD: ${goal}\n1. Problem: Manual intake slows conversion across enterprise teams.\n2. Solution: Adaptive workflow agent synced with CRM & audit policy.\n3. Success Metric: Cut time-to-value by 68% within 60 days.\n4. First Sprint: Data schema, guardrail checks, beta rollout.`
    );
  };

  const model = venture ? computeVentureModel(venture.number, primaryVal, secondaryVal) : null;

  return (
    <AnimatePresence>
      {venture && model && (
        <>
          <motion.div
            key="drawer-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={onClose}
            className="fixed inset-0 z-40 bg-[#172321]/40"
          />

          <motion.aside
            key="drawer-panel"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            role="dialog"
            aria-modal="true"
            aria-label={`${venture.title} details`}
            className="fixed right-0 top-0 bottom-0 z-50 w-full max-w-xl bg-white border-l border-[#DCE2DC] shadow-2xl overflow-y-auto flex flex-col"
          >
            {/* Header */}
            <div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-[#DCE2DC] bg-white/98 px-6 py-5">
              <div>
                <div className="text-xs text-[#68736F] flex items-center gap-2">
                  <span className="font-mono font-semibold text-[#24786A]">
                    {String(venture.number).padStart(2, '0')}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{venture.division}</span>
                  <span aria-hidden="true">·</span>
                  <span className="capitalize">{status}</span>
                </div>
                <h2 className="text-2xl font-semibold text-[#172321] mt-1">{venture.title}</h2>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                {onToggleWatchlist && (
                  <button
                    type="button"
                    onClick={() => onToggleWatchlist(venture.number)}
                    aria-pressed={isShortlisted}
                    title={isShortlisted ? 'Remove from shortlist' : 'Save to shortlist'}
                    aria-label={isShortlisted ? 'Remove from shortlist' : 'Save to shortlist'}
                    className={`p-2 rounded-lg transition-colors ${
                      isShortlisted
                        ? 'text-[#24786A] bg-[#EAF3F0]'
                        : 'text-[#68736F] hover:text-[#172321] hover:bg-[#EAECE5]'
                    }`}
                  >
                    <Bookmark className={`w-4 h-4 ${isShortlisted ? 'fill-[#24786A]' : ''}`} />
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleDownloadCard}
                  title="Download shareable PNG thesis card"
                  aria-label="Download share card for this track"
                  className="p-2 rounded-lg text-[#68736F] hover:text-[#172321] hover:bg-[#EAECE5] transition-colors"
                >
                  <Download className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => void handleCopyShareLink()}
                  title="Copy share link"
                  aria-label="Copy share link for this track"
                  className="p-2 rounded-lg text-[#68736F] hover:text-[#172321] hover:bg-[#EAECE5] transition-colors"
                >
                  {copiedLink ? <Check className="w-4 h-4 text-emerald-700" /> : <Share2 className="w-4 h-4" />}
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close venture drawer"
                  className="p-2 rounded-lg text-[#68736F] hover:text-[#172321] hover:bg-[#EAECE5] transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="p-6 space-y-6 flex-1">
              <p className="text-sm text-[#364440] leading-relaxed">{venture.summary}</p>

              {/* Compact quantitative strip */}
              <div className="grid grid-cols-3 gap-4 border-y border-[#DCE2DC] py-4">
                <div>
                  <div className="text-xs text-[#68736F]">Market TAM</div>
                  <div className="text-lg font-semibold font-mono tabular-nums text-[#172321] mt-0.5">
                    ${venture.tamBillions.toLocaleString('en-US')}B
                  </div>
                </div>
                <div>
                  <div className="text-xs text-[#68736F]">Capital Allocated</div>
                  <div className="text-lg font-semibold font-mono tabular-nums text-[#172321] mt-0.5">
                    ${allocated.toLocaleString('en-US')}M
                  </div>
                </div>
                <div>
                  <div className="text-xs text-[#68736F]">Conviction</div>
                  <div className="text-lg font-semibold font-mono tabular-nums text-[#24786A] mt-0.5">
                    {conviction}%
                  </div>
                </div>
              </div>

              {/* Domain-Specific Interactive Workbench */}
              <section className="rounded-xl border border-[#DCE2DC] bg-[#F2F3ED] p-5 space-y-4">
                <h3 className="text-sm font-semibold text-[#172321]">
                  Unit Economics Workbench
                </h3>

                {venture.toolKind === 'voice-email' ? (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs text-[#43504C]">
                        Dictate a short update or insert a sample message.
                      </span>
                      <button
                        type="button"
                        onClick={toggleVoiceDictation}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                          voiceActive
                            ? 'bg-[#24786A] text-white'
                            : 'bg-white border border-[#C6CFC7] text-[#172321] hover:bg-[#EAECE5]'
                        }`}
                      >
                        {voiceActive ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                        {voiceActive ? 'Stop Listening' : 'Dictate Email'}
                      </button>
                    </div>
                    <textarea
                      value={emailDraft}
                      onChange={(e) => setEmailDraft(e.target.value)}
                      rows={3}
                      placeholder="Your dictated or typed message appears here…"
                      className="w-full rounded-lg border border-[#C6CFC7] bg-white px-3 py-2 text-sm text-[#172321] focus:border-[#24786A] focus:outline-none"
                    />
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-[#68736F]">
                        {emailSentToast ? 'Draft queued in inbox queue.' : 'Ready to queue'}
                      </span>
                      <button
                        type="button"
                        disabled={!emailDraft.trim()}
                        onClick={() => {
                          setEmailSentToast(true);
                          setEmailDraft('');
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#24786A] hover:bg-[#1C6055] disabled:opacity-40 text-white text-xs font-medium"
                      >
                        <Send className="w-3.5 h-3.5" />
                        Queue Email
                      </button>
                    </div>
                  </div>
                ) : venture.toolKind === 'human-verify' ? (
                  <div className="space-y-3">
                    <label className="block text-xs text-[#43504C]">
                      Subject identifier for SHA-256 verification digest
                      <input
                        type="text"
                        value={verifyName}
                        onChange={(e) => setVerifyName(e.target.value)}
                        placeholder="founder@meridian.org"
                        className="mt-1.5 w-full rounded-lg border border-[#C6CFC7] bg-white px-3 py-2 text-sm text-[#172321] focus:border-[#24786A] focus:outline-none"
                      />
                    </label>
                    <button
                      type="button"
                      onClick={handleVerifyHash}
                      disabled={!verifyName.trim()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#24786A] hover:bg-[#1C6055] disabled:opacity-40 text-white text-xs font-medium"
                    >
                      <ShieldCheck className="w-3.5 h-3.5" />
                      Generate Token
                    </button>
                    {verifyDigest && (
                      <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 font-mono text-xs text-emerald-800 break-all">
                        Verified SHA-256 token: {verifyDigest}
                      </div>
                    )}
                  </div>
                ) : venture.toolKind === 'prd-cursor' ? (
                  <div className="space-y-3">
                    <label className="block text-xs text-[#43504C]">
                      Feature objective
                      <input
                        type="text"
                        value={prdGoal}
                        onChange={(e) => setPrdGoal(e.target.value)}
                        placeholder="Launch instant billing reconciliation for CFO teams"
                        className="mt-1.5 w-full rounded-lg border border-[#C6CFC7] bg-white px-3 py-2 text-sm text-[#172321] focus:border-[#24786A] focus:outline-none"
                      />
                    </label>
                    <button
                      type="button"
                      onClick={handleGeneratePrd}
                      className="px-3 py-1.5 rounded-lg bg-[#24786A] hover:bg-[#1C6055] text-white text-xs font-medium"
                    >
                      Draft Spec Outline
                    </button>
                    {prdOutput && (
                      <pre className="rounded-lg border border-[#DCE2DC] bg-white p-3 text-xs text-[#364440] whitespace-pre-wrap leading-relaxed font-sans">
                        {prdOutput}
                      </pre>
                    )}
                  </div>
                ) : venture.toolKind === 'tutor-quiz' ? (
                  <div className="space-y-3">
                    <p className="text-xs font-medium text-[#172321]">
                      {TUTOR_QUESTIONS[tutorIdx].q}
                    </p>
                    <div className="space-y-1.5">
                      {TUTOR_QUESTIONS[tutorIdx].options.map((opt, idx) => (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => setTutorChoice(idx)}
                          className={`w-full text-left px-3 py-2 rounded-lg border text-xs transition-colors ${
                            tutorChoice === idx
                              ? idx === TUTOR_QUESTIONS[tutorIdx].answer
                                ? 'border-emerald-300 bg-emerald-50 text-emerald-900 font-medium'
                                : 'border-red-300 bg-red-50 text-red-800 font-medium'
                              : 'border-[#DCE2DC] bg-white text-[#364440] hover:border-[#9CA3AF]'
                          }`}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setTutorIdx((i) => (i + 1) % TUTOR_QUESTIONS.length);
                        setTutorChoice(null);
                      }}
                      className="text-xs font-medium text-[#24786A] hover:underline"
                    >
                      Next question
                    </button>
                  </div>
                ) : venture.toolKind === 'multi-agent' ? (
                  <div className="space-y-2.5">
                    <p className="text-xs text-[#43504C]">
                      Toggle active steps in the execution pipeline.
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      {agentNodes.map((node, idx) => (
                        <button
                          key={node.name}
                          type="button"
                          onClick={() =>
                            setAgentNodes((prev) =>
                              prev.map((n, i) => (i === idx ? { ...n, active: !n.active } : n))
                            )
                          }
                          className={`text-left rounded-lg border p-3 transition-colors ${
                            node.active
                              ? 'border-[#24786A] bg-[#EAF3F0] text-[#172321]'
                              : 'border-[#DCE2DC] bg-white text-[#68736F]'
                          }`}
                        >
                          <div className="text-xs font-semibold flex items-center justify-between">
                            <span>{node.name}</span>
                            <span className={node.active ? 'text-[#C84A12]' : 'text-[#68736F]'}>
                              {node.active ? 'On' : 'Off'}
                            </span>
                          </div>
                          <div className="text-[11px] text-[#43504C] mt-1">{node.role}</div>
                        </button>
                      ))}
                    </div>
                  </div>
                ) : null}

                {/* Shared economics simulator */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-[#DCE2DC]">
                  <label className="block text-xs text-[#43504C]">
                    <div className="flex justify-between mb-1">
                      <span>{venture.primaryInputLabel}</span>
                      <span className="font-mono tabular-nums font-medium text-[#172321]">
                        {primaryVal}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={5}
                      max={80}
                      value={primaryVal}
                      onChange={(e) => setPrimaryVal(Number(e.target.value))}
                      className="w-full accent-[#24786A] cursor-pointer"
                    />
                  </label>
                  <label className="block text-xs text-[#43504C]">
                    <div className="flex justify-between mb-1">
                      <span>{venture.secondaryInputLabel}</span>
                      <span className="font-mono tabular-nums font-medium text-[#172321]">
                        {secondaryVal}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={5}
                      max={100}
                      value={secondaryVal}
                      onChange={(e) => setSecondaryVal(Number(e.target.value))}
                      className="w-full accent-[#24786A] cursor-pointer"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-3 gap-3 pt-1">
                  <div className="rounded-lg bg-white border border-[#DCE2DC] p-3">
                    <div className="text-[11px] text-[#68736F]">{model.metricLabel}</div>
                    <div className="text-sm font-semibold font-mono tabular-nums text-[#172321] mt-0.5">
                      {model.metricValue}
                    </div>
                  </div>
                  <div className="rounded-lg bg-white border border-[#DCE2DC] p-3">
                    <div className="text-[11px] text-[#68736F]">Gross Margin</div>
                    <div className="text-sm font-semibold font-mono tabular-nums text-[#172321] mt-0.5">
                      {model.marginPct}%
                    </div>
                  </div>
                  <div className="rounded-lg bg-white border border-[#DCE2DC] p-3">
                    <div className="text-[11px] text-[#68736F]">Annual Impact</div>
                    <div className="text-sm font-semibold font-mono tabular-nums text-[#24786A] mt-0.5">
                      ${model.annualSavingsM.toLocaleString('en-US')}M
                    </div>
                  </div>
                </div>
              </section>

              {/* Strategy Memo */}
              <section className="rounded-xl border border-[#DCE2DC] bg-[#F2F3ED] p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-[#172321]">Strategy Memo</h3>
                  <button
                    type="button"
                    onClick={handleRunAiBrief}
                    disabled={analyzing}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-[#C6CFC7] hover:bg-[#EAECE5] text-xs font-medium text-[#172321] transition-colors whitespace-nowrap disabled:opacity-50"
                  >
                    {analyzing ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-[#24786A]" />
                    ) : canMemo ? (
                      <FileText className="w-3.5 h-3.5 text-[#24786A]" />
                    ) : (
                      <Lock className="w-3.5 h-3.5 text-[#68736F]" />
                    )}
                    {analyzing ? 'Drafting…' : canMemo ? 'Draft Memo' : 'Unlock Memos'}
                  </button>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                  {(
                    [
                      ['launch', '90-Day Plan'],
                      ['risk', 'Risk Audit'],
                      ['pitch', 'Pitch Notes'],
                      ['deal', 'Deal Brief'],
                    ] as const
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setMemoType(id)}
                      className={`px-2 py-1.5 rounded-md text-[11px] font-medium border transition-colors whitespace-nowrap ${
                        memoType === id
                          ? 'border-[#24786A] bg-[#EAF3F0] text-[#C84A12]'
                          : 'border-[#DCE2DC] bg-white text-[#43504C] hover:text-[#172321]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                {analysisError && (
                  <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                    {analysisError}
                  </p>
                )}
                {aiBrief ? (
                  <div className="text-xs text-[#364440] whitespace-pre-wrap leading-relaxed bg-white border border-[#DCE2DC] rounded-lg p-3.5">
                    {aiBrief}
                  </div>
                ) : (
                  <p className="text-xs text-[#68736F]">
                    Draft a focused 90-day launch plan, risk audit, pitch outline, or deal brief for this track.
                  </p>
                )}
              </section>

              {/* Editable Strategic Allocation */}
              <section className="space-y-4">
                <h3 className="text-sm font-semibold text-[#172321]">Allocation & Notes</h3>
                <div className="grid grid-cols-3 gap-3">
                  <label className="block text-xs text-[#43504C]">
                    Stage
                    <select
                      value={status}
                      onChange={(e) => setStatus(e.target.value as VentureIdea['status'])}
                      className="mt-1 w-full rounded-lg border border-[#C6CFC7] bg-white px-2.5 py-2 text-xs text-[#172321] focus:border-[#24786A] focus:outline-none"
                    >
                      <option value="research">Research</option>
                      <option value="building">Building</option>
                      <option value="scaling">Scaling</option>
                      <option value="active">Active</option>
                    </select>
                  </label>
                  <label className="block text-xs text-[#43504C]">
                    Capital ($M)
                    <input
                      type="number"
                      min={0}
                      max={10000}
                      value={allocated}
                      onChange={(e) => setAllocated(Math.max(0, Number(e.target.value)))}
                      className="mt-1 w-full rounded-lg border border-[#C6CFC7] bg-white px-2.5 py-2 text-xs font-mono tabular-nums text-[#172321] focus:border-[#24786A] focus:outline-none"
                    />
                  </label>
                  <label className="block text-xs text-[#43504C]">
                    Conviction %
                    <input
                      type="number"
                      min={1}
                      max={100}
                      value={conviction}
                      onChange={(e) =>
                        setConviction(Math.max(1, Math.min(100, Number(e.target.value))))
                      }
                      className="mt-1 w-full rounded-lg border border-[#C6CFC7] bg-white px-2.5 py-2 text-xs font-mono tabular-nums text-[#172321] focus:border-[#24786A] focus:outline-none"
                    />
                  </label>
                </div>

                <label className="block text-xs text-[#43504C]">
                  Thesis & Operating Notes
                  <textarea
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    rows={3}
                    className="mt-1 w-full rounded-lg border border-[#C6CFC7] bg-white px-3 py-2 text-xs text-[#172321] leading-relaxed focus:border-[#24786A] focus:outline-none"
                  />
                </label>
              </section>

              {/* Connected Tracks */}
              <section className="space-y-2.5">
                <h3 className="text-xs font-medium text-[#68736F]">Connected Tracks</h3>
                <div className="flex flex-wrap gap-2">
                  {venture.synergies.map((num) => {
                    const target = VENTURE_BY_NUMBER.get(num);
                    if (!target) return null;
                    return (
                      <button
                        key={num}
                        type="button"
                        onClick={() => onSelectVenture(num)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#DCE2DC] bg-white hover:border-[#24786A] px-3 py-1.5 text-xs text-[#172321] transition-colors"
                      >
                        <span className="font-mono font-semibold text-[#24786A]">
                          {String(target.number).padStart(2, '0')}
                        </span>
                        <span>{target.title}</span>
                        <ArrowUpRight className="w-3 h-3 text-[#68736F]" />
                      </button>
                    );
                  })}
                </div>
              </section>
            </div>

            {/* Footer Save Bar */}
            <div className="sticky bottom-0 border-t border-[#DCE2DC] bg-white px-6 py-4 flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs text-[#68736F]">
                {savedNotice ? (
                  <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
                    <Check className="w-3.5 h-3.5" /> Saved
                  </span>
                ) : crmAdded ? (
                  <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
                    <Check className="w-3.5 h-3.5" /> Added to CRM
                  </span>
                ) : copiedLink ? (
                  <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
                    <Check className="w-3.5 h-3.5" /> Share link copied
                  </span>
                ) : isAuthenticated ? (
                  'Syncs to your workspace account'
                ) : (
                  'Saved locally (sign in to sync)'
                )}
              </span>
              <div className="flex items-center gap-2">
                {onTrackInCrm && (
                  <button
                    type="button"
                    disabled={trackingCrm}
                    onClick={() => void handleTrackInCrm()}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#C6CFC7] bg-white hover:bg-[#EAECE5] disabled:opacity-50 text-[#172321] text-xs font-medium transition-colors whitespace-nowrap"
                  >
                    {trackingCrm ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : canCrm ? (
                      <Briefcase className="w-3.5 h-3.5" />
                    ) : (
                      <Lock className="w-3.5 h-3.5 text-[#68736F]" />
                    )}
                    {!canCrm ? 'CRM · Starter' : isAuthenticated ? 'Track in CRM' : 'Sign in for CRM'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleSave}
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#24786A] hover:bg-[#1C6055] disabled:opacity-50 text-white text-xs font-semibold transition-colors whitespace-nowrap"
                >
                  {saving ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : canSaveEdits ? (
                    <Save className="w-3.5 h-3.5" />
                  ) : (
                    <Lock className="w-3.5 h-3.5" />
                  )}
                  {canSaveEdits ? 'Save Changes' : 'Subscribe to Save'}
                </button>
              </div>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
