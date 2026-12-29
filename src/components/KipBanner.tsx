import { useState } from 'react';
import { ArrowRight, RotateCw } from 'lucide-react';
import { KIP_MASCOT_URL, KIP_TIPS } from '../data/arena';

interface Props {
  onOpenArena: () => void;
  onOpenPulse?: () => void;
  onJumpSection: (sectionId: string) => void;
}

export function KipBanner({ onOpenArena, onOpenPulse, onJumpSection }: Props) {
  const [tipIndex, setTipIndex] = useState(0);
  const currentTip = KIP_TIPS[tipIndex % KIP_TIPS.length];

  return (
    <section className="max-w-[1360px] mx-auto px-6">
      <div className="rounded-2xl border border-[#DCE2DC] bg-white px-5 py-4 sm:px-6 sm:py-5 flex flex-col lg:flex-row items-start lg:items-center gap-4 lg:gap-6">
        <div className="flex items-center gap-4 flex-1 min-w-0">
          <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-xl overflow-hidden border border-[#DCE2DC] bg-white shrink-0">
            <img
              src={KIP_MASCOT_URL}
              alt="Kip, Meridian's origami fox mascot holding a startup blueprint"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="min-w-0 space-y-1">
            <div className="text-[11px] font-mono text-[#24786A]">
              Kip · Trademark Guide
            </div>
            <p className="text-xs sm:text-sm text-[#172321] leading-snug line-clamp-2">
              “{currentTip}”
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setTipIndex((i) => (i + 1) % KIP_TIPS.length)}
            className="h-9 px-3 rounded-lg border border-[#C6CFC7] bg-white hover:bg-[#E4E7DF] text-xs font-medium text-[#172321] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <RotateCw className="w-3.5 h-3.5" />
            Next Tip
          </button>
          <button
            type="button"
            onClick={() => onJumpSection('founder-stories')}
            className="h-9 px-3 rounded-lg border border-[#C6CFC7] bg-white hover:bg-[#E4E7DF] text-xs font-medium text-[#172321] transition-colors whitespace-nowrap"
          >
            Founder Stories
          </button>
          {onOpenPulse && (
            <button
              type="button"
              onClick={onOpenPulse}
              className="h-9 px-3 rounded-lg border border-[#172321]/15 bg-[#172321] hover:bg-[#233330] text-white text-xs font-semibold transition-colors whitespace-nowrap"
            >
              Founder Pulse
            </button>
          )}
          <button
            type="button"
            onClick={onOpenArena}
            className="h-9 px-3.5 rounded-lg bg-[#24786A] hover:bg-[#1C6055] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            Arena
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </section>
  );
}
