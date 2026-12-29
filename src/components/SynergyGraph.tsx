import { useMemo, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { DIVISIONS, type VentureIdea } from '../data/ventures';
import { computeSynergyGraphLayout } from '../utils/saas';

const DIVISION_COLORS: Record<string, string> = {
  'space-hardware': '#24786A',
  'defense-civic': '#2563EB',
  'ai-infra': '#B97945',
  'finance-saas': '#059669',
  'science-bio': '#7C3AED',
  'consumer-edu': '#DB2777',
};

interface Props {
  ventures: VentureIdea[];
  onOpenVenture: (venture: VentureIdea) => void;
}

export function SynergyGraph({ ventures, onOpenVenture }: Props) {
  const [selectedNum, setSelectedNum] = useState<number>(1);
  const [hoveredNum, setHoveredNum] = useState<number | null>(null);

  const width = 960;
  const height = 560;
  const divisionOrder = useMemo(() => DIVISIONS.map((d) => d.id), []);

  const layoutMap = useMemo(() => {
    const positions = computeSynergyGraphLayout(ventures, divisionOrder, width, height);
    const map = new Map<number, { x: number; y: number; divisionIndex: number }>();
    for (const p of positions) {
      map.set(p.number, { x: p.x, y: p.y, divisionIndex: p.divisionIndex });
    }
    return map;
  }, [ventures, divisionOrder]);

  const ventureMap = useMemo(() => {
    const m = new Map<number, VentureIdea>();
    for (const v of ventures) m.set(v.number, v);
    return m;
  }, [ventures]);

  const focusNum = hoveredNum ?? selectedNum;
  const focusVenture = ventureMap.get(focusNum) ?? ventures[0];

  const edges = useMemo(() => {
    const seen = new Set<string>();
    const list: Array<{ from: number; to: number }> = [];
    for (const v of ventures) {
      for (const target of v.synergies) {
        if (!ventureMap.has(target)) continue;
        const a = Math.min(v.number, target);
        const b = Math.max(v.number, target);
        const key = `${a}-${b}`;
        if (!seen.has(key)) {
          seen.add(key);
          list.push({ from: v.number, to: target });
        }
      }
    }
    return list;
  }, [ventures, ventureMap]);

  const connectedSet = useMemo(() => {
    const s = new Set<number>([focusNum]);
    for (const e of edges) {
      if (e.from === focusNum) s.add(e.to);
      if (e.to === focusNum) s.add(e.from);
    }
    return s;
  }, [edges, focusNum]);

  const clusterLabels = useMemo(() => {
    return DIVISIONS.map((div, idx) => {
      const angle = (idx / DIVISIONS.length) * Math.PI * 2 - Math.PI / 2;
      const lx = width / 2 + Math.cos(angle) * (width * 0.435);
      const ly = height / 2 + Math.sin(angle) * (height * 0.445);
      return { div, x: lx, y: ly, color: DIVISION_COLORS[div.id] ?? '#43504C' };
    });
  }, []);

  return (
    <div className="rounded-xl border border-[#DCE2DC] bg-white overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-b border-[#DCE2DC] bg-[#F2F3ED]">
        <div>
          <h2 className="text-sm font-semibold text-[#172321]">Cross-idea dependency map</h2>
          <p className="text-xs text-[#68736F] mt-0.5">
            Select any node to trace direct connections across our expanding library.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-[#43504C]">
          {DIVISIONS.map((d) => (
            <span key={d.id} className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <span
                className="inline-block w-2 h-2 rounded-full"
                style={{ backgroundColor: DIVISION_COLORS[d.id] }}
              />
              {d.shortName}
            </span>
          ))}
        </div>
      </div>

      <div className="w-full overflow-x-auto bg-[#FAFBFC]">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto min-w-[680px] max-h-[430px] block"
          role="img"
          aria-label="Interactive dependency graph linking startup ideas across 6 groups"
        >
          <circle cx={width / 2} cy={height / 2} r={174} fill="none" stroke="rgba(17,19,24,0.06)" />
          <circle cx={width / 2} cy={height / 2} r={96} fill="none" stroke="rgba(17,19,24,0.05)" />

          {edges.map((edge) => {
            const p1 = layoutMap.get(edge.from);
            const p2 = layoutMap.get(edge.to);
            if (!p1 || !p2) return null;
            const isHighlighted = edge.from === focusNum || edge.to === focusNum;
            return (
              <line
                key={`${edge.from}-${edge.to}`}
                x1={p1.x}
                y1={p1.y}
                x2={p2.x}
                y2={p2.y}
                stroke={isHighlighted ? '#24786A' : 'rgba(17,19,24,0.08)'}
                strokeWidth={isHighlighted ? 2 : 0.75}
                opacity={isHighlighted ? 0.95 : 0.7}
              />
            );
          })}

          {clusterLabels.map(({ div, x, y, color }) => (
            <text
              key={div.id}
              x={x}
              y={y}
              textAnchor="middle"
              fill={color}
              fontSize="11.5"
              fontWeight="600"
            >
              {div.shortName}
            </text>
          ))}

          {ventures.map((v) => {
            const pos = layoutMap.get(v.number);
            if (!pos) return null;
            const color = DIVISION_COLORS[v.divisionId] ?? '#68736F';
            const isFocus = v.number === focusNum;
            const isNeighbor = connectedSet.has(v.number);
            const r = isFocus ? 12 : isNeighbor ? 8.5 : 5.5 + Math.min(3.5, v.allocatedMillions / 55);

            return (
              <g
                key={v.number}
                transform={`translate(${pos.x}, ${pos.y})`}
                onMouseEnter={() => setHoveredNum(v.number)}
                onMouseLeave={() => setHoveredNum(null)}
                onClick={() => setSelectedNum(v.number)}
                className="cursor-pointer"
                role="button"
                tabIndex={0}
                aria-label={`Idea ${v.number}: ${v.title}`}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSelectedNum(v.number);
                  }
                }}
              >
                {isFocus && (
                  <circle r={r + 5} fill="none" stroke={color} strokeWidth="1.5" opacity="0.45" />
                )}
                <circle
                  r={r}
                  fill={color}
                  opacity={isFocus ? 1 : isNeighbor ? 0.92 : 0.35}
                  stroke="#FFFFFF"
                  strokeWidth="1.5"
                />
                {(isFocus || isNeighbor) && (
                  <text
                    y={isFocus ? 3.5 : -r - 5}
                    textAnchor="middle"
                    fill={isFocus ? '#FFFFFF' : '#172321'}
                    fontSize={isFocus ? '9.5' : '10'}
                    fontWeight="700"
                    stroke={isFocus ? 'none' : '#FAFBFC'}
                    strokeWidth={isFocus ? '0' : '3'}
                    style={{ paintOrder: 'stroke' }}
                    className="pointer-events-none select-none font-mono"
                  >
                    {isFocus ? String(v.number).padStart(2, '0') : `#${v.number}`}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>

      {focusVenture && (
        <div className="px-5 py-4 border-t border-[#DCE2DC] bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1 min-w-0">
            <div className="text-xs text-[#68736F] tabular-nums">
              <span className="font-mono font-semibold text-[#24786A]">
                {String(focusVenture.number).padStart(2, '0')}
              </span>{' '}
              · {focusVenture.division} · TAM ${focusVenture.tamBillions.toLocaleString('en-US')}B · $
              {focusVenture.allocatedMillions.toLocaleString('en-US')}M allocated
            </div>
            <div className="text-sm font-semibold text-[#172321]">{focusVenture.title}</div>
            <p className="text-xs text-[#43504C] line-clamp-1">{focusVenture.summary}</p>
          </div>
          <button
            type="button"
            onClick={() => onOpenVenture(focusVenture)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#24786A] hover:bg-[#1C6055] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            Open details
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
