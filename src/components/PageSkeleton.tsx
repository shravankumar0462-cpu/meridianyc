export type SkeletonViewId =
  | 'overview'
  | 'arena'
  | 'pulse'
  | 'ventures'
  | 'orbital'
  | 'ai'
  | 'workspace';

export function PageSkeleton({ view }: { view: SkeletonViewId }) {
  if (view === 'pulse') {
    return (
      <div
        role="status"
        aria-label="Loading Founder Pulse"
        className="min-h-[calc(100vh-4rem)] bg-[#0E1513] px-5 py-6 flex flex-col items-center gap-6"
      >
        <div className="w-full max-w-[1360px] flex items-center justify-between gap-4">
          <div className="h-7 w-40 rounded-lg bg-white/10 animate-pulse" />
          <div className="hidden md:flex gap-2">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-8 w-20 rounded-full bg-white/8 animate-pulse" />
            ))}
          </div>
          <div className="h-9 w-28 rounded-lg bg-[#24786A]/30 animate-pulse" />
        </div>
        <div className="w-full max-w-[440px] h-[640px] rounded-3xl border border-white/10 bg-white/5 skeleton-shimmer" />
      </div>
    );
  }

  if (view === 'arena') {
    return (
      <div
        role="status"
        aria-label="Loading Arena"
        className="max-w-[1360px] mx-auto px-5 sm:px-6 py-8 sm:py-10 space-y-8"
      >
        <div className="h-56 rounded-2xl border border-[#DCE2DC] skeleton-shimmer" />
        <div className="flex gap-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-10 w-36 rounded-lg skeleton-shimmer" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-44 rounded-xl border border-[#DCE2DC] skeleton-shimmer" />
            ))}
          </div>
          <div className="lg:col-span-4 space-y-4">
            <div className="h-52 rounded-xl border border-[#DCE2DC] skeleton-shimmer" />
            <div className="h-40 rounded-xl border border-[#DCE2DC] skeleton-shimmer" />
          </div>
        </div>
      </div>
    );
  }

  if (view === 'ventures') {
    return (
      <div
        role="status"
        aria-label="Loading Directory"
        className="max-w-[1360px] mx-auto px-5 sm:px-6 py-10 space-y-6"
      >
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-2">
            <div className="h-8 w-64 rounded-lg skeleton-shimmer" />
            <div className="h-4 w-96 max-w-full rounded skeleton-shimmer" />
          </div>
          <div className="h-10 w-44 rounded-lg skeleton-shimmer" />
        </div>
        <div className="h-12 w-full rounded-xl skeleton-shimmer" />
        <div className="rounded-xl border border-[#DCE2DC] overflow-hidden divide-y divide-[#DCE2DC]">
          {Array.from({ length: 7 }).map((_, i) => (
            <div key={i} className="h-14 px-5 flex items-center gap-4">
              <div className="h-4 w-10 rounded skeleton-shimmer" />
              <div className="h-4 flex-1 max-w-xs rounded skeleton-shimmer" />
              <div className="hidden md:block h-4 w-28 rounded skeleton-shimmer" />
              <div className="h-4 w-16 rounded skeleton-shimmer" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (view === 'ai') {
    return (
      <div
        role="status"
        aria-label="Loading Strategy Advisor"
        className="max-w-[1360px] mx-auto px-6 py-10 space-y-6"
      >
        <div className="space-y-2">
          <div className="h-8 w-52 rounded-lg skeleton-shimmer" />
          <div className="h-4 w-80 max-w-full rounded skeleton-shimmer" />
        </div>
        <div className="rounded-xl border border-[#DCE2DC] h-[520px] p-6 flex flex-col justify-between">
          <div className="space-y-4">
            <div className="h-10 w-72 rounded-lg skeleton-shimmer" />
            <div className="h-20 max-w-xl rounded-xl skeleton-shimmer" />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-2xl">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-24 rounded-xl skeleton-shimmer" />
              ))}
            </div>
          </div>
          <div className="h-12 w-full rounded-lg skeleton-shimmer" />
        </div>
      </div>
    );
  }

  if (view === 'orbital') {
    return (
      <div
        role="status"
        aria-label="Loading 3D Spatial Model"
        className="h-[calc(100vh-4rem)] w-full bg-[#090B10] flex flex-col items-center justify-center gap-4 px-6"
      >
        <div className="w-24 h-24 rounded-full border-2 border-[#24786A]/30 border-t-[#24786A] animate-spin" />
        <div className="text-sm font-medium text-white/90">Initializing 3D ecosystem…</div>
        <div className="text-xs font-mono text-white/50">Mapping 67 tracks in orbital space</div>
      </div>
    );
  }

  if (view === 'workspace') {
    return (
      <div
        role="status"
        aria-label="Loading Workspace"
        className="max-w-[1360px] mx-auto px-5 sm:px-6 py-10 space-y-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="h-8 w-56 rounded-lg skeleton-shimmer" />
            <div className="h-4 w-72 rounded skeleton-shimmer" />
          </div>
          <div className="h-9 w-32 rounded-lg skeleton-shimmer" />
        </div>
        <div className="flex gap-2 overflow-hidden">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-9 w-28 rounded-lg skeleton-shimmer shrink-0" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-64 rounded-xl border border-[#DCE2DC] skeleton-shimmer" />
          ))}
        </div>
      </div>
    );
  }

  // Overview skeleton
  return (
    <div
      role="status"
      aria-label="Loading Overview"
      className="max-w-[1360px] mx-auto px-5 sm:px-6 py-10 space-y-10"
    >
      <div className="h-[460px] rounded-2xl skeleton-shimmer" />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-24 rounded-xl border border-[#DCE2DC] skeleton-shimmer" />
        ))}
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="aspect-[3/4] rounded-2xl skeleton-shimmer" />
        ))}
      </div>
    </div>
  );
}

export function CardGridSkeleton({ count = 4, className = 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4' }: { count?: number; className?: string }) {
  return (
    <div role="status" aria-label="Loading items" className={className}>
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="h-44 rounded-xl border border-[#DCE2DC] skeleton-shimmer"
        />
      ))}
    </div>
  );
}

export function InlineRowSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div role="status" aria-label="Loading records" className="space-y-2.5">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="h-12 w-full rounded-lg skeleton-shimmer" />
      ))}
    </div>
  );
}
