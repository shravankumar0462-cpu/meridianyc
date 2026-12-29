import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react';
import { motion, AnimatePresence, useInView, useScroll, useSpring } from 'framer-motion';

export const SPRING_TACTILE = {
  type: 'spring' as const,
  stiffness: 380,
  damping: 30,
  mass: 0.7,
};

export const EASE_FLUID = [0.16, 1, 0.3, 1] as const;

export function ScrollProgressBar() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 260,
    damping: 34,
    restDelta: 0.001,
  });

  return (
    <motion.div
      aria-hidden="true"
      style={{ scaleX }}
      className="fixed top-0 left-0 right-0 h-[2.5px] bg-gradient-to-r from-[#F26522] via-[#FF8A4C] to-[#F26522] origin-left z-50 pointer-events-none shadow-[0_0_12px_rgba(242,101,34,0.45)]"
    />
  );
}

export function RouteProgressIndicator({ active }: { active: boolean }) {
  return (
    <AnimatePresence>
      {active && (
        <motion.div
          aria-hidden="true"
          initial={{ scaleX: 0, opacity: 1 }}
          animate={{ scaleX: 0.92, opacity: 1 }}
          exit={{ scaleX: 1, opacity: 0 }}
          transition={{ duration: 0.28, ease: EASE_FLUID }}
          className="fixed top-0 left-0 right-0 h-[3px] bg-gradient-to-r from-[#F26522] via-[#FFB084] to-[#F26522] origin-left z-[60] pointer-events-none"
        />
      )}
    </AnimatePresence>
  );
}

interface RevealProps {
  children: ReactNode;
  className?: string;
  delay?: number;
  direction?: 'up' | 'down' | 'left' | 'right' | 'scale';
}

export function RevealSection({
  children,
  className,
  delay = 0,
  direction = 'up',
}: RevealProps) {
  const initialOffset =
    direction === 'up'
      ? { opacity: 0, y: 20, scale: 0.99 }
      : direction === 'down'
      ? { opacity: 0, y: -18, scale: 0.99 }
      : direction === 'left'
      ? { opacity: 0, x: 22 }
      : direction === 'right'
      ? { opacity: 0, x: -22 }
      : { opacity: 0, scale: 0.95 };

  return (
    <motion.div
      initial={initialOffset}
      whileInView={{ opacity: 1, x: 0, y: 0, scale: 1 }}
      viewport={{ once: true, amount: 0.06 }}
      transition={{ duration: 0.48, delay, ease: EASE_FLUID }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function StaggerGrid({
  children,
  className = '',
  stagger = 0.06,
}: {
  children: ReactNode;
  className?: string;
  stagger?: number;
}) {
  return (
    <motion.div
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0.05 }}
      variants={{
        hidden: {},
        visible: {
          transition: { staggerChildren: stagger },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function StaggerItem({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      variants={{
        hidden: { opacity: 0, y: 16, scale: 0.985 },
        visible: {
          opacity: 1,
          y: 0,
          scale: 1,
          transition: { duration: 0.4, ease: EASE_FLUID },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function SpotlightCard({
  children,
  className = '',
  contentClassName = '',
  accent = 'rgba(242, 101, 34, 0.14)',
  lift = true,
}: {
  children: ReactNode;
  className?: string;
  contentClassName?: string;
  accent?: string;
  lift?: boolean;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [spot, setSpot] = useState({ x: 50, y: 50, active: false });

  const handleMove = (e: MouseEvent<HTMLDivElement>) => {
    const rect = ref.current?.getBoundingClientRect();
    if (!rect) return;
    setSpot({
      x: ((e.clientX - rect.left) / rect.width) * 100,
      y: ((e.clientY - rect.top) / rect.height) * 100,
      active: true,
    });
  };

  return (
    <motion.div
      ref={ref}
      onMouseMove={handleMove}
      onMouseLeave={() => setSpot((s) => ({ ...s, active: false }))}
      whileHover={lift ? { y: -3 } : undefined}
      transition={{ duration: 0.22, ease: EASE_FLUID }}
      className={`relative overflow-hidden ${className}`}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-opacity duration-300"
        style={{
          opacity: spot.active ? 1 : 0,
          background: `radial-gradient(360px circle at ${spot.x}% ${spot.y}%, ${accent}, transparent 68%)`,
        }}
      />
      <div className={`relative z-10 h-full ${contentClassName}`}>{children}</div>
    </motion.div>
  );
}

interface AnimatedMetricProps {
  value: number;
  prefix?: string;
  suffix?: string;
  decimals?: number;
  formatLocale?: boolean;
  className?: string;
}

export function AnimatedMetric({
  value,
  prefix = '',
  suffix = '',
  decimals = 0,
  formatLocale = false,
  className,
}: AnimatedMetricProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const isInView = useInView(ref, { once: true, amount: 0.25 });
  const prevValueRef = useRef<number>(value * 0.45);
  const [display, setDisplay] = useState(value);

  useEffect(() => {
    if (!isInView) return;
    const durationMs = 520;
    const start = performance.now();
    const from = prevValueRef.current;
    prevValueRef.current = value;
    if (Math.abs(value - from) < 0.001) {
      setDisplay(value);
      return;
    }
    let raf = 0;

    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / durationMs);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(from + (value - from) * eased);
      if (t < 1) {
        raf = requestAnimationFrame(tick);
      } else {
        setDisplay(value);
      }
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [isInView, value]);

  const formatted =
    decimals > 0
      ? display.toFixed(decimals)
      : formatLocale
      ? Math.round(display).toLocaleString('en-US')
      : String(Math.round(display));

  return (
    <span ref={ref} className={className}>
      {prefix}
      {formatted}
      {suffix}
    </span>
  );
}
