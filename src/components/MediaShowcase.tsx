import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Play, Pause, ChevronLeft, ChevronRight, ArrowRight } from 'lucide-react';
import type { DivisionId } from '../data/ventures';

interface ReelChapter {
  id: string;
  num: string;
  title: string;
  subtitle: string;
  tracks: string;
  image: string;
  alt: string;
  actionLabel: string;
  target:
    | { kind: 'view'; view: 'ventures' | 'orbital' | 'ai' | 'workspace' }
    | { kind: 'division'; division: DivisionId };
  zoomStart: number;
  zoomEnd: number;
  panX: [string, string];
}

const CHAPTERS: readonly ReelChapter[] = [
  {
    id: 'campus',
    num: '01',
    title: 'One campus for every YC thesis',
    subtitle:
      'Replace scattered spreadsheets and bookmark folders with a single weekly-updated library covering official Request-for-Startups tracks.',
    tracks: 'Live Library · Updated Weekly',
    image: '/src/assets/images/hero_yc_campus_1798292532558.jpg',
    alt: 'Founders discussing plans outside brick startup campus buildings at golden hour',
    actionLabel: 'Browse directory',
    target: { kind: 'view', view: 'ventures' },
    zoomStart: 1.0,
    zoomEnd: 1.07,
    panX: ['0%', '-1.5%'],
  },
  {
    id: 'orbital',
    num: '02',
    title: 'Orbital compute & launch cadence',
    subtitle:
      'Explore the interactive 3D Spatial Twin linking reusable launch boosters, microgravity manufacturing, and optical laser relays.',
    tracks: 'Tracks #01, #30, #31, #40',
    image: '/src/assets/images/hero_meridian_orbital_1798173556587.jpg',
    alt: 'Orbital manufacturing station and reusable spacecraft above Earth twilight limb',
    actionLabel: 'Open 3D model',
    target: { kind: 'view', view: 'orbital' },
    zoomStart: 1.06,
    zoomEnd: 1.0,
    panX: ['-1%', '1%'],
  },
  {
    id: 'robotics',
    num: '03',
    title: 'American robotics & fab cells',
    subtitle:
      'Model actuator BOM curves, CNC cycle times, and autonomous factory economics side by side with editable unit sliders.',
    tracks: 'Tracks #03, #34, #49, #62',
    image: '/src/assets/images/division_robotics_fab_1798173556573.jpg',
    alt: 'Articulated industrial robot arm assembling a precision-machined aluminum airframe part',
    actionLabel: 'Explore hardware tracks',
    target: { kind: 'division', division: 'space-hardware' },
    zoomStart: 1.0,
    zoomEnd: 1.08,
    panX: ['1%', '-1%'],
  },
  {
    id: 'silicon',
    num: '04',
    title: 'Inference chips & supply resilience',
    subtitle:
      'Draft executive memos, risk audits, and partner narratives grounded in live web search citations for semiconductor supply chains.',
    tracks: 'Tracks #32, #33, #42',
    image: '/src/assets/images/division_semiconductor_wafer_1798173557631.jpg',
    alt: 'Macro view of a golden patterned silicon semiconductor wafer on dark slate',
    actionLabel: 'Open Strategy Advisor',
    target: { kind: 'view', view: 'ai' },
    zoomStart: 1.07,
    zoomEnd: 1.01,
    panX: ['0%', '1.5%'],
  },
  {
    id: 'ocean',
    num: '05',
    title: 'Offshore floating data centers',
    subtitle:
      'Inspect deep-sea liquid-cooled compute nodes inside the 3D viewport and link infrastructure opportunities directly to your CRM.',
    tracks: 'Tracks #09, #24, #21',
    image: '/src/assets/images/division_floating_dc_1798173557377.jpg',
    alt: 'Floating offshore data center barge lit with warm deck walkways over calm twilight ocean',
    actionLabel: 'Inspect ocean node',
    target: { kind: 'view', view: 'orbital' },
    zoomStart: 1.0,
    zoomEnd: 1.06,
    panX: ['-1.2%', '0.8%'],
  },
  {
    id: 'demoday',
    num: '06',
    title: 'Demo Day intake & CRM pipeline',
    subtitle:
      'Create live Google Forms, track incoming partner interest on a Kanban board, and export approval-ready quotes in seconds.',
    tracks: 'Tracks #23, #55, #60, #65',
    image: '/src/assets/images/yc_demo_day_hall_1798292533079.jpg',
    alt: 'Bright timber auditorium packed with founders and investors during Demo Day presentations',
    actionLabel: 'Open workspace',
    target: { kind: 'view', view: 'workspace' },
    zoomStart: 1.05,
    zoomEnd: 1.0,
    panX: ['0.8%', '-0.8%'],
  },
];

const DURATION_MS = 5500;

interface Props {
  embedded?: boolean;
  onNavigate: (view: 'overview' | 'ventures' | 'orbital' | 'ai' | 'workspace') => void;
  onJumpToDivision: (div: DivisionId) => void;
}

