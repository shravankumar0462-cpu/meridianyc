import { motion, AnimatePresence } from 'framer-motion';
import { Lock, Check, X, ArrowRight, Share2 } from 'lucide-react';
import { FEATURE_GATES, type FeatureKey } from '../utils/entitlements';
import { KIP_MASCOT_URL } from '../data/arena';
import type { PlanTierId } from '../utils/saas';

interface Props {
  feature: FeatureKey | null;
  onClose: () => void;
  onSelectPlan: (plan: PlanTierId) => void;
  onShareReferral?: () => Promise<void>;
  referralCopied?: boolean;
  bonusTrackAvailable?: boolean;
}

const TIER_PRICE_COPY: Record<PlanTierId, string> = {
  starter: 'Starter · $39/mo (annual)',
  growth: 'Growth · $159/mo (annual)',
  enterprise: 'Enterprise · Custom annual',
};

export function PaywallModal({
  feature,
  onClose,
  onSelectPlan,
  onShareReferral,
  referralCopied = false,
  bonusTrackAvailable = false,
}: Props) {
  const spec = feature ? FEATURE_GATES[feature] : null;

  return (
    <AnimatePresence>
      {spec && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-label={spec.title}
          className="fixed inset-0 z-50 bg-[#111318]/55 flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.98, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.98, y: 12 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-2xl border border-[#E5E7EB] bg-white shadow-2xl overflow-hidden"
          >
            <div className="h-1 w-full bg-[#F26522]" />

            <div className="p-6 sm:p-8 space-y-6">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-3.5 min-w-0">
                  <div className="w-12 h-12 rounded-xl overflow-hidden border border-[#E5E7EB] bg-[#F6F7F9] shrink-0">
                    <img
                      src={KIP_MASCOT_URL}
                      alt="Kip, the Meridian mascot"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="space-y-1 min-w-0">
                    <div className="inline-flex items-center gap-1.5 text-xs font-mono text-[#F26522]">
                      <Lock className="w-3.5 h-3.5" />
                      <span>Requires {TIER_PRICE_COPY[spec.minTier]}</span>
                    </div>
                    <h2 className="text-xl sm:text-2xl font-semibold tracking-tight text-[#111318] leading-snug">
                      {spec.headline}
                    </h2>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close upgrade prompt"
                  className="p-1.5 rounded-lg text-[#6B7280] hover:text-[#111318] hover:bg-[#F3F4F6] shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <p className="text-sm text-[#4B5563] leading-relaxed">{spec.summary}</p>

              <ul className="space-y-2.5 border-y border-[#E5E7EB] py-5">
                {spec.benefits.map((b) => (
                  <li key={b} className="flex items-start gap-2.5 text-xs sm:text-sm text-[#111318]">
                    <Check className="w-4 h-4 text-[#F26522] shrink-0 mt-0.5" />
                    <span>{b}</span>
                  </li>
                ))}
              </ul>

              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={() => {
                    const target = spec.minTier;
                    onClose();
                    onSelectPlan(target);
                  }}
                  className="w-full h-11 rounded-lg bg-[#F26522] hover:bg-[#DC5416] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
                >
                  Subscribe to {spec.minTier === 'growth' ? 'Growth' : 'Starter'}
                  <ArrowRight className="w-4 h-4" />
                </button>

                {onShareReferral && (
                  <button
                    type="button"
                    onClick={() => void onShareReferral()}
                    className="w-full h-10 rounded-lg border border-[#D1D5DB] bg-white hover:bg-[#F6F7F9] text-xs font-medium text-[#111318] inline-flex items-center justify-center gap-2 transition-colors"
                  >
                    {referralCopied ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-700" />
                        Referral link copied {bonusTrackAvailable ? '· 1 bonus track unlocked' : ''}
                      </>
                    ) : (
                      <>
                        <Share2 className="w-3.5 h-3.5" />
                        {bonusTrackAvailable
                          ? 'Share invite link to unlock 1 extra track free'
                          : 'Share Meridian invite link'}
                      </>
                    )}
                  </button>
                )}

                <p className="text-[11px] text-[#6B7280] text-center pt-1">
                  Preview environment: activating a plan unlocks all tier features immediately with no card charged.
                </p>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
