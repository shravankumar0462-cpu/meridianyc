import { ArrowLeft, CheckCircle2, Download, Lock } from 'lucide-react';
import {
  buildAttributedSharedReportHtml,
  type ShareableReportPayload,
} from '../utils/shareableReport';
import { EDITORIAL_MEDIA } from '../utils/editorialMedia';

const KIND_BADGE: Record<string, string> = {
  source: 'bg-[#E6F1EE] text-[#1C6055] border-[#C5DDD7]',
  estimate: 'bg-[#EDF3F7] text-[#28546C] border-[#C9DCE6]',
  assumption: 'bg-[#FBF3EC] text-[#8A562B] border-[#E8D5C3]',
  unknown: 'bg-[#F2F3ED] text-[#43504C] border-[#DCE2DC]',
};

interface Props {
  payload: ShareableReportPayload;
  onClose: () => void;
}

export function PublicReportViewer({ payload, onClose }: Props) {
  const handleDownloadHtml = () => {
    const html = buildAttributedSharedReportHtml(payload);
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `meridian-report-${payload.publishedDate.replace(/[^a-zA-Z0-9-]+/g, '-').toLowerCase()}.html`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-[#F7F6F1] text-[#172321] py-8 px-4 sm:px-6">
      <div className="max-w-[960px] mx-auto space-y-6">
        {/* Top Attribution Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#DCE2DC] bg-white px-5 py-3.5">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              className="h-8 px-3 rounded-lg border border-[#C6CFC7] bg-white hover:bg-[#F2F3ED] text-xs font-medium text-[#172321] inline-flex items-center gap-1.5 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to Meridian
            </button>
            <div className="text-xs text-[#43504C]">
              Published via{' '}
              <span className="font-semibold text-[#172321] font-display">Meridian</span>
              <span className="text-[#68736F]">
                {' '}
                ·{' '}
                {payload.kind === 'example'
                  ? 'Public example report (no sign-in required)'
                  : 'Read-only shared research result'}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={handleDownloadHtml}
            className="h-8 px-3.5 rounded-lg bg-[#24786A] hover:bg-[#1C6055] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            Download HTML
          </button>
        </div>

        {/* Report Document */}
        <article className="rounded-2xl border border-[#DCE2DC] bg-white overflow-hidden">
          <div className="grid grid-cols-1 md:grid-cols-12 border-b border-[#DCE2DC]">
            <div className="md:col-span-8 p-6 sm:p-8 space-y-3">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="font-mono text-[#8A562B]">
                  {payload.kind === 'example' ? 'Public example brief' : 'Shared report'}
                </span>
                <span className="text-[#68736F]">·</span>
                <span className="text-[#68736F]">{payload.publishedDate}</span>
              </div>
              <h1 className="text-3xl sm:text-4xl text-[#172321] leading-tight">
                {payload.title}
              </h1>
              <p className="text-sm text-[#43504C] leading-relaxed">{payload.subtitle}</p>
            </div>
            <div className="md:col-span-4 relative h-[180px] md:h-auto bg-[#EAECE5] border-t md:border-t-0 md:border-l border-[#DCE2DC]">
              <img
                src={EDITORIAL_MEDIA.decisionLedger.src}
                alt={EDITORIAL_MEDIA.decisionLedger.alt}
                referrerPolicy="no-referrer"
                className="md:absolute md:inset-0 w-full h-full object-cover object-center"
              />
            </div>
          </div>

          <div className="p-6 sm:p-8 space-y-8">
            {payload.disclaimer && (
              <div className="rounded-xl border border-[#E8D5C3] bg-[#FBF3EC] px-4 py-3 text-xs text-[#6B4320] leading-relaxed">
                <strong>Sample disclosure:</strong> {payload.disclaimer}
              </div>
            )}

            {/* Verdict & Next Gate */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="rounded-xl border border-[#DCE2DC] bg-[#F7F6F1] p-4 space-y-1">
                <div className="text-[11px] font-medium text-[#68736F]">Documented verdict</div>
                <div className="text-lg font-medium text-[#172321]">
                  {payload.summaryVerdict}
                </div>
              </div>
              <div className="rounded-xl border border-[#DCE2DC] bg-[#F7F6F1] p-4 space-y-1">
                <div className="text-[11px] font-medium text-[#68736F]">Next review gate</div>
                <div className="text-sm text-[#172321] leading-relaxed">{payload.nextGate}</div>
              </div>
            </div>

            {/* Source-linked Claims */}
            {payload.includeClaims && (
              <section className="space-y-3">
                <div className="flex items-end justify-between border-b border-[#EAECE5] pb-2">
                  <h2 className="text-2xl text-[#172321]">Source-linked claims</h2>
                  <span className="text-xs text-[#68736F] tabular-nums">
                    {payload.claims.length} item(s)
                  </span>
                </div>
                {payload.claims.length === 0 ? (
                  <p className="text-xs text-[#68736F]">No public claims included.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-[#DCE2DC] text-[11px] text-[#68736F]">
                          <th className="py-2 pr-3 font-medium">Label</th>
                          <th className="py-2 pr-3 font-medium">Claim</th>
                          <th className="py-2 pr-3 font-medium">Source / Reference</th>
                          <th className="py-2 font-medium whitespace-nowrap">Date</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#EAECE5]">
                        {payload.claims.map((claim, idx) => (
                          <tr key={`${claim.statement.slice(0, 16)}-${idx}`}>
                            <td className="py-2.5 pr-3 align-top">
                              <span
                                className={`inline-block text-[10px] font-medium px-2 py-0.5 rounded-md border capitalize ${
                                  KIND_BADGE[claim.kind] || KIND_BADGE.assumption
                                }`}
                              >
                                {claim.kind}
                              </span>
                            </td>
                            <td className="py-2.5 pr-3 text-[#172321] leading-relaxed">
                              {claim.statement}
                            </td>
                            <td className="py-2.5 pr-3 text-[#43504C]">{claim.source}</td>
                            <td className="py-2.5 text-[#68736F] whitespace-nowrap">
                              {claim.date || '—'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            )}

            {/* Experiments */}
            {payload.includeExperiments && (
              <section className="space-y-3">
                <div className="flex items-end justify-between border-b border-[#EAECE5] pb-2">
                  <h2 className="text-2xl text-[#172321]">Validation experiments</h2>
                  <span className="text-xs text-[#68736F] tabular-nums">
                    {payload.experiments.length} test(s)
                  </span>
                </div>
                {payload.experiments.length === 0 ? (
                  <p className="text-xs text-[#68736F]">No experiments included.</p>
                ) : (
                  <div className="grid grid-cols-1 gap-3">
                    {payload.experiments.map((exp, idx) => (
                      <div
                        key={`${exp.title}-${idx}`}
                        className="rounded-xl border border-[#DCE2DC] bg-[#FAFAF7] p-4 space-y-1.5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="text-sm font-semibold text-[#172321]">{exp.title}</div>
                          <div className="text-[11px] text-[#43504C]">
                            {exp.status} · <span className="font-medium text-[#24786A]">{exp.outcome}</span>
                          </div>
                        </div>
                        <p className="text-xs text-[#43504C] leading-relaxed">
                          {exp.observation}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )}

            {/* Decisions */}
            {payload.includeDecisions && (
              <section className="space-y-3">
                <div className="flex items-end justify-between border-b border-[#EAECE5] pb-2">
                  <h2 className="text-2xl text-[#172321]">Decision history</h2>
                  <span className="text-xs text-[#68736F] tabular-nums">
                    {payload.decisions.length} entry(ies)
                  </span>
                </div>
                {payload.decisions.length === 0 ? (
                  <p className="text-xs text-[#68736F]">No decision summaries included.</p>
                ) : (
                  <div className="grid grid-cols-1 gap-3">
                    {payload.decisions.map((dec, idx) => (
                      <div
                        key={`${dec.title}-${idx}`}
                        className="rounded-xl border border-[#DCE2DC] bg-[#FAFAF7] p-4 space-y-1.5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="text-sm font-semibold text-[#172321]">{dec.title}</div>
                          <span className="text-[11px] font-medium px-2 py-0.5 rounded-md border bg-[#E6F1EE] text-[#1C6055] border-[#C5DDD7]">
                            {dec.verdict}
                          </span>
                        </div>
                        <p className="text-xs text-[#43504C] leading-relaxed">{dec.rationale}</p>
                        <div className="text-[11px] text-[#68736F]">
                          Next review: {dec.nextReviewDate}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )}

            {/* Privacy Boundary Footer */}
            <footer className="rounded-xl border border-[#DCE2DC] bg-[#F2F3ED] p-4 sm:p-5 space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#172321]">
                <Lock className="w-3.5 h-3.5 text-[#24786A]" />
                Privacy boundary &amp; Meridian attribution
              </div>
              <p className="text-xs text-[#43504C] leading-relaxed">
                This report contains only selected summary fields prepared with{' '}
                <strong className="text-[#172321]">Meridian</strong>. The following private
                workspace data is excluded from shared views and exports:
              </p>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[11px] text-[#43504C]">
                {payload.excludedFields.map((item) => (
                  <li key={item} className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#24786A] shrink-0" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </footer>
          </div>
        </article>
      </div>
    </div>
  );
}
