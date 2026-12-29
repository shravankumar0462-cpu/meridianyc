import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight, Check, Lock, Share2, ShieldCheck, X } from 'lucide-react';
import { FEATURE_GATES, type FeatureKey } from '../utils/entitlements';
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
  starter: 'Starter · $39/mo (annual quote)',
  growth: 'Growth · $159/mo (annual quote)',
  enterprise: 'Enterprise · Custom annual quote',
};

const ALWAYS_FREE_ITEMS = [
  'Starter tracks (#01–#06) & public example report',
  'All 4 free validation toolkit downloads (.md)',
  'Validation workspace, experiments & decision journal',
  'Local Markdown dossiers & JSON backups',
] as const;

export function PaywallModal({
  feature,
  onClose,
  onSelectPlan,
  onShareReferral,
  referralCopied = false,
  bonusTrackAvailable = false,
}: Props) {
  const spec = feature ? FEATURE_GATES[feature] : null;
  const planLabel =
    spec?.minTier === 'growth'
      ? 'Growth'
      : spec?.minTier === 'enterprise'
        ? 'Enterprise'
        : 'Starter';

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
          className="fixed inset-0 z-50 bg-[#172321]/55 flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.98, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.98, y: 12 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl rounded-2xl border border-[#DCE2DC] bg-white shadow-2xl overflow-hidden max-h-[90vh] overflow-y-auto"
          >
            <div className="h-1 w-full bg-[#24786A]" />

            <div className="p-6 sm:p-7 space-y-5">
              {/* Header */}
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-3.5 min-w-0">
                  <div className="w-10 h-10 rounded-xl border border-[#DCE2DC] bg-[#F2F3ED] text-[#24786A] flex items-center justify-center shrink-0">
                    <Lock className="w-4 h-4" />
                  </div>
                  <div className="space-y-1 min-w-0">
                    <div className="text-xs font-mono text-[#8A562B]">
                      Optional upgrade · {TIER_PRICE_COPY[spec.minTier]}
                    </div>
                    <h2 className="text-xl sm:text-2xl text-[#172321] leading-snug">
                      {spec.headline}
                    </h2>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close upgrade prompt"
                  className="p-1.5 rounded-lg text-[#68736F] hover:text-[#172321] hover:bg-[#EAECE5] shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <p className="text-sm text-[#43504C] leading-relaxed">{spec.summary}</p>

              {/* Honest Free vs Paid Split */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 border-y border-[#DCE2DC] py-4">
                <div className="rounded-xl border border-[#DCE2DC] bg-[#F7F6F1] p-3.5 space-y-2">
                  <div className="text-[11px] font-semibold text-[#172321]">
                    Included free right now
                  </div>
                  <ul className="space-y-1.5">
                    {ALWAYS_FREE_ITEMS.map((item) => (
                      <li key={item} className="flex items-start gap-2 text-[11px] text-[#43504C]">
                        <Check className="w-3.5 h-3.5 text-[#24786A] shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-xl border border-[#C5DDD7] bg-[#E6F1EE]/45 p-3.5 space-y-2">
                  <div className="text-[11px] font-semibold text-[#1C6055]">
                    Added on {planLabel}
                  </div>
                  <ul className="space-y-1.5">
                    {spec.benefits.map((b) => (
                      <li key={b} className="flex items-start gap-2 text-[11px] text-[#172321]">
                        <Check className="w-3.5 h-3.5 text-[#24786A] shrink-0 mt-0.5" />
                        <span>{b}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Clear Limitations & Renewal Terms */}
              <div className="rounded-xl border border-[#DCE2DC] bg-[#FAFAF7] p-3.5 flex items-start gap-2.5 text-[11px] text-[#43504C] leading-relaxed">
                <ShieldCheck className="w-4 h-4 text-[#24786A] shrink-0 mt-0.5" />
                <div>
                  <strong className="text-[#172321]">Clear billing terms &amp; limitations:</strong>{' '}
                  No live payment processor is connected in this release, and no card details are collected. There is no auto-renewal, no countdown, and no hidden free-trial conversion — configuring a plan creates a non-billing quote blueprint only, and you can switch back to Free anytime.
                </div>
              </div>

              {/* Calm Actions */}
              <div className="space-y-2">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      const target = spec.minTier;
                      onClose();
                      onSelectPlan(target);
                    }}
                    className="h-10 rounded-xl bg-[#24786A] hover:bg-[#1C6055] text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
                  >
                    Configure {planLabel} Quote
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={onClose}
                    className="h-10 rounded-xl border border-[#C6CFC7] bg-white hover:bg-[#F2F3ED] text-xs sm:text-sm font-medium text-[#172321] inline-flex items-center justify-center transition-colors"
                  >
                    Keep using Free Preview
                  </button>
                </div>

                {onShareReferral && (
                  <button
                    type="button"
                    onClick={() => void onShareReferral()}
                    className="w-full h-9 rounded-lg text-xs font-medium text-[#43504C] hover:text-[#172321] hover:bg-[#F2F3ED] inline-flex items-center justify-center gap-1.5 transition-colors"
                  >
                    {referralCopied ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-[#24786A]" />
                        Invite link copied{bonusTrackAvailable ? ' · 1 bonus track unlocked' : ''}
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
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
