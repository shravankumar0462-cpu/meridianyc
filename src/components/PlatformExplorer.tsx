import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight, Check, Minus } from 'lucide-react';
import type { DivisionId } from '../data/ventures';
import { MediaShowcase } from './MediaShowcase';

interface DivisionStat {
  id: DivisionId;
  name: string;
  count: number;
  totalAlloc: number;
  sharePct: number;
}

interface StageBucket {
  stage: string;
  label: string;
  count: number;
  sharePct: number;
  allocatedMillions: number;
}

interface ComparisonRow {
  capability: string;
  manual: string;
  meridian: string;
}

interface Props {
  divisionStats: DivisionStat[];
  stageBreakdown: StageBucket[];
  comparisonRows: readonly ComparisonRow[];
  onNavigate: (view: 'overview' | 'arena' | 'pulse' | 'ventures' | 'orbital' | 'ai' | 'workspace') => void;
  onJumpToDivision: (div: DivisionId) => void;
}

type ExplorerTab = 'focus' | 'capital' | 'reel' | 'compare';

const TABS: Array<{ id: ExplorerTab; label: string }> = [
  { id: 'focus', label: 'Focus Areas' },
  { id: 'capital', label: 'Capital & Stages' },
  { id: 'reel', label: 'Platform Reel' },
  { id: 'compare', label: 'Why Meridian' },
];

const FOCUS_CARDS: Array<{
  title: string;
  meta: string;
  desc: string;
  img: string;
  alt: string;
  division: DivisionId;
}> = [
  {
    title: 'Software, Agents & Tiny Teams',
    meta: 'AI Infrastructure · Agents',
    desc: 'Multi-agent software, vertical models, and small teams running large-scale SaaS operations with tight feedback loops.',
    img: '/src/assets/images/yc_founders_office_1798292532308.jpg',
    alt: 'Three startup founders working together around a wooden table in a sunlit brick San Francisco loft office',
    division: 'ai-infra',
  },
  {
    title: 'American Robotics & Rapid Hardware',
    meta: 'Robotics · Manufacturing',
    desc: 'Actuator test benches, domestic manufacturing cells, rapid CNC shops, and developer tools for real-world robots.',
    img: '/src/assets/images/yc_hardware_bench_1798292534664.jpg',
    alt: 'Robotics engineer calibrating a machined aluminum actuator and circuit board on a garage workbench',
    division: 'space-hardware',
  },
  {
    title: 'Compute Infrastructure & Supply Chains',
    meta: 'Power · Cooling · Silicon',
    desc: 'Data center power, cooling hardware, custom inference chips, and floating compute vessels built for reliability.',
    img: '/src/assets/images/yc_server_aisle_1798292535229.jpg',
    alt: 'Clean daylight corridor of matte charcoal server racks in a modern compute facility',
    division: 'space-hardware',
  },
];

