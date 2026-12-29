import { useState } from 'react';
import { Check, Copy, Download, Eye, Lock, Share2 } from 'lucide-react';
import {
  PRIVATE_FIELDS_EXCLUDED,
  buildAttributedSharedReportHtml,
  buildPublicExampleReportPayload,
  buildSanitizedSharePayload,
  encodeSharePayloadToHash,
  type ShareableReportPayload,
} from '../utils/shareableReport';
import { collectWorkspaceSnapshot } from '../utils/workspaceBackup';

interface Props {
  onOpenReport: (payload: ShareableReportPayload) => void;
}

export function ShareReportBuilder({ onOpenReport }: Props) {
  const [title, setTitle] = useState('Opportunity validation summary');
  const [subtitle, setSubtitle] = useState(
    'Selected source-linked findings, experiment outcomes, and next review gate.'
  );
  const [summaryVerdict, setSummaryVerdict] = useState('Narrow scope & run focused pilot');
  const [nextGate, setNextGate] = useState('Complete next 5 customer calls before expanding.');
  const [includeClaims, setIncludeClaims] = useState(true);
  const [includeExperiments, setIncludeExperiments] = useState(true);
  const [includeDecisions, setIncludeDecisions] = useState(true);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const buildCurrent = (): ShareableReportPayload => {
    const snapshot = collectWorkspaceSnapshot();
    return buildSanitizedSharePayload({
      title,
      subtitle,
      summaryVerdict,
      nextGate,
      includeClaims,
      includeExperiments,
      includeDecisions,
      snapshot,
    });
  };

  const handleCopyShareLink = async () => {
    try {
      setError(null);
      const payload = buildCurrent();
      const hash = encodeSharePayloadToHash(payload);
      const base = `${window.location.origin}${window.location.pathname}`;
      const shareUrl = `${base}${hash}`;
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate share link.');
    }
  };

  const handleDownloadSharedHtml = () => {
    const payload = buildCurrent();
    const html = buildAttributedSharedReportHtml(payload);
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `meridian-shared-report-${payload.publishedDate}.html`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
      {/* Left: Public Example Report + Editorial Quality Note */}
      <article className="lg:col-span-5 rounded-2xl border border-[#DCE2DC] bg-white p-6 flex flex-col justify-between gap-5">
        <div className="space-y-3">
          <div className="text-xs font-mono text-[#8A562B]">Public example · No sign-in</div>
          <h2 className="text-2xl text-[#172321]">Inspect a complete example report</h2>
          <p className="text-xs sm:text-[13px] text-[#43504C] leading-relaxed">
            Let prospective founders inspect a finished, source-labeled research brief before creating an account. Shows the Pre-Submission Permit Checker sample across claims, experiments, and a narrowed decision.
          </p>
          <div className="rounded-xl border border-[#DCE2DC] bg-[#F7F6F1] p-3.5 text-xs text-[#43504C] leading-relaxed">
            <span className="font-semibold text-[#172321]">Editorial commitment:</span> We publish fewer, evidence-backed examples and reusable toolkits — never hundreds of thin AI-written SEO pages.
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onOpenReport(buildPublicExampleReportPayload())}
            className="h-9 px-4 rounded-xl bg-[#172321] hover:bg-[#2A3A37] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
          >
            <Eye className="w-3.5 h-3.5" />
            Open public example report
          </button>
        </div>
      </article>

      {/* Right: Shareable Research Result Builder */}
      <article className="lg:col-span-7 rounded-2xl border border-[#DCE2DC] bg-white p-6 space-y-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-mono text-[#24786A]">
            <Share2 className="w-3.5 h-3.5" />
            Shareable research result
          </div>
          <h2 className="text-2xl text-[#172321]">
            Share selected findings with Meridian attribution
          </h2>
          <p className="text-xs text-[#68736F]">
            Creates a self-contained read-only share link or attributed HTML file. Emails are automatically redacted and private notes are never included.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Report title"
            className="h-9 px-3 rounded-lg border border-[#C6CFC7] bg-white text-xs text-[#172321] outline-none focus:border-[#24786A]"
          />
          <input
            type="text"
            value={summaryVerdict}
            onChange={(e) => setSummaryVerdict(e.target.value)}
            placeholder="Documented verdict"
            className="h-9 px-3 rounded-lg border border-[#C6CFC7] bg-white text-xs text-[#172321] outline-none focus:border-[#24786A]"
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <input
            type="text"
            value={subtitle}
            onChange={(e) => setSubtitle(e.target.value)}
            placeholder="Short public summary"
            className="h-9 px-3 rounded-lg border border-[#C6CFC7] bg-white text-xs text-[#172321] outline-none focus:border-[#24786A]"
          />
          <input
            type="text"
            value={nextGate}
            onChange={(e) => setNextGate(e.target.value)}
            placeholder="Next review gate"
            className="h-9 px-3 rounded-lg border border-[#C6CFC7] bg-white text-xs text-[#172321] outline-none focus:border-[#24786A]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs text-[#172321]">
          <label className="inline-flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={includeClaims}
              onChange={(e) => setIncludeClaims(e.target.checked)}
              className="accent-[#24786A]"
            />
            Source-linked claims
          </label>
          <label className="inline-flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={includeExperiments}
              onChange={(e) => setIncludeExperiments(e.target.checked)}
              className="accent-[#24786A]"
            />
            Experiment outcomes
          </label>
          <label className="inline-flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={includeDecisions}
              onChange={(e) => setIncludeDecisions(e.target.checked)}
              className="accent-[#24786A]"
            />
            Decision summaries
          </label>
        </div>

        <div className="rounded-xl border border-[#C5DDD7] bg-[#E6F1EE]/60 px-3.5 py-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-[#1C6055]">
          <span className="inline-flex items-center gap-1 font-semibold">
            <Lock className="w-3 h-3" />
            Always excluded:
          </span>
          {PRIVATE_FIELDS_EXCLUDED.map((item) => (
            <span key={item}>{item}</span>
          ))}
        </div>

        {error && <p className="text-xs text-[#8A3B3B]">{error}</p>}

        <div className="flex flex-wrap items-center gap-2 pt-1">
          <button
            type="button"
            onClick={() => void handleCopyShareLink()}
            className="h-9 px-4 rounded-xl bg-[#24786A] hover:bg-[#1C6055] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? 'Share link copied' : 'Copy shareable link'}
          </button>
          <button
            type="button"
            onClick={() => onOpenReport(buildCurrent())}
            className="h-9 px-3.5 rounded-xl border border-[#C6CFC7] bg-white hover:bg-[#F2F3ED] text-[#172321] text-xs font-medium inline-flex items-center gap-1.5 transition-colors"
          >
            <Eye className="w-3.5 h-3.5" />
            Preview shared view
          </button>
          <button
            type="button"
            onClick={handleDownloadSharedHtml}
            className="h-9 px-3.5 rounded-xl border border-[#C6CFC7] bg-white hover:bg-[#F2F3ED] text-[#172321] text-xs font-medium inline-flex items-center gap-1.5 transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            Attributed HTML
          </button>
        </div>
      </article>
    </section>
  );
}
