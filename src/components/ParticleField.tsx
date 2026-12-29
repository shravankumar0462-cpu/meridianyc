import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  type ReactNode,
} from 'react';

export type ParticleTheme = 'ambient' | 'ember' | 'cool' | 'gold' | 'cosmic';

interface ParticleFieldProps {
  variant?: ParticleTheme;
  isDark?: boolean;
  density?: number;
  className?: string;
  interactive?: boolean;
  connectLines?: boolean;
}

interface Dot {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
  hueIndex: number;
  pulseOffset: number;
}

const PALETTES: Record<ParticleTheme, { light: string[]; dark: string[]; lineLight: string; lineDark: string }> = {
  ambient: {
    light: ['242, 101, 34', '75, 85, 99', '156, 163, 175'],
    dark: ['242, 101, 34', '148, 163, 184', '255, 160, 114'],
    lineLight: 'rgba(17, 19, 24, 0.045)',
    lineDark: 'rgba(242, 101, 34, 0.08)',
  },
  ember: {
    light: ['242, 101, 34', '234, 88, 12', '251, 146, 60'],
    dark: ['255, 140, 82', '242, 101, 34', '253, 186, 116'],
    lineLight: 'rgba(242, 101, 34, 0.09)',
    lineDark: 'rgba(255, 140, 82, 0.14)',
  },
  cool: {
    light: ['59, 130, 246', '99, 102, 241', '100, 116, 139'],
    dark: ['96, 165, 250', '129, 140, 248', '148, 163, 184'],
    lineLight: 'rgba(59, 130, 246, 0.07)',
    lineDark: 'rgba(96, 165, 250, 0.12)',
  },
  gold: {
    light: ['217, 119, 6', '242, 101, 34', '180, 83, 9'],
    dark: ['251, 191, 36', '255, 160, 114', '245, 158, 11'],
    lineLight: 'rgba(217, 119, 6, 0.08)',
    lineDark: 'rgba(251, 191, 36, 0.12)',
  },
  cosmic: {
    light: ['255, 160, 114', '226, 232, 240', '242, 101, 34'],
    dark: ['255, 160, 114', '226, 232, 240', '242, 101, 34'],
    lineLight: 'rgba(255, 160, 114, 0.13)',
    lineDark: 'rgba(255, 160, 114, 0.14)',
  },
};

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function ParticleField({
  variant = 'ambient',
  isDark = false,
  density,
  className = '',
  interactive = true,
  connectLines = true,
}: ParticleFieldProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduced = prefersReducedMotion();
    let raf = 0;
    let width = 0;
    let height = 0;
    let dots: Dot[] = [];
    const pointer = { x: -9999, y: -9999, active: false };
    let hidden = typeof document !== 'undefined' ? document.hidden : false;

    const palette = PALETTES[variant];
    const colors = isDark ? palette.dark : palette.light;
    const lineColor = isDark ? palette.lineDark : palette.lineLight;

    const seedDots = () => {
      const area = Math.max(1, width * height);
      const baseCount =
        density ??
        (variant === 'ambient'
          ? Math.round(area / 28000)
          : Math.round(area / 18000));
      const count = Math.max(14, Math.min(variant === 'ambient' ? 56 : 38, baseCount));
      dots = Array.from({ length: count }, (_, idx) => ({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * (variant === 'ambient' ? 0.24 : 0.32),
        vy: (Math.random() - 0.5) * (variant === 'ambient' ? 0.24 : 0.28) - (variant === 'ember' ? 0.12 : 0),
        radius: Math.random() * (variant === 'cosmic' ? 2.1 : 1.7) + 0.9,
        alpha: Math.random() * 0.42 + (isDark || variant === 'cosmic' ? 0.22 : 0.16),
        hueIndex: idx % colors.length,
        pulseOffset: Math.random() * Math.PI * 2,
      }));
    };

    const resize = () => {
      const parent = canvas.parentElement;
      const rect = parent
        ? parent.getBoundingClientRect()
        : { width: window.innerWidth, height: window.innerHeight };
      width = Math.max(1, Math.floor(rect.width || window.innerWidth));
      height = Math.max(1, Math.floor(rect.height || window.innerHeight));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      seedDots();
    };

    const renderFrame = (time: number) => {
      ctx.clearRect(0, 0, width, height);
      const t = time * 0.001;

      for (let i = 0; i < dots.length; i += 1) {
        const d = dots[i];
        if (!reduced) {
          d.x += d.vx;
          d.y += d.vy;

          if (interactive && pointer.active) {
            const dx = pointer.x - d.x;
            const dy = pointer.y - d.y;
            const distSq = dx * dx + dy * dy;
            if (distSq > 4 && distSq < 19000) {
              const force = (1 - Math.sqrt(distSq) / 138) * 0.025;
              d.x -= dx * force;
              d.y -= dy * force;
            }
          }

          if (d.x < -12) d.x = width + 12;
          else if (d.x > width + 12) d.x = -12;
          if (d.y < -12) d.y = height + 12;
          else if (d.y > height + 12) d.y = -12;
        }

        const twinkle = reduced ? 1 : 0.72 + Math.sin(t * 1.4 + d.pulseOffset) * 0.28;
        const rgb = colors[d.hueIndex];
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.radius, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${rgb}, ${(d.alpha * twinkle).toFixed(3)})`;
        ctx.fill();
      }

      if (connectLines) {
        const maxDist = variant === 'ambient' ? 128 : 108;
        const maxDistSq = maxDist * maxDist;
        ctx.lineWidth = 0.8;
        ctx.strokeStyle = lineColor;
        ctx.beginPath();
        for (let i = 0; i < dots.length; i += 1) {
          const a = dots[i];
          for (let j = i + 1; j < dots.length; j += 1) {
            const b = dots[j];
            const dx = a.x - b.x;
            const dy = a.y - b.y;
            const distSq = dx * dx + dy * dy;
            if (distSq < maxDistSq) {
              ctx.moveTo(a.x, a.y);
              ctx.lineTo(b.x, b.y);
            }
          }
        }
        ctx.stroke();
      }

      if (!reduced && !hidden) {
        raf = requestAnimationFrame(renderFrame);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!interactive) return;
      const rect = canvas.getBoundingClientRect();
      pointer.x = e.clientX - rect.left;
      pointer.y = e.clientY - rect.top;
      pointer.active =
        pointer.x >= 0 && pointer.y >= 0 && pointer.x <= rect.width && pointer.y <= rect.height;
    };

    const onPointerLeave = () => {
      pointer.active = false;
    };

    const onVisibility = () => {
      hidden = document.hidden;
      if (!hidden && !reduced) {
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(renderFrame);
      }
    };

    resize();
    raf = requestAnimationFrame(renderFrame);

    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    if (ro && canvas.parentElement) ro.observe(canvas.parentElement);
    window.addEventListener('resize', resize, { passive: true });
    if (interactive) {
      window.addEventListener('pointermove', onPointerMove, { passive: true });
      window.addEventListener('pointerleave', onPointerLeave, { passive: true });
    }
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      cancelAnimationFrame(raf);
      ro?.disconnect();
      window.removeEventListener('resize', resize);
      if (interactive) {
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointerleave', onPointerLeave);
      }
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [variant, isDark, density, interactive, connectLines]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none select-none ${className}`}
    />
  );
}

