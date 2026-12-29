import { useMemo, useState } from 'react';
import { ArrowRight, Check, Copy, Download, Eye, X } from 'lucide-react';
import {
  FREE_RESOURCES,
  downloadFreeResource,
  evaluateJourneyProgress,
  type FreeResourceItem,
  type JourneyStepState,
} from '../utils/freeResources';
import { loadValidationWorkspaces } from '../utils/validationWorkspace';
import { loadTrackedExperiments } from '../utils/experimentTracker';
import { loadJournalEntries } from '../utils/decisionJournal';
import { EDITORIAL_MEDIA } from '../utils/editorialMedia';

const RESOURCE_IMAGES: Record<FreeResourceItem['id'], { src: string; alt: string }> = {
  'opportunity-template': {
    src: EDITORIAL_MEDIA.evidenceArchive.src,
    alt: EDITORIAL_MEDIA.evidenceArchive.alt,
  },
  'validation-checklist': {
    src: EDITORIAL_MEDIA.experimentsTable.src,
    alt: EDITORIAL_MEDIA.experimentsTable.alt,
  },
  'research-example': {
    src: EDITORIAL_MEDIA.decisionLedger.src,
    alt: EDITORIAL_MEDIA.decisionLedger.alt,
  },
  'interview-script': {
    src: EDITORIAL_MEDIA.workflowDiscover.src,
    alt: EDITORIAL_MEDIA.workflowDiscover.alt,
  },
};

interface Props {
  savedOpportunities?: number;
  onNavigate: (view: 'validate' | 'reports' | 'experiments' | 'discover') => void;
  onOpenExampleReport?: () => void;
}

