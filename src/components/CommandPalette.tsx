import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Search, ArrowRight, Download, Box, Layers, Briefcase, LayoutGrid, Compass, Gavel, Clapperboard } from 'lucide-react';
import { ALL_VENTURES, type VentureIdea } from '../data/ventures';

export type AppViewId = 'overview' | 'arena' | 'pulse' | 'ventures' | 'orbital' | 'ai' | 'workspace';

interface CommandItem {
  id: string;
  label: string;
  subtitle: string;
  group: 'Pages' | 'Actions' | 'Ideas';
  icon: 'nav' | 'action' | 'venture';
  onSelect: () => void;
}

interface Props {
  open: boolean;
  onClose: () => void;
  onNavigate: (view: AppViewId) => void;
  onOpenVenture: (venture: VentureIdea) => void;
  onExportCsv: () => void;
  onExportHtml: () => void;
}

export function CommandPalette({
  open,
  onClose,
  onNavigate,
  onOpenVenture,
  onExportCsv,
  onExportHtml,
}: Props) {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIndex(0);
      window.setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  const items = useMemo<CommandItem[]>(() => {
    const base: CommandItem[] = [
      {
        id: 'nav-overview',
        label: 'Overview',
        subtitle: 'KPIs, focus categories, capital breakdown, and plans',
        group: 'Pages',
        icon: 'nav',
        onSelect: () => onNavigate('overview'),
      },
      {
        id: 'nav-arena',
        label: 'Arena (Bids, Steals & Weekly Drops)',
        subtitle: 'Kip mascot, live auctions, steals, weekly drops, roadmap, and leaderboard',
        group: 'Pages',
        icon: 'nav',
        onSelect: () => onNavigate('arena'),
      },
      {
        id: 'nav-pulse',
        label: 'Pulse (Founder Reels Feed)',
        subtitle: 'Vertical scroll feed for startups, case studies, live YC news & community talk',
        group: 'Pages',
        icon: 'nav',
        onSelect: () => onNavigate('pulse'),
      },
      {
        id: 'nav-ventures',
        label: 'Startup Library',
        subtitle: 'Filter, sort, compare side by side, or inspect the network map',
        group: 'Pages',
        icon: 'nav',
        onSelect: () => onNavigate('ventures'),
      },
      {
        id: 'nav-orbital',
        label: '3D Model',
        subtitle: 'Interactive orbital, launch vehicle, and offshore compute view',
        group: 'Pages',
        icon: 'nav',
        onSelect: () => onNavigate('orbital'),
      },
      {
        id: 'nav-ai',
        label: 'Advisor',
        subtitle: 'Fast chat, deep reasoning, live web citations, and blueprints',
        group: 'Pages',
        icon: 'nav',
        onSelect: () => onNavigate('ai'),
      },
      {
        id: 'nav-workspace',
        label: 'Workspace',
        subtitle: 'Google Forms, CRM pipeline, decisions, rules, audit log, and settings',
        group: 'Pages',
        icon: 'nav',
        onSelect: () => onNavigate('workspace'),
      },
      {
        id: 'act-csv',
        label: 'Export Portfolio CSV',
        subtitle: 'Download all active YC tracks and allocations as a spreadsheet',
        group: 'Actions',
        icon: 'action',
        onSelect: onExportCsv,
      },
      {
        id: 'act-html',
        label: 'Export HTML Preview',
        subtitle: 'Download a standalone offline summary page',
        group: 'Actions',
        icon: 'action',
        onSelect: onExportHtml,
      },
    ];

    const ventureItems: CommandItem[] = ALL_VENTURES.map((v) => ({
      id: `v-${v.number}`,
      label: `${String(v.number).padStart(2, '0')} · ${v.title}`,
      subtitle: `${v.division} · TAM $${v.tamBillions.toLocaleString('en-US')}B`,
      group: 'Ideas',
      icon: 'venture',
      onSelect: () => {
        onNavigate('ventures');
        onOpenVenture(v);
      },
    }));

    const q = query.trim().toLowerCase();
    if (!q) {
      return [...base, ...ventureItems.slice(0, 8)];
    }

    const matched = [...base, ...ventureItems].filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.subtitle.toLowerCase().includes(q)
    );
    return matched.slice(0, 14);
  }, [query, onNavigate, onOpenVenture, onExportCsv, onExportHtml]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((i) => Math.min(Math.max(0, items.length - 1), i + 1));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((i) => Math.max(0, i - 1));
      } else if (e.key === 'Enter' && items[activeIndex]) {
        e.preventDefault();
        items[activeIndex].onSelect();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, items, activeIndex, onClose]);

  const renderIcon = (item: CommandItem) => {
    if (item.id === 'nav-arena') return <Gavel className="w-4 h-4 text-[#F26522]" />;
    if (item.id === 'nav-pulse') return <Clapperboard className="w-4 h-4 text-[#F26522]" />;
    if (item.id === 'nav-orbital') return <Box className="w-4 h-4 text-[#F26522]" />;
    if (item.id === 'nav-ai') return <Layers className="w-4 h-4 text-[#F26522]" />;
    if (item.id === 'nav-workspace') return <Briefcase className="w-4 h-4 text-[#F26522]" />;
    if (item.id === 'nav-ventures') return <LayoutGrid className="w-4 h-4 text-[#F26522]" />;
    if (item.icon === 'action') return <Download className="w-4 h-4 text-[#6B7280]" />;
    return <Compass className="w-4 h-4 text-[#6B7280]" />;
  };

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            key="cmd-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.14 }}
            onClick={onClose}
            className="fixed inset-0 z-50 bg-[#0F1115]/45 backdrop-blur-[2px]"
          />
          <motion.div
            key="cmd-dialog"
            initial={{ opacity: 0, y: -10, scale: 0.99 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.99 }}
            transition={{ duration: 0.15, ease: [0.16, 1, 0.3, 1] }}
            role="dialog"
            aria-modal="true"
            aria-label="Quick command palette"
            className="fixed top-[12vh] left-1/2 -translate-x-1/2 z-50 w-[min(620px,92vw)] rounded-xl border border-[#E5E7EB] bg-white shadow-2xl overflow-hidden"
          >
            <div className="flex items-center gap-3 px-4 py-3.5 border-b border-[#E5E7EB]">
              <Search className="w-4 h-4 text-[#6B7280] shrink-0" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Jump to any startup track, news feed, playbook, or export..."
                aria-label="Command palette search"
                className="flex-1 bg-transparent text-sm text-[#111318] placeholder:text-[#6B7280] focus:outline-none"
              />
              <button
                type="button"
                onClick={onClose}
                className="px-2 py-0.5 rounded border border-[#E5E7EB] text-[11px] font-mono text-[#6B7280] hover:text-[#111318]"
              >
                Esc
              </button>
            </div>

            <div className="max-h-[380px] overflow-y-auto p-2 space-y-0.5">
              {items.length === 0 ? (
                <div className="py-10 text-center text-sm text-[#6B7280]">
                  No matches for "{query}".
                </div>
              ) : (
                items.map((item, idx) => (
                  <button
                    key={item.id}
                    type="button"
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={() => {
                      item.onSelect();
                      onClose();
                    }}
                    className={`w-full text-left px-3 py-2.5 rounded-lg flex items-center justify-between gap-3 transition-colors ${
                      idx === activeIndex ? 'bg-[#F3F4F6] text-[#111318]' : 'text-[#374151] hover:bg-[#F9FAFB]'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="shrink-0">{renderIcon(item)}</span>
                      <div className="min-w-0">
                        <div className="text-sm font-medium truncate">{item.label}</div>
                        <div className="text-xs text-[#6B7280] truncate">{item.subtitle}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0 text-[11px] text-[#6B7280]">
                      <span className="hidden sm:inline">{item.group}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </div>
                  </button>
                ))
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