/* ============================================================================
 * Interactive Celebration Burst Canvas (for bids, checkouts, notes, saves)
 * ========================================================================== */

interface BurstOptions {
  x?: number;
  y?: number;
  count?: number;
  palette?: string[];
}

interface BurstParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  rotation: number;
  vr: number;
  shape: 'circle' | 'rect';
}

interface CelebrationContextValue {
  burst: (opts?: BurstOptions) => void;
}

const CelebrationContext = createContext<CelebrationContextValue>({
  burst: () => {},
});

export function useCelebration() {
  return useContext(CelebrationContext);
}

const DEFAULT_BURST_COLORS = ['#F26522', '#FFA072', '#10B981', '#F59E0B', '#3B82F6', '#FFFFFF'];

export function CelebrationProvider({ children }: { children: ReactNode }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<BurstParticle[]>([]);
  const rafRef = useRef<number>(0);

  const ensureLoop = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      canvas.style.width = `${window.innerWidth}px`;
      canvas.style.height = `${window.innerHeight}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    if (canvas.width === 0) resize();

    const step = () => {
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      const next: BurstParticle[] = [];
      for (const p of particlesRef.current) {
        p.life += 1;
        if (p.life >= p.maxLife) continue;
        p.vy += 0.14;
        p.vx *= 0.985;
        p.x += p.vx;
        p.y += p.vy;
        p.rotation += p.vr;
        p.alpha = 1 - p.life / p.maxLife;

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.globalAlpha = Math.max(0, p.alpha);
        ctx.fillStyle = p.color;
        if (p.shape === 'rect') {
          ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.65);
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, p.size / 2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
        next.push(p);
      }
      particlesRef.current = next;
      if (next.length > 0) {
        rafRef.current = requestAnimationFrame(step);
      } else {
        rafRef.current = 0;
        ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      }
    };

    if (!rafRef.current) {
      rafRef.current = requestAnimationFrame(step);
    }
  }, []);

  const burst = useCallback(
    (opts?: BurstOptions) => {
      if (prefersReducedMotion()) return;
      const x = opts?.x ?? window.innerWidth / 2;
      const y = opts?.y ?? window.innerHeight * 0.36;
      const count = Math.min(64, Math.max(10, opts?.count ?? 28));
      const palette = opts?.palette ?? DEFAULT_BURST_COLORS;

      for (let i = 0; i < count; i += 1) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
        const speed = Math.random() * 5.2 + 2.1;
        particlesRef.current.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - Math.random() * 2.4,
          size: Math.random() * 6 + 3.5,
          color: palette[i % palette.length],
          alpha: 1,
          life: 0,
          maxLife: Math.floor(Math.random() * 26 + 36),
          rotation: Math.random() * Math.PI * 2,
          vr: (Math.random() - 0.5) * 0.24,
          shape: i % 3 === 0 ? 'circle' : 'rect',
        });
      }
      ensureLoop();
    },
    [ensureLoop]
  );

  useEffect(() => {
    const onResize = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      canvas.style.width = `${window.innerWidth}px`;
      canvas.style.height = `${window.innerHeight}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    window.addEventListener('resize', onResize, { passive: true });
    return () => {
      window.removeEventListener('resize', onResize);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  return (
    <CelebrationContext.Provider value={{ burst }}>
      {children}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[100]"
      />
    </CelebrationContext.Provider>
  );
}
