import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Check,
  Download,
  Minus,
  Plus,
  Building2,
  CreditCard,
  FileText,
  Landmark,
  ShieldCheck,
  Loader2,
} from 'lucide-react';
import {
  SAAS_PLANS,
  PLAN_CAPS,
  computeCheckoutQuote,
  buildInvoiceQuoteHtml,
  type BillingCycle,
  type PlanTierId,
} from '../utils/saas';
import type { SubscriptionTier } from '../utils/entitlements';

interface Props {
  open: boolean;
  initialPlan: PlanTierId;
  initialCycle: BillingCycle;
  initialSeats: number;
  orgNameDefault?: string;
  userEmail?: string | null;
  isAuthenticated: boolean;
  currentTier?: SubscriptionTier;
  onClose: () => void;
  onConfirmPlan: (selection: {
    planTier: PlanTierId;
    billingCycle: BillingCycle;
    seatCount: number;
    orgName: string;
    workEmail: string;
    paymentMethod: string;
  }) => Promise<void>;
  onRevertToFree?: () => void;
  onSignIn?: () => Promise<void>;
}

const PAYMENT_METHODS = [
  { id: 'Card', label: 'Card', icon: CreditCard, hint: 'Standard SaaS card billing (preview)' },
  { id: 'ACH / Wire', label: 'ACH / Wire', icon: Landmark, hint: 'Annual bank transfer invoice' },
  { id: 'PO Invoice', label: 'PO Invoice', icon: FileText, hint: 'Net-30 procurement quote' },
] as const;

