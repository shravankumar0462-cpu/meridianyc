import { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search,
  LayoutGrid,
  List,
  Network,
  ArrowUpRight,
  Loader2,
  X,
  Download,
  GitCompareArrows,
  RotateCcw,
  Check,
  Bookmark,
  Lock,
} from 'lucide-react';
import { ALL_VENTURES, DIVISIONS, type DivisionId, type VentureIdea } from '../data/ventures';
import type { StoredVentureState } from '../lib/firebase';
import { computeVentureModel } from '../utils/economics';
import { buildPortfolioCsv } from '../utils/saas';
import {
  canAccessFeature,
  isVentureUnlocked,
  type FeatureKey,
  type SubscriptionTier,
} from '../utils/entitlements';
import { SynergyGraph } from './SynergyGraph';
import { useCelebration } from './ParticleField';

interface Props {
  userStates: Record<number, StoredVentureState>;
  initialDivision?: DivisionId | 'all';
  watchlist?: number[];
  onToggleWatchlist?: (num: number) => void;
  onOpenVenture: (venture: VentureIdea) => void;
  onOpenCommandPalette?: () => void;
  onResetLocal?: () => void;
  isAuthenticated?: boolean;
  tier?: SubscriptionTier;
  bonusUnlocked?: readonly number[];
  onTriggerPaywall?: (feature: FeatureKey, ventureNumber?: number) => void;
}

