import { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Check, Copy, Download, ExternalLink, Share2, X } from 'lucide-react';
import { buildArenaBadgeDataUrl, type ArenaRankCardPayload } from '../utils/shareCard';
import {
  buildArenaRankShareText,
  buildLinkedInShareHref,
  buildXShareHref,
} from '../utils/community';

interface Props {
  open: boolean;
  payload: ArenaRankCardPayload;
  onClose: () => void;
}

export function ShareRankModal({ open, payload, onClose }: Props) {
  const [copied, setCopied] = useState(false);

  const previewUrl = useMemo(() => {
    if (!open || typeof document === 'undefined') return null;
    return buildArenaBadgeDataUrl(payload);
  }, [open, payload]);

  const appUrl = typeof window !== 'undefined' ? window.location.origin : '';
  const shareText = buildArenaRankShareText({
    rank: payload.rank,
    portfolioValueFc: payload.portfolioValueFc,
    stealsWon: payload.stealsWon,
    streakDays: payload.streakDays,
    handle: payload.handle,
  });

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(`${shareText} ${appUrl}`.trim());
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  const handleDownload = () => {
    if (!previewUrl) return;
    const a = document.createElement('a');
    a.href = previewUrl;
    a.download = `meridian-arena-${payload.handle.replace(/[^a-zA-Z0-9]/g, '') || 'rank'}.png`;
    a.click();
  };

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-xs"
          onClick={onClose}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Share Arena standings scorecard"
            initial={{ opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl rounded-2xl border border-[#E5E7EB] bg-white overflow-hidden shadow-2xl"
          >
            <div className="px-5 py-4 border-b border-[#E5E7EB] flex items-center justify-between gap-4">
              <div>
                <h3 className="text-base font-semibold text-[#111318]">
                  Share Your Live Standings
                </h3>
                <p className="text-xs text-[#6B7280]">
                  Export your 1200×630 Arena & Streak scorecard for X, LinkedIn, or Slack.
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close share dialog"
                className="h-8 w-8 rounded-lg border border-[#E5E7EB] inline-flex items-center justify-center text-[#4B5563] hover:text-[#111318]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              {previewUrl && (
                <img
                  src={previewUrl}
                  alt="Meridian Arena standings scorecard"
                  className="w-full aspect-[1200/630] rounded-xl border border-[#E5E7EB] object-cover"
                />
              )}

              <div className="rounded-xl border border-[#E5E7EB] bg-[#F6F7F9] p-3 text-xs text-[#4B5563]">
                {shareText}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <button
                  type="button"
                  onClick={handleDownload}
                  className="h-10 px-3 rounded-lg bg-[#F26522] hover:bg-[#DC5416] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  Save PNG
                </button>
                <a
                  href={buildXShareHref(shareText, appUrl)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-10 px-3 rounded-lg border border-[#E5E7EB] bg-white hover:border-[#D1D5DB] text-[#111318] text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  Post on X
                </a>
                <a
                  href={buildLinkedInShareHref(appUrl)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-10 px-3 rounded-lg border border-[#E5E7EB] bg-white hover:border-[#D1D5DB] text-[#111318] text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                >
                  LinkedIn
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
                <button
                  type="button"
                  onClick={() => void handleCopy()}
                  className="h-10 px-3 rounded-lg border border-[#E5E7EB] bg-white hover:border-[#D1D5DB] text-[#111318] text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  {copied ? 'Copied' : 'Copy Text'}
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