export function CheckoutModal({
  open,
  initialPlan,
  initialCycle,
  initialSeats,
  orgNameDefault = '',
  userEmail,
  isAuthenticated,
  currentTier = 'free',
  onClose,
  onConfirmPlan,
  onRevertToFree,
  onSignIn,
}: Props) {
  const [planId, setPlanId] = useState<PlanTierId>(initialPlan);
  const [cycle, setCycle] = useState<BillingCycle>(initialCycle);
  const [seats, setSeats] = useState<number>(initialSeats);
  const [promoInput, setPromoInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<string>('Card');
  const [orgName, setOrgName] = useState(orgNameDefault);
  const [workEmail, setWorkEmail] = useState(userEmail ?? '');
  const [submitting, setSubmitting] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setPlanId(initialPlan);
    setCycle(initialCycle);
    setSeats(Math.max(1, initialSeats));
    setOrgName(orgNameDefault || 'Meridian Workspace');
    setWorkEmail(userEmail ?? '');
    setConfirmed(false);
    setFormError(null);
  }, [open, initialPlan, initialCycle, initialSeats, orgNameDefault, userEmail]);

  const quote = computeCheckoutQuote({
    planId,
    cycle,
    seats,
    promoCode: appliedPromo,
  });

  const handleApplyPromo = () => {
    setAppliedPromo(promoInput.trim().toUpperCase());
  };

  const handleDownloadQuote = () => {
    const html = buildInvoiceQuoteHtml(quote, {
      orgName: orgName || 'Meridian Customer',
      email: workEmail || userEmail || undefined,
      paymentMethod,
    });
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `meridian-quote-${quote.planId}-${quote.seats}seats.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSubmit = async () => {
    if (!orgName.trim()) {
      setFormError('Enter your organization or team name.');
      return;
    }
    if (workEmail.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(workEmail.trim())) {
      setFormError('Enter a valid work email address or leave blank.');
      return;
    }
    setFormError(null);
    setSubmitting(true);
    try {
      await onConfirmPlan({
        planTier: planId,
        billingCycle: cycle,
        seatCount: seats,
        orgName: orgName.trim(),
        workEmail: workEmail.trim(),
        paymentMethod,
      });
      setConfirmed(true);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to save plan preference.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-label="Configure Meridian plan and quote"
          className="fixed inset-0 z-50 bg-[#111318]/50 flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.98, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.98, y: 10 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-2xl border border-[#E5E7EB] bg-white shadow-2xl"
          >
            {/* Header */}
            <div className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-[#E5E7EB] bg-white/98 px-6 py-4">
              <div>
                <h2 className="text-lg font-semibold text-[#111318]">
                  {confirmed ? 'Plan preference saved' : 'Configure plan & quote'}
                </h2>
                <p className="text-xs text-[#6B7280] mt-0.5">
                  Adjust seats, billing cadence, or promo codes and download a quote anytime.
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close plan configurator"
                className="p-2 rounded-lg text-[#6B7280] hover:text-[#111318] hover:bg-[#F3F4F6]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {confirmed ? (
              <div className="p-8 sm:p-10 text-center space-y-5">
                <div className="mx-auto w-12 h-12 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center">
                  <Check className="w-6 h-6 text-emerald-700" />
                </div>
                <div className="space-y-2 max-w-md mx-auto">
                  <h3 className="text-2xl font-semibold text-[#111318]">
                    {quote.planName} unlocked for {seats} {seats === 1 ? 'seat' : 'seats'}
                  </h3>
                  <p className="text-sm text-[#4B5563] leading-relaxed">
                    {isAuthenticated
                      ? `Updated "${orgName}" to ${quote.planName} (${cycle}). All tier features are now unlocked in this preview with no card charged.`
                      : `Activated ${quote.planName} (${cycle}) in this browser. Every feature in this tier is now unlocked — sign in with Google anytime to sync to the cloud.`}
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={handleDownloadQuote}
                    className="h-10 px-4 rounded-lg border border-[#D1D5DB] bg-white hover:bg-[#F3F4F6] text-xs font-semibold text-[#111318] inline-flex items-center gap-2"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Download Order Quote (HTML)
                  </button>
                  {!isAuthenticated && onSignIn ? (
                    <button
                      type="button"
                      onClick={() => void onSignIn()}
                      className="h-10 px-5 rounded-lg bg-[#F26522] hover:bg-[#DC5416] text-xs font-semibold text-white"
                    >
                      Sign in with Google to sync
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={onClose}
                      className="h-10 px-5 rounded-lg bg-[#F26522] hover:bg-[#DC5416] text-xs font-semibold text-white"
                    >
                      Done
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-12">
                {/* Left: Configuration Form */}
                <div className="lg:col-span-7 p-6 space-y-6 border-b lg:border-b-0 lg:border-r border-[#E5E7EB]">
                  {/* Plan selector */}
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-[#111318]">1. Select plan</span>
                      <div className="inline-flex items-center rounded-lg border border-[#E5E7EB] bg-[#F6F7F9] p-0.5">
                        {(['monthly', 'annual'] as const).map((c) => (
                          <button
                            key={c}
                            type="button"
                            onClick={() => setCycle(c)}
                            className={`px-3 py-1 rounded-md text-[11px] font-medium capitalize transition-colors ${
                              cycle === c
                                ? 'bg-white text-[#111318] shadow-xs'
                                : 'text-[#4B5563] hover:text-[#111318]'
                            }`}
                          >
                            {c === 'annual' ? 'Annual (-20%)' : 'Monthly'}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      {SAAS_PLANS.map((plan) => {
                        const active = planId === plan.id;
                        const price =
                          plan.monthlyPriceUsd === null
                            ? 'Custom'
                            : `$${cycle === 'annual' ? plan.annualPriceUsd : plan.monthlyPriceUsd}/mo`;
                        return (
                          <button
                            key={plan.id}
                            type="button"
                            onClick={() => setPlanId(plan.id)}
                            className={`text-left rounded-xl border p-3.5 transition-colors ${
                              active
                                ? 'border-[#F26522] bg-[#FFF4EE]'
                                : 'border-[#E5E7EB] bg-white hover:border-[#9CA3AF]'
                            }`}
                          >
                            <div className="text-sm font-semibold text-[#111318]">{plan.name}</div>
                            <div className="font-mono text-xs tabular-nums text-[#374151] mt-1">
                              {price}
                            </div>
                            <div className="text-[11px] text-[#6B7280] mt-1">
                              {PLAN_CAPS[plan.id].seatsIncluded === 5000
                                ? 'Up to 5,000 seats'
                                : `${PLAN_CAPS[plan.id].seatsIncluded} seats incl.`}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Seat stepper */}
                  <div className="flex flex-wrap items-center justify-between gap-4 py-4 border-y border-[#E5E7EB]">
                    <div>
                      <div className="text-xs font-semibold text-[#111318]">2. Team seats</div>
                      <div className="text-[11px] text-[#6B7280] mt-0.5">
                        {planId === 'enterprise'
                          ? 'Enterprise volume agreement up to 5,000 seats.'
                          : `${PLAN_CAPS[planId].seatsIncluded} seats included. Extra seats: $${
                              cycle === 'annual'
                                ? PLAN_CAPS[planId].extraSeatAnnualUsd
                                : PLAN_CAPS[planId].extraSeatMonthlyUsd
                            }/seat/mo.`}
                      </div>
                    </div>
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        aria-label="Decrease seats"
                        onClick={() => setSeats((s) => Math.max(1, s - 1))}
                        className="w-8 h-8 rounded-lg border border-[#D1D5DB] bg-white hover:bg-[#F3F4F6] flex items-center justify-center text-[#111318]"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <input
                        type="number"
                        min={1}
                        max={5000}
                        aria-label="Seat count"
                        value={seats}
                        onChange={(e) =>
                          setSeats(Math.max(1, Math.min(5000, Number(e.target.value) || 1)))
                        }
                        className="w-16 h-8 text-center rounded-lg border border-[#D1D5DB] bg-white text-sm font-mono tabular-nums text-[#111318]"
                      />
                      <button
                        type="button"
                        aria-label="Increase seats"
                        onClick={() => setSeats((s) => Math.min(5000, s + 1))}
                        className="w-8 h-8 rounded-lg border border-[#D1D5DB] bg-white hover:bg-[#F3F4F6] flex items-center justify-center text-[#111318]"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Organization & Email */}
                  <div className="space-y-3">
                    <div className="text-xs font-semibold text-[#111318]">
                      3. Organization & billing contact
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <label className="block text-xs text-[#4B5563]">
                        Organization name
                        <div className="relative mt-1">
                          <Building2 className="w-3.5 h-3.5 text-[#9CA3AF] absolute left-3 top-1/2 -translate-y-1/2" />
                          <input
                            type="text"
                            value={orgName}
                            onChange={(e) => setOrgName(e.target.value)}
                            placeholder="Acme Labs"
                            className="w-full h-9 pl-8 pr-3 rounded-lg border border-[#D1D5DB] bg-white text-xs text-[#111318] focus:border-[#F26522] focus:outline-none"
                          />
                        </div>
                      </label>
                      <label className="block text-xs text-[#4B5563]">
                        Work email
                        <input
                          type="email"
                          value={workEmail}
                          onChange={(e) => setWorkEmail(e.target.value)}
                          placeholder="founder@company.com"
                          className="mt-1 w-full h-9 px-3 rounded-lg border border-[#D1D5DB] bg-white text-xs text-[#111318] focus:border-[#F26522] focus:outline-none"
                        />
                      </label>
                    </div>
                  </div>

                  {/* Payment method preference (honest preview — no card entry) */}
                  <div className="space-y-2.5">
                    <div className="text-xs font-semibold text-[#111318]">
                      4. Preferred payment method
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      {PAYMENT_METHODS.map(({ id, label, icon: Icon }) => {
                        const selected = paymentMethod === id;
                        return (
                          <button
                            key={id}
                            type="button"
                            onClick={() => setPaymentMethod(id)}
                            className={`rounded-lg border px-3 py-2.5 text-left transition-colors ${
                              selected
                                ? 'border-[#111318] bg-[#F9FAFB] text-[#111318]'
                                : 'border-[#E5E7EB] bg-white text-[#4B5563] hover:border-[#9CA3AF]'
                            }`}
                          >
                            <Icon className="w-3.5 h-3.5 mb-1" />
                            <div className="text-xs font-medium">{label}</div>
                          </button>
                        );
                      })}
                    </div>
                    <p className="text-[11px] text-[#6B7280] flex items-start gap-1.5">
                      <ShieldCheck className="w-3.5 h-3.5 text-[#4B5563] shrink-0 mt-0.5" />
                      <span>
                        Preview checkout: no external payment processor is connected and no real card is collected or charged. Saving records your plan preference and lets you download a quote.
                      </span>
                    </p>
                  </div>
                </div>

                {/* Right: Live Summary & Promo */}
                <div className="lg:col-span-5 bg-[#F6F7F9] p-6 flex flex-col justify-between gap-6">
                  <div className="space-y-5">
                    <h3 className="text-sm font-semibold text-[#111318]">Order summary</h3>

                    {/* Promo code */}
                    <div className="space-y-1.5">
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={promoInput}
                          onChange={(e) => setPromoInput(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') handleApplyPromo();
                          }}
                          placeholder="Promo code (e.g. YC20)"
                          aria-label="Promo code"
                          className="flex-1 h-9 px-3 rounded-lg border border-[#D1D5DB] bg-white text-xs font-mono uppercase text-[#111318] focus:border-[#F26522] focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={handleApplyPromo}
                          className="h-9 px-3.5 rounded-lg border border-[#D1D5DB] bg-white hover:bg-[#ECEEF2] text-xs font-medium text-[#111318]"
                        >
                          Apply
                        </button>
                      </div>
                      {quote.promoApplied && (
                        <div className="text-[11px] text-emerald-700 font-medium">
                          {quote.promoApplied.label} applied.
                        </div>
                      )}
                      {quote.promoError && (
                        <div className="text-[11px] text-red-700">{quote.promoError}</div>
                      )}
                    </div>

                    {/* Line items */}
                    <div className="divide-y divide-[#E5E7EB] border-y border-[#E5E7EB] text-xs">
                      <div className="py-3 flex justify-between gap-2">
                        <span className="text-[#4B5563]">
                          {quote.planName} ({quote.periodLabel})
                        </span>
                        <span className="font-mono tabular-nums font-medium text-[#111318]">
                          {quote.isCustom
                            ? 'Custom'
                            : `$${(quote.baseMonthlyUsd * (cycle === 'annual' ? 12 : 1)).toLocaleString('en-US')}`}
                        </span>
                      </div>
                      {quote.extraSeats > 0 && (
                        <div className="py-3 flex justify-between gap-2">
                          <span className="text-[#4B5563]">
                            {quote.extraSeats} extra {quote.extraSeats === 1 ? 'seat' : 'seats'}
                          </span>
                          <span className="font-mono tabular-nums font-medium text-[#111318]">
                            ${(quote.extraSeatsMonthlyUsd * (cycle === 'annual' ? 12 : 1)).toLocaleString('en-US')}
                          </span>
                        </div>
                      )}
                      {quote.annualSavingsUsd > 0 && (
                        <div className="py-3 flex justify-between gap-2 text-emerald-700">
                          <span>Annual savings (20%)</span>
                          <span className="font-mono tabular-nums font-medium">
                            -${quote.annualSavingsUsd.toLocaleString('en-US')}
                          </span>
                        </div>
                      )}
                      {quote.promoApplied && (
                        <div className="py-3 flex justify-between gap-2 text-emerald-700">
                          <span>Promo {quote.promoApplied.code}</span>
                          <span className="font-mono tabular-nums font-medium">
                            -${quote.promoApplied.amountUsd.toLocaleString('en-US')}
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="flex items-end justify-between gap-2">
                      <div>
                        <div className="text-xs text-[#6B7280]">Estimated total</div>
                        {!quote.isCustom && cycle === 'annual' && (
                          <div className="text-[11px] font-mono tabular-nums text-[#6B7280]">
                            ${quote.effectiveMonthlyUsd.toFixed(0)}/mo effective
                          </div>
                        )}
                      </div>
                      <div className="text-3xl font-semibold font-mono tabular-nums text-[#111318]">
                        {quote.isCustom ? 'Custom' : `$${quote.totalDueUsd.toLocaleString('en-US')}`}
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    {formError && (
                      <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                        {formError}
                      </div>
                    )}
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => void handleSubmit()}
                      className="w-full h-11 rounded-lg bg-[#F26522] hover:bg-[#DC5416] disabled:opacity-50 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
                    >
                      {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                      {quote.isCustom
                        ? 'Activate Enterprise (Preview)'
                        : `Activate ${quote.planName} (Preview)`}
                    </button>
                    <button
                      type="button"
                      onClick={handleDownloadQuote}
                      className="w-full h-9 rounded-lg border border-[#D1D5DB] bg-white hover:bg-[#ECEEF2] text-xs font-medium text-[#111318] inline-flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Download Quote (HTML)
                    </button>
                    {currentTier !== 'free' && onRevertToFree && (
                      <button
                        type="button"
                        onClick={() => {
                          onRevertToFree();
                          onClose();
                        }}
                        className="w-full pt-1 text-[11px] font-medium text-[#6B7280] hover:text-[#111318] underline underline-offset-2"
                      >
                        Revert to Free Preview
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