export function VenturesMatrix({
  userStates,
  initialDivision = 'all',
  watchlist = [],
  onToggleWatchlist,
  onOpenVenture,
  onOpenCommandPalette,
  onResetLocal,
  isAuthenticated = false,
  tier = 'free',
  bonusUnlocked = [],
  onTriggerPaywall,
}: Props) {
  const { burst } = useCelebration();
  const canCompare = canAccessFeature(tier, 'compare');
  const canExport = canAccessFeature(tier, 'exports');
  const canSemantic = canAccessFeature(tier, 'semantic-search');
  const canSynergy = canAccessFeature(tier, 'synergy-network');
  const [divisionFilter, setDivisionFilter] = useState<DivisionId | 'all'>(initialDivision);
  const [stageFilter, setStageFilter] = useState<VentureIdea['status'] | 'all'>('all');
  const [shortlistedOnly, setShortlistedOnly] = useState(false);
  const [sortBy, setSortBy] = useState<'number' | 'tam' | 'allocated' | 'conviction'>('number');
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'grid' | 'table' | 'synergy'>('grid');
  const [semanticMatches, setSemanticMatches] = useState<Map<number, number> | null>(null);
  const [semanticLoading, setSemanticLoading] = useState(false);
  const [semanticError, setSemanticError] = useState<string | null>(null);
  const [compareIds, setCompareIds] = useState<number[]>([]);
  const [compareModalOpen, setCompareModalOpen] = useState(false);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  useEffect(() => {
    setDivisionFilter(initialDivision);
  }, [initialDivision]);

  const localEditCount = Object.keys(userStates).length;

  const toggleCompare = (num: number) => {
    if (!canCompare) {
      onTriggerPaywall?.('compare', num);
      return;
    }
    setCompareIds((prev) => {
      if (prev.includes(num)) return prev.filter((id) => id !== num);
      if (prev.length >= 2) return [prev[1], num];
      return [...prev, num];
    });
  };

  const runSemanticSearch = async () => {
    if (!canSemantic) {
      onTriggerPaywall?.('semantic-search');
      return;
    }
    const q = searchQuery.trim();
    if (!q) return;
    setSemanticLoading(true);
    setSemanticError(null);
    try {
      const res = await fetch('/api/search/semantic', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: q }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSemanticError(data.error || 'Semantic matching unavailable.');
        return;
      }
      const next = new Map<number, number>();
      for (const m of data.matches ?? []) {
        next.set(Number(m.number), Number(m.score));
      }
      setSemanticMatches(next);
      setDivisionFilter('all');
    } catch {
      setSemanticError('Could not connect to embedding search service.');
    } finally {
      setSemanticLoading(false);
    }
  };

  const clearSemantic = () => {
    setSemanticMatches(null);
    setSemanticError(null);
  };

  const enrichedVentures = useMemo(() => {
    return ALL_VENTURES.map((v) => {
      const override = userStates[v.number];
      return {
        ...v,
        status: override?.status ?? v.status,
        allocatedMillions: override?.allocatedMillions ?? v.allocatedMillions,
        convictionScore: override?.convictionScore ?? v.convictionScore,
      };
    });
  }, [userStates]);

  const comparedVentures = useMemo(() => {
    return compareIds
      .map((id) => enrichedVentures.find((v) => v.number === id))
      .filter((v): v is (typeof enrichedVentures)[number] => Boolean(v));
  }, [compareIds, enrichedVentures]);

  const sharedSynergies = useMemo(() => {
    if (comparedVentures.length < 2) return [];
    const [a, b] = comparedVentures;
    const setB = new Set(b.synergies);
    return a.synergies.filter((n) => setB.has(n));
  }, [comparedVentures]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    let list = enrichedVentures;

    if (divisionFilter !== 'all') {
      list = list.filter((v) => v.divisionId === divisionFilter);
    }

    if (stageFilter !== 'all') {
      list = list.filter((v) => v.status === stageFilter);
    }

    if (shortlistedOnly) {
      const watchSet = new Set(watchlist);
      list = list.filter((v) => watchSet.has(v.number));
    }

    if (semanticMatches && semanticMatches.size > 0) {
      list = list
        .filter((v) => semanticMatches.has(v.number))
        .sort((a, b) => (semanticMatches.get(b.number) ?? 0) - (semanticMatches.get(a.number) ?? 0));
    } else {
      if (q) {
        list = list.filter(
          (v) =>
            v.title.toLowerCase().includes(q) ||
            v.summary.toLowerCase().includes(q) ||
            v.division.toLowerCase().includes(q) ||
            String(v.number) === q
        );
      }
      list = [...list].sort((a, b) => {
        if (sortBy === 'tam') return b.tamBillions - a.tamBillions;
        if (sortBy === 'allocated') return b.allocatedMillions - a.allocatedMillions;
        if (sortBy === 'conviction') return b.convictionScore - a.convictionScore;
        return a.number - b.number;
      });
    }

    return list;
  }, [enrichedVentures, divisionFilter, stageFilter, shortlistedOnly, watchlist, sortBy, searchQuery, semanticMatches]);

  const handleExportCsv = () => {
    if (!canExport) {
      onTriggerPaywall?.('exports');
      return;
    }
    const csv = buildPortfolioCsv(filtered);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'meridian-ventures-export.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-[1360px] mx-auto px-6 py-10 space-y-7 pb-24">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div>
          <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-[#172321]">
            YC Startup Library
          </h1>
          <p className="text-sm text-[#43504C] mt-1.5 max-w-2xl leading-relaxed">
            {tier === 'free'
              ? 'Free Preview includes starter tracks #01–#06 unlocked. Upgrade to Starter ($39/mo) to open the full expanding library, unit economics, side-by-side compare, and the synergy map.'
              : 'Browse every Y Combinator Request-for-Startups track plus weekly additions, select any two to compare unit economics side by side, or open a track to edit allocations and draft memos.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {localEditCount > 0 && !isAuthenticated && onResetLocal && (
            confirmResetOpen ? (
              <div className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border border-red-200 bg-red-50 text-xs text-red-800">
                <span>Reset {localEditCount} edits?</span>
                <button
                  type="button"
                  onClick={() => {
                    onResetLocal();
                    setConfirmResetOpen(false);
                  }}
                  className="font-semibold underline hover:text-red-950"
                >
                  Confirm
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmResetOpen(false)}
                  className="text-[#43504C] hover:text-[#172321]"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmResetOpen(true)}
                className="h-9 px-3 rounded-lg border border-[#DCE2DC] bg-white hover:bg-[#F2F3ED] text-xs font-medium text-[#43504C] hover:text-[#172321] inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset edits
              </button>
            )
          )}
          {onOpenCommandPalette && (
            <button
              type="button"
              onClick={onOpenCommandPalette}
              aria-label="Open command palette"
              className="h-9 px-3 rounded-lg border border-[#DCE2DC] bg-white hover:bg-[#F2F3ED] text-xs text-[#43504C] hover:text-[#172321] inline-flex items-center gap-2 whitespace-nowrap transition-colors"
            >
              <span>Quick Jump</span>
              <span className="font-mono text-[11px] text-[#68736F]">⌘K</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleExportCsv}
            className="h-9 px-3 rounded-lg border border-[#DCE2DC] bg-white hover:bg-[#F2F3ED] text-xs font-medium text-[#172321] inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
          >
            {canExport ? <Download className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5 text-[#68736F]" />}
            CSV
          </button>
          <div className="flex items-center gap-1 p-1 rounded-lg bg-[#F2F3ED] border border-[#DCE2DC]">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              aria-label="Grid view"
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                viewMode === 'grid'
                  ? 'bg-white text-[#172321] shadow-xs'
                  : 'text-[#43504C] hover:text-[#172321]'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              Grid
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              aria-label="Table view"
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                viewMode === 'table'
                  ? 'bg-white text-[#172321] shadow-xs'
                  : 'text-[#43504C] hover:text-[#172321]'
              }`}
            >
              <List className="w-3.5 h-3.5" />
              Table
            </button>
            <button
              type="button"
              onClick={() => setViewMode('synergy')}
              aria-label="Synergy map view"
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                viewMode === 'synergy'
                  ? 'bg-white text-[#172321] shadow-xs'
                  : 'text-[#43504C] hover:text-[#172321]'
              }`}
            >
              <Network className="w-3.5 h-3.5" />
              Network
            </button>
          </div>
        </div>
      </div>

      {/* Search + Semantic Match Bar */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#68736F] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              if (semanticMatches) clearSemantic();
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && searchQuery.trim().split(' ').length >= 2) {
                void runSemanticSearch();
              }
            }}
            placeholder="Search by title, track number, or describe a problem…"
            aria-label="Search startup tracks"
            className="w-full h-11 pl-10 pr-4 rounded-lg border border-[#C6CFC7] bg-white text-sm text-[#172321] placeholder:text-[#68736F] focus:border-[#24786A] focus:outline-none"
          />
        </div>
        <button
          type="button"
          onClick={runSemanticSearch}
          disabled={semanticLoading || !searchQuery.trim()}
          className="h-11 px-5 rounded-lg bg-[#172321] hover:bg-[#172321] disabled:opacity-40 text-white text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0"
        >
          {semanticLoading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : canSemantic ? (
            <Search className="w-4 h-4" />
          ) : (
            <Lock className="w-3.5 h-3.5" />
          )}
          Semantic Match
        </button>
        {semanticMatches && (
          <button
            type="button"
            onClick={clearSemantic}
            className="h-11 px-4 rounded-lg border border-[#C6CFC7] bg-white hover:bg-[#F2F3ED] text-xs font-medium text-[#172321] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <X className="w-3.5 h-3.5" />
            Clear Match
          </button>
        )}
      </div>

      {semanticError && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-xs text-red-700">
          {semanticError}
        </div>
      )}

      {semanticMatches && (
        <div className="text-xs text-[#43504C]">
          Showing top {filtered.length} semantic matches ranked by embedding similarity.
        </div>
      )}

      {/* Division Filter Tabs + Stage & Sort Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 border-b border-[#DCE2DC]">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0">
          <button
            type="button"
            onClick={() => {
              setDivisionFilter('all');
              clearSemantic();
            }}
            className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              divisionFilter === 'all'
                ? 'bg-[#172321] text-white'
                : 'text-[#43504C] hover:text-[#172321] hover:bg-[#EAECE5]'
            }`}
          >
            All Tracks
          </button>
          {DIVISIONS.map((div) => (
            <button
              key={div.id}
              type="button"
              onClick={() => {
                setDivisionFilter(div.id);
                clearSemantic();
              }}
              className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                divisionFilter === div.id
                  ? 'bg-[#172321] text-white'
                  : 'text-[#43504C] hover:text-[#172321] hover:bg-[#EAECE5]'
              }`}
            >
              {div.shortName}
            </button>
          ))}
          {onToggleWatchlist && (
            <button
              type="button"
              onClick={() => setShortlistedOnly((prev) => !prev)}
              aria-pressed={shortlistedOnly}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                shortlistedOnly
                  ? 'bg-[#EAF3F0] text-[#C84A12] border border-[#24786A]'
                  : 'text-[#43504C] hover:text-[#172321] hover:bg-[#EAECE5]'
              }`}
            >
              <Bookmark className={`w-3.5 h-3.5 ${shortlistedOnly ? 'fill-[#24786A]' : ''}`} />
              Shortlist ({watchlist.length})
            </button>
          )}
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <label className="text-xs text-[#43504C] flex items-center gap-1.5 whitespace-nowrap">
            <span>Stage</span>
            <select
              value={stageFilter}
              onChange={(e) => setStageFilter(e.target.value as VentureIdea['status'] | 'all')}
              aria-label="Filter by stage"
              className="rounded-lg border border-[#C6CFC7] bg-white px-2.5 py-1.5 text-xs text-[#172321] focus:border-[#24786A] focus:outline-none"
            >
              <option value="all">All Stages</option>
              <option value="research">Research</option>
              <option value="building">Building</option>
              <option value="scaling">Scaling</option>
              <option value="active">Active</option>
            </select>
          </label>
          <label className="text-xs text-[#43504C] flex items-center gap-1.5 whitespace-nowrap">
            <span>Sort</span>
            <select
              value={sortBy}
              onChange={(e) =>
                setSortBy(e.target.value as 'number' | 'tam' | 'allocated' | 'conviction')
              }
              aria-label="Sort ventures"
              className="rounded-lg border border-[#C6CFC7] bg-white px-2.5 py-1.5 text-xs text-[#172321] focus:border-[#24786A] focus:outline-none"
            >
              <option value="number">Track Number</option>
              <option value="tam">Highest TAM</option>
              <option value="allocated">Capital Allocated</option>
              <option value="conviction">Conviction %</option>
            </select>
          </label>
        </div>
      </div>

      {/* Main Content */}
      {viewMode === 'synergy' ? (
        canSynergy ? (
          <SynergyGraph ventures={enrichedVentures} onOpenVenture={onOpenVenture} />
        ) : (
          <div className="relative rounded-2xl border border-[#DCE2DC] bg-white overflow-hidden">
            <div className="blur-[6px] opacity-60 pointer-events-none select-none">
              <SynergyGraph ventures={enrichedVentures} onOpenVenture={() => {}} />
            </div>
            <div className="absolute inset-0 flex items-center justify-center bg-white/45 p-6">
              <div className="max-w-md w-full rounded-2xl border border-[#DCE2DC] bg-white p-7 text-center shadow-xl space-y-4">
                <div className="inline-flex items-center gap-1.5 text-xs font-mono text-[#24786A]">
                  <Lock className="w-3.5 h-3.5" />
                  <span>Starter · $39/mo (annual)</span>
                </div>
                <h3 className="text-xl font-semibold text-[#172321]">
                  Unlock the Full Synergy Network
                </h3>
                <p className="text-xs text-[#43504C] leading-relaxed">
                  Explore how aerospace, robotics, semiconductors, AI agents, and fintech compound across the entire Request-for-Startups graph.
                </p>
                <button
                  type="button"
                  onClick={() => onTriggerPaywall?.('synergy-network')}
                  className="w-full h-10 rounded-lg bg-[#24786A] hover:bg-[#1C6055] text-white text-xs font-semibold transition-colors"
                >
                  Unlock Synergy Map
                </button>
              </div>
            </div>
          </div>
        )
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-[#DCE2DC] bg-[#F2F3ED] p-12 text-center">
          <h3 className="text-base font-semibold text-[#172321]">No tracks match your filter</h3>
          <p className="text-sm text-[#43504C] mt-1">
            Clear your search term or reset back to all tracks.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setDivisionFilter('all');
              setStageFilter('all');
              setShortlistedOnly(false);
              setSortBy('number');
              clearSemantic();
            }}
            className="mt-4 px-4 py-2 rounded-lg bg-[#24786A] hover:bg-[#1C6055] text-white text-xs font-semibold"
          >
            Reset Filters
          </button>
        </div>
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4" data-testid="ventures-grid">
          {filtered.map((venture, idx) => {
            const sim = semanticMatches?.get(venture.number);
            const selectedForCompare = compareIds.includes(venture.number);
            const unlocked = isVentureUnlocked(tier, venture.number, bonusUnlocked);
            const openOrPaywall = () => {
              if (unlocked) {
                onOpenVenture(venture);
              } else {
                onTriggerPaywall?.('all-ventures', venture.number);
              }
            };
            return (
              <motion.div
                key={venture.number}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2, delay: Math.min(idx * 0.01, 0.2) }}
                className={`group rounded-xl border p-5 transition-colors flex flex-col justify-between gap-4 h-full ${
                  selectedForCompare
                    ? 'border-[#24786A] ring-1 ring-[#24786A]/25 bg-white'
                    : unlocked
                    ? 'border-[#DCE2DC] bg-white hover:border-[#9CA3AF]'
                    : 'border-[#DCE2DC] bg-[#F2F3ED]/70 hover:border-[#24786A]/60'
                }`}
              >
                <button
                  type="button"
                  onClick={openOrPaywall}
                  className="text-left space-y-2.5 flex-1 flex flex-col"
                >
                  <div className="flex items-center justify-between gap-2 text-xs text-[#68736F] w-full">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-mono tabular-nums font-semibold text-[#24786A] shrink-0">
                        {String(venture.number).padStart(2, '0')}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="truncate">{venture.division}</span>
                    </div>
                    {unlocked ? (
                      <ArrowUpRight className="w-4 h-4 text-[#68736F] group-hover:text-[#172321] transition-colors shrink-0" />
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[11px] font-mono text-[#68736F] shrink-0">
                        <Lock className="w-3 h-3" />
                        Starter
                      </span>
                    )}
                  </div>
                  <h3 className="text-base font-semibold text-[#172321] leading-snug">
                    {venture.title}
                  </h3>
                  <p className={`text-xs text-[#43504C] leading-relaxed line-clamp-2 ${unlocked ? '' : 'blur-[3px] select-none'}`}>
                    {venture.summary}
                  </p>
                </button>

                <div className="flex items-center justify-between gap-2 text-xs pt-3 border-t border-[#EAECE5] text-[#43504C] tabular-nums">
                  <button
                    type="button"
                    onClick={openOrPaywall}
                    className="font-mono hover:text-[#172321] transition-colors text-left"
                  >
                    {unlocked ? (
                      <>
                        TAM ${venture.tamBillions.toLocaleString('en-US')}B ·{' '}
                        {sim !== undefined
                          ? `${Math.round(sim * 100)}% match`
                          : `$${venture.allocatedMillions.toLocaleString('en-US')}M`}
                      </>
                    ) : (
                      <span className="text-[#68736F]">TAM — · Capital —</span>
                    )}
                  </button>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {unlocked ? (
                      <>
                        {onToggleWatchlist && (
                          <button
                            type="button"
                            onClick={(e) => {
                              const wasSaved = watchlist.includes(venture.number);
                              onToggleWatchlist(venture.number);
                              if (!wasSaved) {
                                const rect = e.currentTarget.getBoundingClientRect();
                                burst({
                                  x: rect.left + rect.width / 2,
                                  y: rect.top + rect.height / 2,
                                  count: 16,
                                  palette: ['#24786A', '#BBD7D0', '#F59E0B', '#FFFFFF'],
                                });
                              }
                            }}
                            aria-pressed={watchlist.includes(venture.number)}
                            aria-label={`${watchlist.includes(venture.number) ? 'Remove' : 'Save'} ${venture.title} ${watchlist.includes(venture.number) ? 'from' : 'to'} shortlist`}
                            className={`p-1.5 rounded-md border transition-colors ${
                              watchlist.includes(venture.number)
                                ? 'border-[#24786A] bg-[#EAF3F0] text-[#24786A]'
                                : 'border-[#DCE2DC] bg-[#F2F3ED] text-[#68736F] hover:text-[#172321] hover:border-[#C6CFC7]'
                            }`}
                          >
                            <Bookmark
                              className={`w-3 h-3 ${watchlist.includes(venture.number) ? 'fill-[#24786A]' : ''}`}
                            />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => toggleCompare(venture.number)}
                          aria-pressed={selectedForCompare}
                          aria-label={`${selectedForCompare ? 'Remove' : 'Add'} ${venture.title} ${selectedForCompare ? 'from' : 'to'} comparison`}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium border transition-colors whitespace-nowrap ${
                            selectedForCompare
                              ? 'border-[#24786A] bg-[#EAF3F0] text-[#C84A12]'
                              : 'border-[#DCE2DC] bg-[#F2F3ED] text-[#43504C] hover:text-[#172321] hover:border-[#C6CFC7]'
                          }`}
                        >
                          {selectedForCompare ? (
                            <Check className="w-3 h-3" />
                          ) : (
                            <GitCompareArrows className="w-3 h-3" />
                          )}
                          {selectedForCompare ? 'Selected' : 'Compare'}
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={openOrPaywall}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold text-[#24786A] hover:bg-[#EAF3F0] transition-colors whitespace-nowrap"
                      >
                        Unlock
                      </button>
                    )}
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      ) : (
        <div className="rounded-xl border border-[#DCE2DC] bg-white overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[740px]">
            <thead>
              <tr className="border-b border-[#DCE2DC] text-xs text-[#68736F] bg-[#F2F3ED]">
                <th className="py-3 px-4 font-medium w-14">#</th>
                <th className="py-3 px-4 font-medium">Startup Track</th>
                <th className="py-3 px-4 font-medium">Operating Group</th>
                <th className="py-3 px-4 font-medium text-right">TAM</th>
                <th className="py-3 px-4 font-medium text-right">Capital</th>
                <th className="py-3 px-4 font-medium text-right">Conviction</th>
                <th className="py-3 px-4 font-medium">Stage</th>
                <th className="py-3 px-4 font-medium text-right w-28">Compare</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EAECE5] text-xs">
              {filtered.map((v) => {
                const selectedForCompare = compareIds.includes(v.number);
                const unlocked = isVentureUnlocked(tier, v.number, bonusUnlocked);
                const openOrPaywall = () => {
                  if (unlocked) onOpenVenture(v);
                  else onTriggerPaywall?.('all-ventures', v.number);
                };
                return (
                  <tr
                    key={v.number}
                    className={`transition-colors ${
                      selectedForCompare ? 'bg-[#EAF3F0]' : 'hover:bg-[#F2F3ED]'
                    }`}
                  >
                    <td
                      onClick={openOrPaywall}
                      className="py-3 px-4 font-mono tabular-nums font-semibold text-[#24786A] cursor-pointer"
                    >
                      {String(v.number).padStart(2, '0')}
                    </td>
                    <td
                      onClick={openOrPaywall}
                      className="py-3 px-4 font-medium text-[#172321] cursor-pointer hover:text-[#24786A]"
                    >
                      <span className="inline-flex items-center gap-2">
                        <span>{v.title}</span>
                        {!unlocked && <Lock className="w-3 h-3 text-[#68736F]" />}
                      </span>
                    </td>
                    <td
                      onClick={openOrPaywall}
                      className="py-3 px-4 text-[#43504C] whitespace-nowrap cursor-pointer"
                    >
                      {v.division}
                    </td>
                    <td
                      onClick={openOrPaywall}
                      className="py-3 px-4 text-right font-mono tabular-nums text-[#172321] cursor-pointer"
                    >
                      {unlocked ? `$${v.tamBillions.toLocaleString('en-US')}B` : '—'}
                    </td>
                    <td
                      onClick={openOrPaywall}
                      className="py-3 px-4 text-right font-mono tabular-nums text-[#364440] cursor-pointer"
                    >
                      {unlocked ? `$${v.allocatedMillions.toLocaleString('en-US')}M` : '—'}
                    </td>
                    <td
                      onClick={openOrPaywall}
                      className="py-3 px-4 text-right font-mono tabular-nums text-[#364440] cursor-pointer"
                    >
                      {unlocked ? `${v.convictionScore}%` : '—'}
                    </td>
                    <td
                      onClick={openOrPaywall}
                      className="py-3 px-4 text-[#43504C] capitalize whitespace-nowrap cursor-pointer"
                    >
                      {unlocked ? v.status : 'Starter'}
                    </td>
                    <td className="py-3 px-4 text-right">
                      {unlocked ? (
                        <button
                          type="button"
                          onClick={() => toggleCompare(v.number)}
                          aria-pressed={selectedForCompare}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium border transition-colors ${
                            selectedForCompare
                              ? 'border-[#24786A] bg-[#EAF3F0] text-[#C84A12]'
                              : 'border-[#DCE2DC] bg-white text-[#43504C] hover:text-[#172321]'
                          }`}
                        >
                          {selectedForCompare ? 'Selected' : 'Select'}
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={openOrPaywall}
                          className="text-[11px] font-semibold text-[#24786A] hover:underline"
                        >
                          Unlock
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Sticky Compare Bar when 1–2 tracks selected (hidden in Network view to avoid covering nodes) */}
      <AnimatePresence>
        {compareIds.length > 0 && !compareModalOpen && viewMode !== 'synergy' && (
          <motion.div
            initial={{ y: 24, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 24, opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed bottom-5 left-1/2 -translate-x-1/2 z-30 w-[min(680px,92vw)] rounded-xl border border-[#C6CFC7] bg-white shadow-[0_8px_24px_rgba(17,19,24,0.12)] px-4 py-3 flex flex-wrap items-center justify-between gap-3"
          >
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#172321]">
              <GitCompareArrows className="w-4 h-4 text-[#24786A] shrink-0" />
              <span className="font-medium">
                {comparedVentures.map((v) => `#${String(v.number).padStart(2, '0')} ${v.title}`).join(' vs ')}
              </span>
              {comparedVentures.length === 1 && (
                <span className="text-[#68736F]">· Pick 1 more track</span>
              )}
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setCompareIds([])}
                className="px-3 py-1.5 rounded-lg border border-[#DCE2DC] text-xs font-medium text-[#43504C] hover:text-[#172321]"
              >
                Clear
              </button>
              <button
                type="button"
                disabled={comparedVentures.length < 2}
                onClick={() => setCompareModalOpen(true)}
                className="px-3.5 py-1.5 rounded-lg bg-[#24786A] hover:bg-[#1C6055] disabled:opacity-40 text-xs font-semibold text-white whitespace-nowrap"
              >
                Compare Side by Side
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Side-by-Side Comparison Modal */}
      <AnimatePresence>
        {compareModalOpen && comparedVentures.length === 2 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setCompareModalOpen(false)}
            className="fixed inset-0 z-50 bg-[#172321]/45 flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-label="Compare two startup tracks"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.98, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.98, y: 8 }}
              transition={{ duration: 0.16 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-3xl max-h-[88vh] overflow-y-auto rounded-xl border border-[#DCE2DC] bg-white shadow-xl"
            >
              <div className="flex items-center justify-between gap-4 border-b border-[#DCE2DC] px-6 py-4">
                <div>
                  <h2 className="text-lg font-semibold text-[#172321]">Side-by-Side Comparison</h2>
                  <p className="text-xs text-[#68736F] mt-0.5">
                    Baseline unit economics, capital allocation, and thesis overlap.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setCompareModalOpen(false)}
                  aria-label="Close comparison modal"
                  className="p-2 rounded-lg text-[#68736F] hover:text-[#172321] hover:bg-[#EAECE5]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full table-fixed text-left border-collapse min-w-[540px]">
                  <thead>
                    <tr className="border-b border-[#DCE2DC] bg-[#F2F3ED]">
                      <th className="py-3.5 px-6 text-xs font-medium text-[#68736F] w-[24%]">Metric</th>
                      {comparedVentures.map((v) => (
                        <th key={v.number} className="py-3.5 px-6 w-[38%] align-top">
                          <div className="font-mono text-xs text-[#24786A] font-semibold truncate">
                            #{String(v.number).padStart(2, '0')} · {v.division}
                          </div>
                          <div className="text-sm font-semibold text-[#172321] mt-0.5">{v.title}</div>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EAECE5] text-xs">
                    {[
                      {
                        label: 'Stage',
                        render: (v: (typeof comparedVentures)[number]) => (
                          <span className="capitalize font-medium text-[#172321]">{v.status}</span>
                        ),
                      },
                      {
                        label: 'Estimated TAM',
                        render: (v: (typeof comparedVentures)[number]) => (
                          <span className="font-mono tabular-nums font-semibold text-[#172321]">
                            ${v.tamBillions.toLocaleString('en-US')}B
                          </span>
                        ),
                      },
                      {
                        label: 'Capital Modelled',
                        render: (v: (typeof comparedVentures)[number]) => (
                          <span className="font-mono tabular-nums text-[#172321]">
                            ${v.allocatedMillions.toLocaleString('en-US')}M
                          </span>
                        ),
                      },
                      {
                        label: 'Conviction Score',
                        render: (v: (typeof comparedVentures)[number]) => (
                          <span className="font-mono tabular-nums text-[#24786A] font-semibold">
                            {v.convictionScore}%
                          </span>
                        ),
                      },
                      {
                        label: 'Unit Margin / Impact',
                        render: (v: (typeof comparedVentures)[number]) => {
                          const m = computeVentureModel(v.number, v.primaryDefault, v.secondaryDefault);
                          return (
                            <span className="font-mono tabular-nums text-[#172321]">
                              {m.marginPct}% margin · ${m.annualSavingsM.toLocaleString('en-US')}M/yr
                            </span>
                          );
                        },
                      },
                      {
                        label: 'Key Metric',
                        render: (v: (typeof comparedVentures)[number]) => {
                          const m = computeVentureModel(v.number, v.primaryDefault, v.secondaryDefault);
                          return (
                            <span className="text-[#364440]">
                              {m.metricLabel}: <span className="font-mono font-medium">{m.metricValue}</span>
                            </span>
                          );
                        },
                      },
                      {
                        label: 'Connected Tracks',
                        render: (v: (typeof comparedVentures)[number]) => (
                          <span className="font-mono text-[#43504C]">
                            {v.synergies.map((n) => `#${String(n).padStart(2, '0')}`).join(', ')}
                          </span>
                        ),
                      },
                      {
                        label: 'Core Thesis',
                        render: (v: (typeof comparedVentures)[number]) => (
                          <p className="text-[#43504C] leading-relaxed">{v.thesis}</p>
                        ),
                      },
                    ].map((row) => (
                      <tr key={row.label}>
                        <td className="py-3 px-6 font-medium text-[#68736F] align-top">{row.label}</td>
                        {comparedVentures.map((v) => (
                          <td key={v.number} className="py-3 px-6 align-top">
                            {row.render(v)}
                          </td>
                        ))}
                      </tr>
                    ))}
                    <tr className="bg-[#F2F3ED]">
                      <td className="py-3.5 px-6 text-[#68736F]">Shared links</td>
                      <td colSpan={2} className="py-3.5 px-6 text-[#172321]">
                        {sharedSynergies.length > 0
                          ? `Both connect to ${sharedSynergies.map((n) => `#${String(n).padStart(2, '0')}`).join(', ')}`
                          : 'No direct shared link — complementary operating tracks.'}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div className="border-t border-[#DCE2DC] px-6 py-4 flex flex-wrap items-center justify-between gap-3 bg-[#F2F3ED]">
                <button
                  type="button"
                  onClick={() => {
                    setCompareIds([]);
                    setCompareModalOpen(false);
                  }}
                  className="text-xs font-medium text-[#43504C] hover:text-[#172321]"
                >
                  Clear selection
                </button>
                <div className="flex flex-wrap items-center gap-2">
                  {comparedVentures.map((v) => (
                    <button
                      key={v.number}
                      type="button"
                      onClick={() => {
                        setCompareModalOpen(false);
                        onOpenVenture(v);
                      }}
                      className="h-9 px-3.5 rounded-lg border border-[#C6CFC7] bg-white hover:bg-[#EAECE5] text-xs font-semibold text-[#172321]"
                    >
                      Edit #{String(v.number).padStart(2, '0')}
                    </button>
                  ))}
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