export function PlatformExplorer({
  divisionStats,
  stageBreakdown,
  comparisonRows,
  onNavigate,
  onJumpToDivision,
}: Props) {
  const [tab, setTab] = useState<ExplorerTab>('focus');

  return (
    <section id="explorer" className="scroll-mt-24 max-w-[1360px] mx-auto px-6 space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <div className="text-xs font-mono text-[#F26522]">Interactive Ecosystem Explorer</div>
          <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#111318]">
            Where founders are building right now
          </h2>
          <p className="text-sm text-[#4B5563] max-w-2xl">
            Switch views to explore active sectors, inspect live capital and stage allocation, scrub the platform reel, or compare Meridian against manual spreadsheets.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Ecosystem explorer views"
          className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl border border-[#E5E7EB] bg-[#F6F7F9] self-start lg:self-auto"
        >
          {TABS.map((t) => {
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(t.id)}
                className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-white text-[#111318] shadow-xs font-semibold'
                    : 'text-[#4B5563] hover:text-[#111318]'
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </div>
      </div>

      <AnimatePresence mode="wait">
        {tab === 'focus' && (
          <motion.div
            key="focus"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch"
          >
            {FOCUS_CARDS.map((card) => (
              <button
                key={card.title}
                type="button"
                onClick={() => onJumpToDivision(card.division)}
                className="group text-left rounded-xl border border-[#E5E7EB] bg-white overflow-hidden flex flex-col h-full hover:border-[#D1D5DB] hover:-translate-y-0.5 hover:shadow-[0_10px_28px_rgba(17,19,24,0.07)] transition-all duration-200"
              >
                <div className="aspect-[16/10] w-full overflow-hidden bg-[#F3F4F6]">
                  <img
                    src={card.img}
                    alt={card.alt}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                  />
                </div>
                <div className="p-5 flex flex-col flex-1 justify-between gap-3">
                  <div>
                    <div className="text-[11px] text-[#6B7280] font-mono">{card.meta}</div>
                    <h3 className="text-base font-semibold text-[#111318] mt-1 leading-snug">
                      {card.title}
                    </h3>
                    <p className="text-xs text-[#4B5563] mt-1.5 leading-relaxed">{card.desc}</p>
                  </div>
                  <div className="text-xs font-semibold text-[#F26522] inline-flex items-center gap-1">
                    Explore tracks
                    <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                  </div>
                </div>
              </button>
            ))}
          </motion.div>
        )}

        {tab === 'capital' && (
          <motion.div
            key="capital"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch"
          >
            <div className="lg:col-span-8 bg-white border border-[#E5E7EB] rounded-xl p-6 flex flex-col justify-between gap-5">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                <div>
                  <h3 className="text-lg font-semibold text-[#111318]">
                    Capital by operating group
                  </h3>
                  <p className="text-xs text-[#6B7280] mt-0.5">
                    Click any group to filter the directory and edit live allocations.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('ai')}
                  className="text-xs font-semibold text-[#F26522] hover:text-[#DC5416] whitespace-nowrap"
                >
                  Open Advisor
                </button>
              </div>
              <div className="space-y-3.5">
                {divisionStats.map((div) => (
                  <button
                    key={div.id}
                    type="button"
                    onClick={() => onJumpToDivision(div.id)}
                    className="w-full text-left group space-y-1.5"
                  >
                    <div className="flex items-center justify-between text-xs gap-4">
                      <div className="text-[#111318] font-medium group-hover:text-[#F26522] transition-colors truncate">
                        {div.name}
                        <span className="text-[#6B7280] ml-2 font-normal">{div.count} tracks</span>
                      </div>
                      <div className="font-mono tabular-nums text-[#374151] shrink-0">
                        ${div.totalAlloc.toLocaleString('en-US')}M · {div.sharePct.toFixed(1)}%
                      </div>
                    </div>
                    <div className="h-2 rounded-full bg-[#ECEEF2] dark:bg-[#1F2534] overflow-hidden">
                      <div
                        style={{ width: `${Math.max(1, div.sharePct)}%` }}
                        className="h-full bg-[#F26522] rounded-full transition-all duration-300"
                      />
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div className="lg:col-span-4 bg-white border border-[#E5E7EB] rounded-xl p-6 flex flex-col justify-between gap-5">
              <div>
                <h3 className="text-lg font-semibold text-[#111318]">Stage mix</h3>
                <p className="text-xs text-[#6B7280] mt-0.5">
                  Current status across active tracks in our weekly library.
                </p>
              </div>
              <div className="space-y-4 flex-1 flex flex-col justify-center">
                {stageBreakdown.map((bucket) => (
                  <div key={bucket.stage} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[#111318] font-medium">{bucket.label}</span>
                      <span className="font-mono tabular-nums text-[#4B5563]">
                        {bucket.count} · {bucket.sharePct.toFixed(1)}%
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-[#ECEEF2] dark:bg-[#1F2534] overflow-hidden">
                      <div
                        style={{ width: `${Math.max(1, bucket.sharePct)}%` }}
                        className={`h-full rounded-full ${
                          bucket.stage === 'active'
                            ? 'bg-[#F26522]'
                            : bucket.stage === 'scaling'
                            ? 'bg-[#111318] dark:bg-[#D1D5DB]'
                            : bucket.stage === 'building'
                            ? 'bg-[#6B7280]'
                            : 'bg-[#9CA3AF]'
                        }`}
                      />
                    </div>
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => onNavigate('ventures')}
                  className="h-10 rounded-lg border border-[#D1D5DB] hover:bg-[#F3F4F6] text-xs font-semibold text-[#111318] inline-flex items-center justify-center gap-1.5 transition-colors"
                >
                  Edit stages
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('orbital')}
                  className="h-10 rounded-lg bg-[#111318] hover:bg-[#252932] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
                >
                  3D Model
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </motion.div>
        )}

        {tab === 'reel' && (
          <motion.div
            key="reel"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
          >
            <MediaShowcase
              embedded
              onNavigate={onNavigate}
              onJumpToDivision={onJumpToDivision}
            />
          </motion.div>
        )}

        {tab === 'compare' && (
          <motion.div
            key="compare"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch"
          >
            <div className="lg:col-span-5 overflow-hidden rounded-xl border border-[#E5E7EB] bg-[#F3F4F6] min-h-[260px]">
              <img
                src="/src/assets/images/yc_demo_day_hall_1798292533079.jpg"
                alt="Startup founder presenting on stage in front of investors at a modern Silicon Valley demo day auditorium"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-center"
              />
            </div>
            <div className="lg:col-span-7 overflow-x-auto rounded-xl border border-[#E5E7EB] bg-white">
              <table className="w-full text-left border-collapse min-w-[520px]">
                <thead>
                  <tr className="border-b border-[#E5E7EB] bg-[#F9FAFB] text-xs font-medium text-[#6B7280]">
                    <th className="py-3.5 px-5 w-[28%]">Workflow</th>
                    <th className="py-3.5 px-5 w-[34%]">Manual stack</th>
                    <th className="py-3.5 px-5 w-[38%] text-[#111318]">Meridian OS</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E7EB] text-xs">
                  {comparisonRows.map((row) => (
                    <tr key={row.capability}>
                      <td className="py-3.5 px-5 font-medium text-[#111318]">{row.capability}</td>
                      <td className="py-3.5 px-5 text-[#6B7280]">
                        <span className="inline-flex items-start gap-2">
                          <Minus className="w-3.5 h-3.5 text-[#6B7280] shrink-0 mt-0.5" />
                          <span>{row.manual}</span>
                        </span>
                      </td>
                      <td className="py-3.5 px-5 text-[#111318] font-medium">
                        <span className="inline-flex items-start gap-2">
                          <Check className="w-3.5 h-3.5 text-[#F26522] shrink-0 mt-0.5" />
                          <span>{row.meridian}</span>
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