export function MediaShowcase({ embedded = false, onNavigate, onJumpToDivision }: Props) {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [progress, setProgress] = useState(0);

  const chapter = CHAPTERS[index];

  useEffect(() => {
    if (!playing) return;
    const stepMs = 80;
    const timer = window.setInterval(() => {
      setProgress((prev) => {
        const next = prev + (stepMs / DURATION_MS) * 100;
        if (next >= 100) {
          setIndex((cur) => (cur + 1) % CHAPTERS.length);
          return 0;
        }
        return next;
      });
    }, stepMs);
    return () => window.clearInterval(timer);
  }, [playing, index]);

  const goTo = (nextIdx: number) => {
    setIndex((nextIdx + CHAPTERS.length) % CHAPTERS.length);
    setProgress(0);
  };

  const handleAction = () => {
    if (chapter.target.kind === 'division') {
      onJumpToDivision(chapter.target.division);
    } else {
      onNavigate(chapter.target.view);
    }
  };

  return (
    <section className={embedded ? 'space-y-4' : 'max-w-[1360px] mx-auto px-6 space-y-6'}>
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          {embedded ? (
            <p className="text-sm text-[#43504C]">
              Step through Meridian’s six showcase chapters — pause, scrub, or jump straight into any live module.
            </p>
          ) : (
            <>
              <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#172321]">
                Interactive platform reel
              </h2>
              <p className="text-sm text-[#43504C] mt-1">
                Step through Meridian’s six showcase chapters — pause, scrub, or jump straight into any live module.
              </p>
            </>
          )}
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => goTo(index - 1)}
            aria-label="Previous chapter"
            className="w-9 h-9 rounded-lg border border-[#C6CFC7] bg-white hover:bg-[#EAECE5] text-[#172321] flex items-center justify-center transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setPlaying((p) => !p)}
            aria-label={playing ? 'Pause reel' : 'Play reel'}
            className="h-9 px-3.5 rounded-lg border border-[#C6CFC7] bg-white hover:bg-[#EAECE5] text-xs font-medium text-[#172321] inline-flex items-center gap-1.5 transition-colors"
          >
            {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            {playing ? 'Pause' : 'Play'}
          </button>
          <button
            type="button"
            onClick={() => goTo(index + 1)}
            aria-label="Next chapter"
            className="w-9 h-9 rounded-lg border border-[#C6CFC7] bg-white hover:bg-[#EAECE5] text-[#172321] flex items-center justify-center transition-colors"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main animated cinema viewport (stacked caption on mobile, overlay on sm+) */}
      <div className="relative rounded-2xl overflow-hidden border border-[#DCE2DC] bg-[#0B0E14] w-full">
        <div className="relative aspect-[16/9] sm:max-h-[540px] w-full overflow-hidden">
          <AnimatePresence mode="wait">
            <motion.div
              key={chapter.id}
              initial={{ opacity: 0.15 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0.15 }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              className="absolute inset-0"
            >
              <motion.img
                src={chapter.image}
                alt={chapter.alt}
                referrerPolicy="no-referrer"
                initial={{ scale: chapter.zoomStart, x: chapter.panX[0] }}
                animate={
                  playing
                    ? { scale: chapter.zoomEnd, x: chapter.panX[1] }
                    : { scale: chapter.zoomStart, x: chapter.panX[0] }
                }
                transition={{ duration: DURATION_MS / 1000, ease: 'linear' }}
                className="w-full h-full object-cover"
              />
              <div className="hidden sm:block absolute inset-0 bg-gradient-to-t from-[#090C12]/92 via-[#090C12]/42 to-transparent" />
              <div className="hidden sm:block absolute inset-0 bg-gradient-to-r from-[#090C12]/80 via-[#090C12]/25 to-transparent" />
            </motion.div>
          </AnimatePresence>

          {/* Continuous top hairline progress indicator */}
          <div className="absolute inset-x-0 top-0 h-1 bg-white/15">
            <div
              style={{ width: `${Math.min(100, progress)}%` }}
              className="h-full bg-[#24786A] transition-[width] duration-75 ease-linear"
            />
          </div>
        </div>

        {/* Caption + direct action (below image on mobile, bottom overlay on sm+) */}
        <div className="relative sm:absolute sm:inset-x-0 sm:bottom-0 p-5 sm:p-8 lg:p-10 flex flex-col sm:flex-row sm:items-end justify-between gap-4 sm:gap-5 bg-[#0B0E14] sm:bg-transparent">
          <div className="max-w-xl space-y-1.5 sm:space-y-2">
            <div className="text-xs font-mono text-[#BBD7D0]">
              {chapter.num} · {chapter.tracks}
            </div>
            <h3 className="text-xl sm:text-2xl lg:text-3xl font-semibold text-white tracking-tight leading-snug">
              {chapter.title}
            </h3>
            <p className="text-xs sm:text-sm text-[#C6CFC7] leading-relaxed">
              {chapter.subtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={handleAction}
            className="h-10 px-5 rounded-lg bg-[#24786A] hover:bg-[#1C6055] text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 shrink-0 whitespace-nowrap transition-colors w-full sm:w-auto"
          >
            {chapter.actionLabel}
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Chapter thumbnail strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
        {CHAPTERS.map((item, idx) => {
          const active = idx === index;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => goTo(idx)}
              className={`group text-left rounded-xl border overflow-hidden transition-colors ${
                active
                  ? 'border-[#24786A] bg-[#EAF3F0]'
                  : 'border-[#DCE2DC] bg-white hover:border-[#C6CFC7]'
              }`}
            >
              <div className="aspect-[16/9] w-full overflow-hidden bg-[#172321]">
                <img
                  src={item.image}
                  alt={item.alt}
                  referrerPolicy="no-referrer"
                  className={`w-full h-full object-cover transition-transform duration-300 ${
                    active ? 'scale-105 opacity-100' : 'opacity-80 group-hover:opacity-100 group-hover:scale-105'
                  }`}
                />
              </div>
              <div className="p-2.5 space-y-0.5">
                <div className="text-[11px] font-mono text-[#68736F]">{item.num}</div>
                <div
                  className={`text-[11px] font-semibold truncate ${
                    active ? 'text-[#24786A]' : 'text-[#172321]'
                  }`}
                >
                  {item.title}
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
