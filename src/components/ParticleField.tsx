import { createContext, useContext, type ReactNode } from 'react';

export type ParticleTheme = 'ambient' | 'ember' | 'cool' | 'gold' | 'cosmic';

interface ParticleFieldProps {
  variant?: ParticleTheme;
  isDark?: boolean;
  density?: number;
  className?: string;
  interactive?: boolean;
  connectLines?: boolean;
}

/**
 * Intentionally inert: ambient particle canvases and celebratory confetti
 * bursts were removed to preserve Meridian's calm editorial workspace.
 */
export function ParticleField(_props: ParticleFieldProps) {
  return null;
}

interface BurstOptions {
  x?: number;
  y?: number;
  count?: number;
  palette?: string[];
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

export function CelebrationProvider({ children }: { children: ReactNode }) {
  return (
    <CelebrationContext.Provider value={{ burst: () => {} }}>
      {children}
    </CelebrationContext.Provider>
  );
}
