import { useState } from 'react';
import { ArrowRight, RotateCw } from 'lucide-react';
import { KIP_MASCOT_URL, KIP_TIPS } from '../data/arena';

interface Props {
  onOpenArena: () => void;
  onJumpMatchmaker?: () => void;
}

export function KipBanner({ onOpenArena, onJumpMatchmaker }: Props) {
  const [tipIndex, setTipIndex] = useState(0);
  const currentTip = KIP_TIPS[tipIndex % KIP_TIPS.length];

  return (
    <section className="max-w-[1360px] mx-auto px-6">
      <div className="rounded-2xl border border-[#E5E7EB] bg-[#F6F7F9] p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center gap-6">
        <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl overflow-hidden border border-[#E5E7EB] bg-white shrink-0">
          <img
            src={KIP_MASCOT_URL}
            alt="Kip, Meridian's origami fox mascot holding a startup blueprint"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>

        <div className="flex-1 min-w-0 space-y-2">
          <div className="text-xs font-mono text-[#F26522]">
            Meet Kip · Meridian Trademark Guide
          </div>
          <h2 className="text-xl sm:text-2xl font-semibold tracking-tight text-[#111318]">
            New startup drops every Monday. Bid, steal, and defend your edge.
          </h2>
          <p className="text-sm text-[#4B5563] leading-relaxed max-w-2xl">
            “{currentTip}”
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setTipIndex((i) => (i + 1) % KIP_TIPS.length)}
            className="h-10 px-3.5 rounded-lg border border-[#D1D5DB] bg-white hover:bg-[#ECEEF2] text-xs font-medium text-[#111318] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <RotateCw className="w-3.5 h-3.5" />
            Next Tip
          </button>
          {onJumpMatchmaker && (
            <button
              type="button"
              onClick={onJumpMatchmaker}
              className="h-10 px-3.5 rounded-lg border border-[#D1D5DB] bg-white hover:bg-[#ECEEF2] text-xs font-medium text-[#111318] transition-colors whitespace-nowrap"
            >
              Matchmaker
            </button>
          )}
          <button
            type="button"
            onClick={onOpenArena}
            className="h-10 px-4 rounded-lg bg-[#F26522] hover:bg-[#DC5416] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            Open Live Arena
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </section>
  );
}
