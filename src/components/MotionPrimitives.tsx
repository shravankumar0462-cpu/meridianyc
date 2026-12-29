import type { ReactNode } from 'react';
import { motion, AnimatePresence, useScroll, useSpring } from 'framer-motion';

export const SPRING_TACTILE = {
  type: 'spring' as const,
  stiffness: 420,
  damping: 34,
  mass: 0.65,
};

export const EASE_FLUID = [0.22, 1, 0.36, 1] as const;

export function ScrollProgressBar() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 300,
    damping: 36,
    restDelta: 0.001,
  });

  return (
    <motion.div
      aria-hidden="true"
      style={{ scaleX }}
      className="fixed top-0 left-0 right-0 h-[2px] bg-[#24786A] origin-left z-50 pointer-events-none"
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
          transition={{ duration: 0.22, ease: EASE_FLUID }}
          className="fixed top-0 left-0 right-0 h-[2px] bg-[#24786A] origin-left z-[60] pointer-events-none"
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
    direction === 'down'
      ? { opacity: 0, y: -8 }
      : direction === 'left'
      ? { opacity: 0, x: 10 }
      : direction === 'right'
      ? { opacity: 0, x: -10 }
      : { opacity: 0, y: 8 };

  return (
    <motion.div
      initial={initialOffset}
      whileInView={{ opacity: 1, x: 0, y: 0 }}
      viewport={{ once: true, amount: 0.05 }}
      transition={{ duration: 0.26, delay: Math.min(delay, 0.12), ease: EASE_FLUID }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function StaggerGrid({
  children,
  className = '',
  stagger = 0.04,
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
        hidden: { opacity: 0, y: 8 },
        visible: {
          opacity: 1,
          y: 0,
          transition: { duration: 0.24, ease: EASE_FLUID },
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
  lift = false,
}: {
  children: ReactNode;
  className?: string;
  contentClassName?: string;
  accent?: string;
  lift?: boolean;
}) {
  return (
    <div
      className={`relative overflow-hidden transition-colors duration-150 ${
        lift ? 'card-lift' : ''
      } ${className}`}
    >
      <div className={`relative h-full ${contentClassName}`}>{children}</div>
    </div>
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

/**
 * Renders numeric values immediately without count-up loops to avoid
 * distracting animated counters across the workspace.
 */
export function AnimatedMetric({
  value,
  prefix = '',
  suffix = '',
  decimals = 0,
  formatLocale = false,
  className,
}: AnimatedMetricProps) {
  const formatted =
    decimals > 0
      ? value.toFixed(decimals)
      : formatLocale
      ? Math.round(value).toLocaleString('en-US')
      : String(Math.round(value));

  return (
    <span className={className}>
      {prefix}
      {formatted}
      {suffix}
    </span>
  );
}
