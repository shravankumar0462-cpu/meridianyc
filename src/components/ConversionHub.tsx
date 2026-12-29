import { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight, Check, Copy, Gauge, Layers } from 'lucide-react';
import {
  BUNDLE_FEATURES,
  evaluateLaunchReadiness,
  recommendBundleTier,
  type BundleFeatureItem,
  type ReadinessDistribution,
  type ReadinessMonetization,
  type ReadinessRunway,
  type ReadinessStage,
} from '../utils/engagement';
import type { BillingCycle, PlanTierId } from '../utils/saas';

interface Props {
  billingCycle: BillingCycle;
  onOpenCheckout: (plan: PlanTierId, cycle: BillingCycle, seats: number) => void;
  onOpenArena: () => void;
}

const STAGE_OPTIONS: Array<{ id: ReadinessStage; label: string }> = [
  { id: 'exploring', label: 'Exploring ideas' },
  { id: 'validating', label: 'Validating buyers' },
  { id: 'building', label: 'Building MVP' },
  { id: 'scaling', label: 'Scaling revenue' },
];

const DIST_OPTIONS: Array<{ id: ReadinessDistribution; label: string }> = [
  { id: 'none', label: 'No channel yet' },
  { id: 'warm-network', label: 'Warm network' },
  { id: 'content-outbound', label: 'Outbound / content' },
  { id: 'active-pipeline', label: 'Active pipeline' },
];

const RUNWAY_OPTIONS: Array<{ id: ReadinessRunway; label: string }> = [
  { id: 'solo-nights', label: 'Nights & weekends' },
  { id: '3-6-mo', label: '3–6 months full-time' },
  { id: '12-mo-plus', label: '12+ months runway' },
];

const MON_OPTIONS: Array<{ id: ReadinessMonetization; label: string }> = [
  { id: 'free-tool', label: 'Free / undecided' },
  { id: 'usage-or-saas', label: 'Usage or SaaS' },
  { id: 'enterprise-acv', label: 'Enterprise contracts' },
];

