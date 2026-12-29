import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Search, ArrowRight, Download, Box, Layers, Briefcase, LayoutGrid, Compass, Gavel, Clapperboard } from 'lucide-react';
import { ALL_VENTURES, type VentureIdea } from '../data/ventures';

import type { AnyRouteId } from '../utils/navigation';

export type AppViewId = AnyRouteId;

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
        subtitle: 'Home, workflow, decision walkthrough, evidence standard, pricing & FAQ',
        group: 'Pages',
        icon: 'nav',
        onSelect: () => onNavigate('overview'),
      },
      {
        id: 'nav-discover',
        label: 'Discover opportunities',
        subtitle: 'Startup library, Founder Pulse feed, Arena, spatial map & advisor',
        group: 'Pages',
        icon: 'nav',
        onSelect: () => onNavigate('discover'),
      },
      {
        id: 'nav-founder-fit',
        label: 'Founder fit',
        subtitle: 'Formula-documented Fit Engine and tailored 30-day validation plan',
        group: 'Pages',
        icon: 'nav',
        onSelect: () => onNavigate('founder-fit'),
      },
      {
        id: 'nav-validate',
        label: 'Validate an idea',
        subtitle: 'Google Forms intake and CRM customer discovery pipeline',
        group: 'Pages',
        icon: 'nav',
        onSelect: () => onNavigate('validate'),
      },
      {
        id: 'nav-experiments',
        label: 'Experiments',
        subtitle: '18 validation milestones and repeatable workflow rules',
        group: 'Pages',
        icon: 'nav',
        onSelect: () => onNavigate('experiments'),
      },
      {
        id: 'nav-decisions',
        label: 'Decision journal',
        subtitle: 'Dated Go, Narrow, and Pause records with activity history',
        group: 'Pages',
        icon: 'nav',
        onSelect: () => onNavigate('decisions'),
      },
      {
        id: 'nav-reports',
        label: 'Reports',
        subtitle: 'Founder progress HTML report, sample brief, and CSV exports',
        group: 'Pages',
        icon: 'nav',
        onSelect: () => onNavigate('reports'),
      },
      {
        id: 'nav-settings',
        label: 'Settings and billing',
        subtitle: 'Organization settings, account privacy, and non-billing plan quotes',
        group: 'Pages',
        icon: 'nav',
        onSelect: () => onNavigate('settings'),
      },
      {
        id: 'nav-pulse',
        label: 'Founder Pulse',
        subtitle: 'Discover → Vertical scroll feed for theses, stories & live HN news',
        group: 'Pages',
        icon: 'nav',
        onSelect: () => onNavigate('pulse'),
      },
      {
        id: 'nav-arena',
        label: 'Arena',
        subtitle: 'Discover → Claims, steals, weekly drops, and leaderboard',
        group: 'Pages',
        icon: 'nav',
        onSelect: () => onNavigate('arena'),
      },
      {
        id: 'nav-orbital',
        label: 'Spatial map (3D)',
        subtitle: 'Discover → Interactive orbital and launch vehicle model',
        group: 'Pages',
        icon: 'nav',
        onSelect: () => onNavigate('orbital'),
      },
      {
        id: 'nav-ai',
        label: 'Strategy Advisor',
        subtitle: 'Discover → Structured memo drafts and strategy prompts',
        group: 'Pages',
        icon: 'nav',
        onSelect: () => onNavigate('ai'),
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
    if (item.id === 'nav-arena') return <Gavel className="w-4 h-4 text-[#24786A]" />;
    if (item.id === 'nav-pulse') return <Clapperboard className="w-4 h-4 text-[#24786A]" />;
    if (item.id === 'nav-orbital') return <Box className="w-4 h-4 text-[#24786A]" />;
    if (item.id === 'nav-ai') return <Layers className="w-4 h-4 text-[#24786A]" />;
    if (item.id === 'nav-validate' || item.id === 'nav-settings') return <Briefcase className="w-4 h-4 text-[#24786A]" />;
    if (item.id === 'nav-discover') return <LayoutGrid className="w-4 h-4 text-[#24786A]" />;
    if (item.icon === 'action') return <Download className="w-4 h-4 text-[#68736F]" />;
    return <Compass className="w-4 h-4 text-[#68736F]" />;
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
            className="fixed inset-0 z-50 bg-[#0E1513]/50"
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
            className="fixed top-[12vh] left-1/2 -translate-x-1/2 z-50 w-[min(620px,92vw)] rounded-xl border border-[#DCE2DC] bg-white shadow-2xl overflow-hidden"
          >
            <div className="flex items-center gap-3 px-4 py-3.5 border-b border-[#DCE2DC]">
              <Search className="w-4 h-4 text-[#68736F] shrink-0" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Jump to any startup track, news feed, playbook, or export..."
                aria-label="Command palette search"
                className="flex-1 bg-transparent text-sm text-[#172321] placeholder:text-[#68736F] focus:outline-none"
              />
              <button
                type="button"
                onClick={onClose}
                className="px-2 py-0.5 rounded border border-[#DCE2DC] text-[11px] font-mono text-[#68736F] hover:text-[#172321]"
              >
                Esc
              </button>
            </div>

            <div className="max-h-[380px] overflow-y-auto p-2 space-y-0.5">
              {items.length === 0 ? (
                <div className="py-10 text-center text-sm text-[#68736F]">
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
                      idx === activeIndex ? 'bg-[#EAECE5] text-[#172321]' : 'text-[#364440] hover:bg-[#F2F3ED]'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="shrink-0">{renderIcon(item)}</span>
                      <div className="min-w-0">
                        <div className="text-sm font-medium truncate">{item.label}</div>
                        <div className="text-xs text-[#68736F] truncate">{item.subtitle}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0 text-[11px] text-[#68736F]">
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