export function FreeResourcesJourneySection({
  savedOpportunities = 0,
  onNavigate,
  onOpenExampleReport,
}: Props) {
  const [downloadedId, setDownloadedId] = useState<string | null>(null);
  const [previewResource, setPreviewResource] = useState<FreeResourceItem | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const steps = useMemo(() => {
    let validationWorkspaces = 0;
    let experimentsTotal = 0;
    let experimentsCompleted = 0;
    let decisionsLogged = 0;
    try {
      validationWorkspaces = Object.keys(loadValidationWorkspaces()).length;
      const exps = loadTrackedExperiments();
      experimentsTotal = exps.length;
      experimentsCompleted = exps.filter((e) => e.status === 'completed').length;
      decisionsLogged = loadJournalEntries().length;
    } catch {
      // Fall back to zero counts when storage is unavailable
    }
    return evaluateJourneyProgress({
      savedOpportunities,
      validationWorkspaces,
      experimentsTotal,
      experimentsCompleted,
      decisionsLogged,
      reportsOrExportsReady: true,
    });
  }, [savedOpportunities]);

  const handleStepAction = (id: JourneyStepState['id']) => {
    if (id === 'resources') {
      document.getElementById('resource-templates')?.scrollIntoView({ behavior: 'smooth' });
    } else if (id === 'workspace') {
      onNavigate('validate');
    } else if (id === 'result') {
      onNavigate('reports');
    } else if (id === 'share') {
      onNavigate('experiments');
    } else {
      document.getElementById('plans')?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleDownload = (resource: FreeResourceItem) => {
    downloadFreeResource(resource);
    setDownloadedId(resource.id);
    window.setTimeout(() => {
      setDownloadedId((prev) => (prev === resource.id ? null : prev));
    }, 2200);
  };

  const handleCopy = async (resource: FreeResourceItem) => {
    try {
      await navigator.clipboard.writeText(resource.content);
      setCopiedId(resource.id);
      window.setTimeout(() => {
        setCopiedId((prev) => (prev === resource.id ? null : prev));
      }, 2000);
    } catch {
      // Clipboard unavailable; ignore quietly
    }
  };

  return (
    <section
      id="free-resources"
      aria-labelledby="free-resources-heading"
      className="scroll-mt-24 max-w-[1200px] mx-auto px-5 sm:px-6 space-y-10"
    >
      {/* Header */}
      <div className="space-y-2.5 max-w-2xl">
        <p className="text-xs font-medium text-[#8A562B]">How you get value first</p>
        <h2
          id="free-resources-heading"
          className="text-3xl sm:text-4xl text-[#172321] leading-[1.15] [text-wrap:balance]"
        >
          Start with useful free tools — upgrade only when the workflow proves itself
        </h2>
        <p className="text-sm sm:text-[15px] text-[#43504C] leading-relaxed">
          Grab practical templates and checklists with no sign-in required. Turn an opportunity into a source-linked report, share it for feedback, and only consider paid plans for deeper ongoing analysis.
        </p>
      </div>

      {/* 5-Stage Value Ladder */}
      <div className="rounded-2xl border border-[#DCE2DC] bg-white overflow-hidden">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 divide-y lg:divide-y-0 lg:divide-x divide-[#DCE2DC]">
          {steps.map((step) => {
            const isDone = step.status === 'done';
            return (
              <div
                key={step.id}
                className="p-5 flex flex-col justify-between gap-4 bg-white hover:bg-[#FAFAF7] transition-colors"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-mono text-[#8A562B]">{step.index}</span>
                    <span
                      className={`text-[10px] font-medium px-2 py-0.5 rounded-md border ${
                        isDone
                          ? 'bg-[#E6F1EE] text-[#1C6055] border-[#C5DDD7]'
                          : 'bg-[#F2F3ED] text-[#43504C] border-[#DCE2DC]'
                      }`}
                    >
                      {isDone ? 'Completed' : step.statusLabel}
                    </span>
                  </div>
                  <h3 className="text-base font-medium text-[#172321] leading-snug">
                    {step.title}
                  </h3>
                  <p className="text-xs text-[#43504C] leading-relaxed">
                    {step.description}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => handleStepAction(step.id)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#24786A] hover:text-[#1C6055] transition-colors self-start"
                >
                  {step.actionLabel}
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* 3 Downloadable Free Resources */}
      <div id="resource-templates" className="scroll-mt-24 space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="space-y-1">
            <h3 className="text-2xl text-[#172321]">Free validation toolkit</h3>
            <p className="text-xs sm:text-sm text-[#68736F]">
              Download clean Markdown files for Notion, Obsidian, Google Docs, or plain text — fewer pages, real evidence, no email gate.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-xs font-medium text-[#24786A]">
              4 free downloads · No account needed
            </span>
            {onOpenExampleReport && (
              <button
                type="button"
                onClick={onOpenExampleReport}
                className="h-8 px-3 rounded-lg border border-[#C6CFC7] bg-white hover:bg-[#F2F3ED] text-xs font-semibold text-[#172321] inline-flex items-center gap-1.5 transition-colors"
              >
                <Eye className="w-3.5 h-3.5" />
                Inspect public example report
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-stretch">
          {FREE_RESOURCES.map((resource) => {
            const media = RESOURCE_IMAGES[resource.id];
            const isDownloaded = downloadedId === resource.id;
            const isPreviewOpen = previewResource?.id === resource.id;
            return (
              <article
                key={resource.id}
                className="rounded-2xl border border-[#DCE2DC] bg-white overflow-hidden flex flex-col justify-between card-lift"
              >
                <div>
                  <div className="relative aspect-[16/9] bg-[#EAECE5] border-b border-[#DCE2DC] overflow-hidden">
                    <img
                      src={media.src}
                      alt={media.alt}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover object-center"
                    />
                  </div>
                  <div className="p-5 sm:p-6 space-y-3">
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="font-mono text-[#8A562B]">{resource.category}</span>
                      <span className="text-[#68736F]">{resource.formatLabel}</span>
                    </div>
                    <h4 className="text-xl text-[#172321]">{resource.title}</h4>
                    <p className="text-xs text-[#43504C] leading-relaxed">{resource.summary}</p>
                    <ul className="space-y-1.5 pt-1 text-xs text-[#364440]">
                      {resource.previewPoints.map((pt) => (
                        <li key={pt} className="flex items-start gap-2">
                          <Check className="w-3.5 h-3.5 text-[#24786A] shrink-0 mt-0.5" />
                          <span>{pt}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="px-5 sm:px-6 pb-5 sm:pb-6 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleDownload(resource)}
                    className="flex-1 h-9 px-3.5 rounded-xl bg-[#24786A] hover:bg-[#1C6055] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
                  >
                    {isDownloaded ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        Downloaded
                      </>
                    ) : (
                      <>
                        <Download className="w-3.5 h-3.5" />
                        Download (.md)
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setPreviewResource((prev) =>
                        prev?.id === resource.id ? null : resource
                      )
                    }
                    className={`h-9 px-3 rounded-xl border text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                      isPreviewOpen
                        ? 'border-[#24786A] bg-[#E6F1EE] text-[#1C6055]'
                        : 'border-[#C6CFC7] bg-white hover:bg-[#F2F3ED] text-[#172321]'
                    }`}
                  >
                    <Eye className="w-3.5 h-3.5" />
                    {isPreviewOpen ? 'Hide' : 'Preview'}
                  </button>
                </div>
              </article>
            );
          })}
        </div>

        {/* Inline Template Preview Drawer */}
        {previewResource && (
          <div className="rounded-2xl border border-[#DCE2DC] bg-white overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#DCE2DC] bg-[#F2F3ED] flex flex-wrap items-center justify-between gap-2">
              <div className="space-y-0.5">
                <div className="text-xs font-semibold text-[#172321]">
                  {previewResource.title}
                </div>
                <div className="text-[11px] font-mono text-[#68736F]">
                  {previewResource.filename}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleCopy(previewResource)}
                  className="h-8 px-3 rounded-lg border border-[#C6CFC7] bg-white hover:bg-[#FAFAF7] text-xs font-medium text-[#172321] inline-flex items-center gap-1.5 transition-colors"
                >
                  {copiedId === previewResource.id ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-[#24786A]" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      Copy text
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewResource(null)}
                  aria-label="Close preview"
                  className="h-8 w-8 rounded-lg border border-[#C6CFC7] bg-white hover:bg-[#FAFAF7] inline-flex items-center justify-center text-[#43504C]"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
            <pre className="p-5 text-xs leading-relaxed text-[#172321] bg-[#FAFAF7] overflow-x-auto whitespace-pre-wrap font-mono max-h-[380px]">
              {previewResource.content}
            </pre>
          </div>
        )}
      </div>
    </section>
  );
}