export function ConversionHub({ billingCycle, onOpenCheckout, onOpenArena }: Props) {
  const [tab, setTab] = useState<'readiness' | 'bundle'>('readiness');

  // Readiness diagnostic state
  const [stage, setStage] = useState<ReadinessStage>('validating');
  const [distribution, setDistribution] = useState<ReadinessDistribution>('warm-network');
  const [runway, setRunway] = useState<ReadinessRunway>('3-6-mo');
  const [monetization, setMonetization] = useState<ReadinessMonetization>('usage-or-saas');
  const [copiedReport, setCopiedReport] = useState(false);

  // Interactive bundle builder state
  const [selectedFeatures, setSelectedFeatures] = useState<BundleFeatureItem['id'][]>([
    'all-tracks',
    'arena-steals',
    'weekly-archive',
    'google-forms-crm',
  ]);

  const readiness = useMemo(
    () => evaluateLaunchReadiness({ stage, distribution, runway, monetization }),
    [stage, distribution, runway, monetization]
  );

  const bundle = useMemo(
    () => recommendBundleTier(selectedFeatures),
    [selectedFeatures]
  );

  const toggleFeature = (id: BundleFeatureItem['id']) => {
    setSelectedFeatures((prev) =>
      prev.includes(id)
        ? prev.length > 1
          ? prev.filter((item) => item !== id)
          : prev
        : [...prev, id]
    );
  };

  const handleCopyDiagnostic = async () => {
    const text = [
      `Meridian Launch Readiness Report`,
      `Score: ${readiness.score}/100 (${readiness.band})`,
      `Primary Bottleneck: ${readiness.bottleneck}`,
      `Recommended Plan: Meridian ${readiness.recommendedPlan.toUpperCase()}`,
      `Next 3 Actions:`,
      ...readiness.nextSteps.map((s, i) => `${i + 1}. ${s}`),
    ].join('\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopiedReport(true);
      window.setTimeout(() => setCopiedReport(false), 2000);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  const effectiveBundlePrice =
    billingCycle === 'annual'
      ? bundle.planPriceMonthly
      : Math.round(bundle.planPriceMonthly * 1.25);

  return (
    <section id="readiness" className="scroll-mt-24 max-w-[1360px] mx-auto px-6 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <div className="text-xs font-mono text-[#24786A]">Interactive Diagnostics & Value Builder</div>
          <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#172321]">
            Find your #1 bottleneck — or build your exact stack
          </h2>
          <p className="text-sm text-[#43504C] max-w-2xl">
            Get a scored 30-day action plan based on your stage, or toggle the modules your team needs to see which tier delivers the highest return.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Interactive diagnostic tools"
          className="inline-flex items-center p-1 rounded-lg border border-[#DCE2DC] bg-[#F2F3ED] self-start md:self-auto"
        >
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'readiness'}
            onClick={() => setTab('readiness')}
            className={`h-9 px-3.5 rounded-md text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
              tab === 'readiness'
                ? 'bg-white text-[#172321] shadow-xs'
                : 'text-[#43504C] hover:text-[#172321]'
            }`}
          >
            <Gauge className="w-3.5 h-3.5" />
            Readiness Check
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'bundle'}
            onClick={() => setTab('bundle')}
            className={`h-9 px-3.5 rounded-md text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
              tab === 'bundle'
                ? 'bg-white text-[#172321] shadow-xs'
                : 'text-[#43504C] hover:text-[#172321]'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            Build Your Stack
          </button>
        </div>
      </div>

      <AnimatePresence mode="wait">
        {tab === 'readiness' ? (
          <motion.div
            key="readiness-panel"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch"
          >
            {/* Left Inputs */}
            <div className="lg:col-span-6 rounded-2xl border border-[#DCE2DC] bg-white p-6 space-y-5">
              {(
                [
                  { label: '1. Current startup stage', items: STAGE_OPTIONS, value: stage, onChange: setStage },
                  { label: '2. Buyer distribution today', items: DIST_OPTIONS, value: distribution, onChange: setDistribution },
                  { label: '3. Execution bandwidth', items: RUNWAY_OPTIONS, value: runway, onChange: setRunway },
                  { label: '4. Revenue model', items: MON_OPTIONS, value: monetization, onChange: setMonetization },
                ] as const
              ).map((group) => (
                <div key={group.label} className="space-y-2">
                  <div className="text-xs font-semibold text-[#172321]">{group.label}</div>
                  <div className="grid grid-cols-2 gap-2">
                    {group.items.map((opt) => {
                      const active = group.value === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => (group.onChange as (val: string) => void)(opt.id)}
                          className={`h-9 px-3 rounded-lg border text-xs font-medium text-left transition-all ${
                            active
                              ? 'border-[#24786A] bg-[#EAF3F0] text-[#172321]'
                              : 'border-[#DCE2DC] bg-[#F2F3ED] hover:border-[#C6CFC7] text-[#43504C]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            {/* Right Live Scored Report */}
            <div className="lg:col-span-6 rounded-2xl border border-[#DCE2DC] bg-[#F2F3ED] p-6 sm:p-8 flex flex-col justify-between gap-6">
              <div className="space-y-5">
                <div className="flex items-start justify-between gap-4 border-b border-[#DCE2DC] pb-4">
                  <div>
                    <div className="text-xs font-mono text-[#68736F]">Launch Readiness Band</div>
                    <div className="text-xl font-semibold text-[#172321] mt-0.5">{readiness.band}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-3xl font-bold font-mono tabular-nums text-[#24786A] leading-none">
                      {readiness.score}
                      <span className="text-sm font-normal text-[#68736F]">/100</span>
                    </div>
                  </div>
                </div>

                <div className="h-2.5 rounded-full bg-[#DCE2DC] overflow-hidden">
                  <motion.div
                    initial={false}
                    animate={{ width: `${readiness.score}%` }}
                    transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                    className="h-full rounded-full bg-[#24786A]"
                  />
                </div>

                <div className="rounded-xl border border-[#DCE2DC] bg-white p-4 space-y-1">
                  <div className="text-[11px] font-mono text-[#C2410C]">Biggest Bottleneck</div>
                  <p className="text-xs text-[#172321] leading-relaxed font-medium">
                    {readiness.bottleneck}
                  </p>
                </div>

                <ol className="space-y-2">
                  {readiness.nextSteps.map((step, i) => (
                    <li key={i} className="flex items-start gap-2.5 text-xs text-[#364440] leading-relaxed">
                      <span className="font-mono font-semibold text-[#24786A] shrink-0">0{i + 1}</span>
                      <span>{step}</span>
                    </li>
                  ))}
                </ol>

                <p className="text-xs text-[#43504C] leading-relaxed pt-1 border-t border-[#DCE2DC]">
                  {readiness.planReason}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() =>
                    onOpenCheckout(
                      readiness.recommendedPlan,
                      billingCycle,
                      readiness.recommendedPlan === 'growth' ? 10 : 3
                    )
                  }
                  className="flex-1 min-w-[200px] h-10 px-4 rounded-lg bg-[#24786A] hover:bg-[#1C6055] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
                >
                  Configure {readiness.recommendedPlan === 'growth' ? 'Growth' : 'Starter'} Plan
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => void handleCopyDiagnostic()}
                  className="h-10 px-3.5 rounded-lg border border-[#C6CFC7] bg-white hover:bg-[#E4E7DF] text-xs font-medium text-[#172321] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                >
                  {copiedReport ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedReport ? 'Copied' : 'Copy Report'}
                </button>
                <button
                  type="button"
                  onClick={onOpenArena}
                  className="h-10 px-3.5 rounded-lg border border-[#C6CFC7] bg-white hover:bg-[#E4E7DF] text-xs font-medium text-[#172321] whitespace-nowrap"
                >
                  Try Arena
                </button>
              </div>
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="bundle-panel"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch"
          >
            {/* Feature Checkboxes */}
            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3">
              {BUNDLE_FEATURES.map((feat) => {
                const active = selectedFeatures.includes(feat.id);
                return (
                  <button
                    key={feat.id}
                    type="button"
                    onClick={() => toggleFeature(feat.id)}
                    aria-pressed={active}
                    className={`rounded-xl border p-4 text-left flex flex-col justify-between gap-3 transition-all ${
                      active
                        ? 'border-[#24786A] bg-[#FFF9F6]'
                        : 'border-[#DCE2DC] bg-white hover:border-[#C6CFC7]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-sm font-semibold text-[#172321] leading-snug">
                        {feat.label}
                      </span>
                      <span
                        className={`w-5 h-5 rounded-md border inline-flex items-center justify-center shrink-0 transition-colors ${
                          active
                            ? 'bg-[#24786A] border-[#24786A] text-white'
                            : 'border-[#C6CFC7] bg-white'
                        }`}
                      >
                        {active && <Check className="w-3.5 h-3.5" />}
                      </span>
                    </div>
                    <p className="text-xs text-[#43504C] leading-relaxed">{feat.description}</p>
                    <div className="flex items-center justify-between text-[11px] font-mono text-[#68736F] pt-1 border-t border-[#EAECE5]">
                      <span>{feat.minTier === 'growth' ? 'Growth' : 'Starter+'}</span>
                      <span>Est. ${feat.monthlyValueUsd}/mo value</span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Live Value Comparison Card */}
            <div className="lg:col-span-5 rounded-2xl border border-[#DCE2DC] bg-[#172321] text-white p-6 sm:p-8 flex flex-col justify-between gap-6">
              <div className="space-y-5">
                <div>
                  <div className="text-xs font-mono text-[#BBD7D0]">Best-fit plan for {bundle.selectedCount} selected modules</div>
                  <div className="text-3xl font-bold tracking-tight capitalize mt-1">
                    Meridian {bundle.recommendedTier}
                  </div>
                  <div className="text-xs text-[#CBD5E1] mt-1">
                    Includes up to {bundle.seatsIncluded} seats · {billingCycle === 'annual' ? 'billed annually' : 'billed monthly'}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl bg-white/6 border border-white/12 p-4">
                    <div className="text-[11px] text-[#CBD5E1]">Your plan rate</div>
                    <div className="text-2xl font-bold font-mono tabular-nums text-white mt-1">
                      ${effectiveBundlePrice}
                      <span className="text-xs font-normal text-[#CBD5E1]">/mo</span>
                    </div>
                  </div>
                  <div className="rounded-xl bg-white/6 border border-white/12 p-4">
                    <div className="text-[11px] text-[#CBD5E1]">Separate tools est.</div>
                    <div className="text-2xl font-bold font-mono tabular-nums text-[#CBD5E1] line-through mt-1">
                      ${bundle.standaloneValueMonthly}
                      <span className="text-xs font-normal">/mo</span>
                    </div>
                  </div>
                </div>

                {bundle.annualSavingsUsd > 0 && (
                  <div className="rounded-xl bg-[#24786A]/15 border border-[#24786A]/40 p-4 flex items-center justify-between gap-3">
                    <div>
                      <div className="text-xs font-semibold text-[#BBD7D0]">Estimated annual savings</div>
                      <div className="text-[11px] text-[#DCE2DC]">
                        {bundle.discountPct}% less than piecing tools together
                      </div>
                    </div>
                    <div className="text-xl font-bold font-mono tabular-nums text-white shrink-0">
                      ${bundle.annualSavingsUsd.toLocaleString('en-US')}
                    </div>
                  </div>
                )}

                <p className="text-[11px] text-[#CBD5E1] leading-relaxed">
                  No live billing connected — selecting a plan saves your demo configuration and exports a quote with code <span className="font-mono text-white">YC20</span> for 20% off. No card charged.
                </p>
              </div>

              <button
                type="button"
                onClick={() =>
                  onOpenCheckout(
                    bundle.recommendedTier,
                    billingCycle,
                    bundle.recommendedTier === 'growth' ? 10 : 3
                  )
                }
                className="w-full h-11 rounded-lg bg-[#24786A] hover:bg-[#1C6055] text-white text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors"
              >
                Lock in {bundle.recommendedTier === 'growth' ? 'Growth' : 'Starter'} Quote
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
