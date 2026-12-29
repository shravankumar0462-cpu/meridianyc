import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Check,
  Copy,
  Download,
  Minus,
  Plus,
  Building2,
  CreditCard,
  FileText,
  Landmark,
  ShieldCheck,
  Loader2,
  ArrowLeft,
  ArrowRight,
  Receipt,
} from 'lucide-react';
import {
  SAAS_PLANS,
  PLAN_CAPS,
  computeCheckoutQuote,
  buildInvoiceQuoteHtml,
  type BillingCycle,
  type PlanTierId,
} from '../utils/saas';
import {
  buildOrderReceiptHtml,
  generateOrderReference,
  saveBillingOrder,
  type BillingOrderRecord,
} from '../utils/orders';
import type { SubscriptionTier } from '../utils/entitlements';
import { AnimatedMetric, EASE_FLUID } from './MotionPrimitives';
import { useCelebration } from './ParticleField';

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
    orderRef?: string;
  }) => Promise<void>;
  onRevertToFree?: () => void;
  onSignIn?: () => Promise<void>;
}

const PAYMENT_METHODS = [
  { id: 'Card', label: 'Card (Quote)', icon: CreditCard, hint: 'Future Stripe integration' },
  { id: 'ACH / Wire', label: 'ACH / Wire', icon: Landmark, hint: 'Annual bank transfer quote' },
  { id: 'PO Invoice', label: 'PO Invoice', icon: FileText, hint: 'Net-30 quote template' },
] as const;

type CheckoutStep = 'configure' | 'details' | 'receipt';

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
  const { burst } = useCelebration();
  const [step, setStep] = useState<CheckoutStep>('configure');
  const [planId, setPlanId] = useState<PlanTierId>(initialPlan);
  const [cycle, setCycle] = useState<BillingCycle>(initialCycle);
  const [seats, setSeats] = useState<number>(initialSeats);
  const [promoInput, setPromoInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<string>('Card');
  const [orgName, setOrgName] = useState(orgNameDefault);
  const [workEmail, setWorkEmail] = useState(userEmail ?? '');
  const [poNumber, setPoNumber] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [orderRecord, setOrderRecord] = useState<BillingOrderRecord | null>(null);
  const [copiedRef, setCopiedRef] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setStep('configure');
    setPlanId(initialPlan);
    setCycle(initialCycle);
    setSeats(Math.max(1, initialSeats));
    setOrgName(orgNameDefault || 'Meridian Workspace');
    setWorkEmail(userEmail ?? '');
    setPoNumber('');
    setOrderRecord(null);
    setCopiedRef(false);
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
    const html = orderRecord
      ? buildOrderReceiptHtml(orderRecord)
      : buildInvoiceQuoteHtml(quote, {
          orgName: orgName || 'Meridian Customer',
          email: workEmail || userEmail || undefined,
          paymentMethod,
        });
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = orderRecord
      ? `meridian-receipt-${orderRecord.orderRef}.html`
      : `meridian-quote-${quote.planId}-${quote.seats}seats.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCopyRef = async () => {
    if (!orderRecord) return;
    try {
      await navigator.clipboard.writeText(
        `Meridian Order ${orderRecord.orderRef} · ${orderRecord.planName} (${orderRecord.billingCycle}, ${orderRecord.seatCount} seats)`
      );
      setCopiedRef(true);
      window.setTimeout(() => setCopiedRef(false), 2000);
    } catch {
      // Ignore clipboard denial
    }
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
      const orderRef = generateOrderReference();
      const methodLabel =
        paymentMethod === 'PO Invoice' && poNumber.trim()
          ? `PO Invoice (${poNumber.trim()})`
          : paymentMethod;

      await onConfirmPlan({
        planTier: planId,
        billingCycle: cycle,
        seatCount: seats,
        orgName: orgName.trim(),
        workEmail: workEmail.trim(),
        paymentMethod: methodLabel,
        orderRef,
      });

      const saved: BillingOrderRecord = {
        orderRef,
        planTier: planId,
        planName: quote.planName,
        billingCycle: cycle,
        seatCount: seats,
        orgName: orgName.trim(),
        workEmail: workEmail.trim(),
        paymentMethod: methodLabel,
        promoCode: quote.promoApplied?.code,
        totalDueUsd: quote.totalDueUsd,
        isCustom: quote.isCustom,
        status: quote.isCustom ? 'Pending Quote' : 'Demo Quote',
        createdAt: new Date().toISOString(),
      };
      saveBillingOrder(saved);
      setOrderRecord(saved);
      setStep('receipt');
      burst({ count: 44, y: window.innerHeight * 0.42 });
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to save plan quote.');
    } finally {
      setSubmitting(false);
    }
  };

  const steps: Array<{ id: CheckoutStep; label: string }> = [
    { id: 'configure', label: '1. Plan & Seats' },
    { id: 'details', label: '2. Org & Quote' },
    { id: 'receipt', label: '3. Quote Summary' },
  ];

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-label="Configure Meridian plan and order"
          className="fixed inset-0 z-50 bg-[#0E1513]/55 flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 10 }}
            transition={{ duration: 0.2, ease: EASE_FLUID }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-2xl border border-[#DCE2DC] bg-white shadow-xl"
          >
            {/* Header with live step progress */}
            <div className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-4 border-b border-[#DCE2DC] bg-white px-6 py-4">
              <div>
                <h2 className="text-lg font-semibold text-[#172321]">
                  {step === 'receipt' ? 'Quote saved (No charge)' : 'Plan blueprint & quote configurator'}
                </h2>
                <div className="flex items-center gap-3 mt-1">
                  {steps.map((s) => {
                    const active = step === s.id;
                    const done =
                      (step === 'details' && s.id === 'configure') ||
                      (step === 'receipt' && s.id !== 'receipt');
                    return (
                      <span
                        key={s.id}
                        className={`inline-flex items-center gap-1 text-[11px] font-medium transition-colors ${
                          active
                            ? 'text-[#24786A]'
                            : done
                            ? 'text-emerald-700'
                            : 'text-[#68736F]'
                        }`}
                      >
                        {done && <Check className="w-3 h-3 shrink-0" aria-hidden="true" />}
                        <span>{done ? s.label.slice(3) : s.label}</span>
                      </span>
                    );
                  })}
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close plan configurator"
                className="p-2 rounded-lg text-[#68736F] hover:text-[#172321] hover:bg-[#EAECE5] transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <AnimatePresence mode="wait">
              {step === 'receipt' && orderRecord ? (
                <motion.div
                  key="receipt"
                  initial={{ opacity: 0, y: 12, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.28, ease: EASE_FLUID }}
                  className="relative p-8 sm:p-10 text-center space-y-6 overflow-hidden"
                >
                  <div className="relative space-y-5">
                    <motion.div
                      initial={{ scale: 0.5, rotate: -12 }}
                      animate={{ scale: 1, rotate: 0 }}
                      transition={{ type: 'spring', stiffness: 320, damping: 20 }}
                      className="mx-auto w-14 h-14 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center shadow-sm"
                    >
                      <Check className="w-7 h-7 text-emerald-700" />
                    </motion.div>

                    <div className="space-y-2 max-w-lg mx-auto">
                      <div className="inline-flex items-center gap-1.5 text-xs font-mono text-[#24786A]">
                        <Receipt className="w-3.5 h-3.5" />
                        <span>Quote {orderRecord.orderRef}</span>
                      </div>
                      <h3 className="text-2xl sm:text-3xl font-semibold text-[#172321]">
                        {orderRecord.planName} demo quote saved for {orderRecord.seatCount}{' '}
                        {orderRecord.seatCount === 1 ? 'seat' : 'seats'}
                      </h3>
                      <p className="text-sm text-[#43504C] leading-relaxed">
                        {isAuthenticated
                          ? `No charge was made. Saved to "${orderRecord.orgName}" and logged in your Workspace Billing & Growth quotes history.`
                          : `No charge was made. Saved locally for "${orderRecord.orgName}". Sign in with Google to sync workspace preferences across devices.`}
                      </p>
                    </div>

                    <div className="max-w-md mx-auto rounded-xl border border-[#DCE2DC] bg-[#F2F3ED] p-4 grid grid-cols-2 gap-3 text-left text-xs">
                      <div>
                        <div className="text-[#68736F]">Plan & cadence</div>
                        <div className="font-semibold text-[#172321] capitalize mt-0.5">
                          {orderRecord.planName} · {orderRecord.billingCycle}
                        </div>
                      </div>
                      <div>
                        <div className="text-[#68736F]">Payment method</div>
                        <div className="font-semibold text-[#172321] mt-0.5 truncate">
                          {orderRecord.paymentMethod}
                        </div>
                      </div>
                      <div>
                        <div className="text-[#68736F]">Total due</div>
                        <div className="font-mono font-semibold text-[#172321] tabular-nums mt-0.5">
                          {orderRecord.isCustom
                            ? 'Custom quote'
                            : `$${orderRecord.totalDueUsd.toLocaleString('en-US')}`}
                        </div>
                      </div>
                      <div>
                        <div className="text-[#68736F]">Status</div>
                        <div className="font-semibold text-emerald-700 mt-0.5">
                          {orderRecord.status}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                      <button
                        type="button"
                        onClick={handleDownloadQuote}
                        className="h-10 px-4 rounded-lg border border-[#C6CFC7] bg-white hover:bg-[#EAECE5] text-xs font-semibold text-[#172321] inline-flex items-center gap-2 transition-colors"
                      >
                        <Download className="w-3.5 h-3.5" />
                        Download Quote (HTML)
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleCopyRef()}
                        className="h-10 px-4 rounded-lg border border-[#C6CFC7] bg-white hover:bg-[#EAECE5] text-xs font-semibold text-[#172321] inline-flex items-center gap-2 transition-colors"
                      >
                        {copiedRef ? (
                          <Check className="w-3.5 h-3.5 text-emerald-700" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                        {copiedRef ? 'Copied Reference' : 'Copy Quote ID'}
                      </button>
                      {!isAuthenticated && onSignIn ? (
                        <button
                          type="button"
                          onClick={() => void onSignIn()}
                          className="btn-shimmer h-10 px-5 rounded-lg bg-[#24786A] hover:bg-[#1C6055] text-xs font-semibold text-white"
                        >
                          Sync with Google
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={onClose}
                          className="btn-shimmer h-10 px-6 rounded-lg bg-[#24786A] hover:bg-[#1C6055] text-xs font-semibold text-white"
                        >
                          Continue to Workspace
                        </button>
                      )}
                    </div>
                  </div>
                </motion.div>
              ) : (
                <motion.div
                  key={step}
                  initial={{ opacity: 0, x: step === 'details' ? 14 : -14 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: step === 'details' ? -14 : 14 }}
                  transition={{ duration: 0.22, ease: EASE_FLUID }}
                  className="grid grid-cols-1 lg:grid-cols-12"
                >
                  {/* Left: Step Form */}
                  <div className="lg:col-span-7 p-6 space-y-6 border-b lg:border-b-0 lg:border-r border-[#DCE2DC]">
                    {step === 'configure' ? (
                      <>
                        <div className="space-y-3">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-[#172321]">
                              Select your plan
                            </span>
                            <div className="inline-flex items-center rounded-lg border border-[#DCE2DC] bg-[#F2F3ED] p-0.5">
                              {(['monthly', 'annual'] as const).map((c) => (
                                <button
                                  key={c}
                                  type="button"
                                  onClick={() => setCycle(c)}
                                  className={`relative px-3 py-1 rounded-md text-[11px] font-medium capitalize transition-colors ${
                                    cycle === c
                                      ? 'text-[#172321]'
                                      : 'text-[#43504C] hover:text-[#172321]'
                                  }`}
                                >
                                  {cycle === c && (
                                    <motion.span
                                      layoutId="checkout-cycle-pill"
                                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                                      className="absolute inset-0 rounded-md bg-white shadow-xs"
                                    />
                                  )}
                                  <span className="relative z-10">
                                    {c === 'annual' ? 'Annual (-20%)' : 'Monthly'}
                                  </span>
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
                                <motion.button
                                  key={plan.id}
                                  type="button"
                                  whileHover={{ y: -2 }}
                                  whileTap={{ scale: 0.98 }}
                                  onClick={() => setPlanId(plan.id)}
                                  className={`text-left rounded-xl border p-3.5 transition-colors ${
                                    active
                                      ? 'border-[#24786A] bg-[#EAF3F0] shadow-[0_6px_18px_rgba(36, 120, 106,0.12)]'
                                      : 'border-[#DCE2DC] bg-white hover:border-[#9CA3AF]'
                                  }`}
                                >
                                  <div className="flex items-center justify-between gap-1">
                                    <div className="text-sm font-semibold text-[#172321]">
                                      {plan.name}
                                    </div>
                                    {active && <Check className="w-3.5 h-3.5 text-[#24786A]" />}
                                  </div>
                                  <div className="font-mono text-xs tabular-nums text-[#364440] mt-1">
                                    {price}
                                  </div>
                                  <div className="text-[11px] text-[#68736F] mt-1">
                                    {PLAN_CAPS[plan.id].seatsIncluded === 5000
                                      ? 'Up to 5,000 seats'
                                      : `${PLAN_CAPS[plan.id].seatsIncluded} seats incl.`}
                                  </div>
                                </motion.button>
                              );
                            })}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-4 py-4 border-y border-[#DCE2DC]">
                          <div>
                            <div className="text-xs font-semibold text-[#172321]">Team seats</div>
                            <div className="text-[11px] text-[#68736F] mt-0.5">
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
                              className="w-9 h-9 rounded-lg border border-[#C6CFC7] bg-white hover:bg-[#EAECE5] flex items-center justify-center text-[#172321] transition-colors active:scale-95"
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
                              className="w-16 h-9 text-center rounded-lg border border-[#C6CFC7] bg-white text-sm font-mono tabular-nums text-[#172321]"
                            />
                            <button
                              type="button"
                              aria-label="Increase seats"
                              onClick={() => setSeats((s) => Math.min(5000, s + 1))}
                              className="w-9 h-9 rounded-lg border border-[#C6CFC7] bg-white hover:bg-[#EAECE5] flex items-center justify-center text-[#172321] transition-colors active:scale-95"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        <div className="space-y-2.5 text-xs text-[#43504C]">
                          <div className="font-semibold text-[#172321]">Included in {quote.planName}</div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {[
                              'Full expanding YC startup library',
                              'Weekly Monday drop dossiers',
                              'Arena steals, bids & shields',
                              'CSV, HTML & quote exports',
                            ].map((feat) => (
                              <div key={feat} className="flex items-center gap-2">
                                <Check className="w-3.5 h-3.5 text-[#24786A] shrink-0" />
                                <span>{feat}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="space-y-3">
                          <div className="text-xs font-semibold text-[#172321]">
                            Organization & billing contact
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <label className="block text-xs text-[#43504C]">
                              Organization name
                              <div className="relative mt-1">
                                <Building2 className="w-3.5 h-3.5 text-[#68736F] absolute left-3 top-1/2 -translate-y-1/2" />
                                <input
                                  type="text"
                                  value={orgName}
                                  onChange={(e) => setOrgName(e.target.value)}
                                  placeholder="Acme Labs"
                                  className="w-full h-10 pl-8 pr-3 rounded-lg border border-[#C6CFC7] bg-white text-xs text-[#172321] focus:border-[#24786A] focus:outline-none"
                                />
                              </div>
                            </label>
                            <label className="block text-xs text-[#43504C]">
                              Work email
                              <input
                                type="email"
                                value={workEmail}
                                onChange={(e) => setWorkEmail(e.target.value)}
                                placeholder="founder@company.com"
                                className="mt-1 w-full h-10 px-3 rounded-lg border border-[#C6CFC7] bg-white text-xs text-[#172321] focus:border-[#24786A] focus:outline-none"
                              />
                            </label>
                          </div>
                        </div>

                        <div className="space-y-2.5">
                          <div className="text-xs font-semibold text-[#172321]">
                            Payment method
                          </div>
                          <div className="grid grid-cols-3 gap-2">
                            {PAYMENT_METHODS.map(({ id, label, icon: Icon, hint }) => {
                              const selected = paymentMethod === id;
                              return (
                                <motion.button
                                  key={id}
                                  type="button"
                                  whileTap={{ scale: 0.98 }}
                                  onClick={() => setPaymentMethod(id)}
                                  className={`rounded-lg border px-3 py-3 text-left transition-colors ${
                                    selected
                                      ? 'border-[#24786A] bg-[#EAF3F0] text-[#172321]'
                                      : 'border-[#DCE2DC] bg-white text-[#43504C] hover:border-[#9CA3AF]'
                                  }`}
                                >
                                  <Icon className={`w-4 h-4 mb-1.5 ${selected ? 'text-[#24786A]' : ''}`} />
                                  <div className="text-xs font-semibold">{label}</div>
                                  <div className="text-[11px] text-[#68736F] mt-0.5 leading-tight hidden sm:block">
                                    {hint}
                                  </div>
                                </motion.button>
                              );
                            })}
                          </div>

                          {paymentMethod === 'PO Invoice' && (
                            <label className="block text-xs text-[#43504C] pt-1">
                              Purchase Order Number (optional)
                              <input
                                type="text"
                                value={poNumber}
                                onChange={(e) => setPoNumber(e.target.value)}
                                placeholder="PO-2026-0412"
                                className="mt-1 w-full h-9 px-3 rounded-lg border border-[#C6CFC7] bg-white text-xs font-mono text-[#172321] focus:border-[#24786A] focus:outline-none"
                              />
                            </label>
                          )}

                          <p className="text-[11px] text-[#68736F] flex items-start gap-1.5 pt-1">
                            <ShieldCheck className="w-3.5 h-3.5 text-[#43504C] shrink-0 mt-0.5" />
                            <span>
                              No live payment processor is connected in this release. Saving generates an internal demo quote reference only — no card details are collected or charged. Ready for the owner to wire Stripe (<span className="font-mono">STRIPE_SECRET_KEY</span>) server-side.
                            </span>
                          </p>
                        </div>
                      </>
                    )}
                  </div>

                  {/* Right: Live Morphing Order Summary */}
                  <div className="lg:col-span-5 bg-[#F2F3ED] p-6 flex flex-col justify-between gap-6">
                    <div className="space-y-5">
                      <h3 className="text-sm font-semibold text-[#172321]">Quote summary</h3>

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
                            className="flex-1 h-9 px-3 rounded-lg border border-[#C6CFC7] bg-white text-xs font-mono uppercase text-[#172321] focus:border-[#24786A] focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={handleApplyPromo}
                            className="h-9 px-3.5 rounded-lg border border-[#C6CFC7] bg-white hover:bg-[#E4E7DF] text-xs font-medium text-[#172321] transition-colors active:scale-95"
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

                      <div className="divide-y divide-[#DCE2DC] border-y border-[#DCE2DC] text-xs">
                        <div className="py-3 flex justify-between gap-2">
                          <span className="text-[#43504C]">
                            {quote.planName} ({quote.periodLabel})
                          </span>
                          <span className="font-mono tabular-nums font-medium text-[#172321]">
                            {quote.isCustom
                              ? 'Custom'
                              : `$${(quote.baseMonthlyUsd * (cycle === 'annual' ? 12 : 1)).toLocaleString('en-US')}`}
                          </span>
                        </div>
                        {quote.extraSeats > 0 && (
                          <div className="py-3 flex justify-between gap-2">
                            <span className="text-[#43504C]">
                              {quote.extraSeats} extra {quote.extraSeats === 1 ? 'seat' : 'seats'}
                            </span>
                            <span className="font-mono tabular-nums font-medium text-[#172321]">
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

                      <div className="space-y-1">
                        <div className="flex items-end justify-between gap-2">
                          <div>
                            <div className="text-xs text-[#68736F]">
                              Quoted total (no charge today)
                            </div>
                            {!quote.isCustom && cycle === 'annual' && (
                              <div className="text-[11px] font-mono tabular-nums text-[#68736F]">
                                <AnimatedMetric value={quote.effectiveMonthlyUsd} prefix="$" />/mo effective
                              </div>
                            )}
                          </div>
                          <div className="text-3xl font-semibold font-mono tabular-nums text-[#172321]">
                            {quote.isCustom ? (
                              'Custom'
                            ) : (
                              <AnimatedMetric value={quote.totalDueUsd} prefix="$" formatLocale />
                            )}
                          </div>
                        </div>
                        <p className="text-[11px] text-[#68736F]">
                          No auto-renewal · No trial conversion · Non-billing quote only
                        </p>
                      </div>
                    </div>

                    <div className="space-y-2.5">
                      {formError && (
                        <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                          {formError}
                        </div>
                      )}
                      {step === 'configure' ? (
                        <button
                          type="button"
                          onClick={() => {
                            setFormError(null);
                            setStep('details');
                          }}
                          className="btn-shimmer w-full h-11 rounded-lg bg-[#24786A] hover:bg-[#1C6055] text-white text-sm font-semibold inline-flex items-center justify-center gap-2"
                        >
                          Continue to Quote Details
                          <ArrowRight className="w-4 h-4" />
                        </button>
                      ) : (
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => setStep('configure')}
                            className="h-11 px-3.5 rounded-lg border border-[#C6CFC7] bg-white hover:bg-[#E4E7DF] text-[#172321] inline-flex items-center justify-center transition-colors"
                            aria-label="Back to plan selection"
                          >
                            <ArrowLeft className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            disabled={submitting}
                            onClick={() => void handleSubmit()}
                            className="btn-shimmer flex-1 h-11 rounded-lg bg-[#24786A] hover:bg-[#1C6055] disabled:opacity-50 text-white text-sm font-semibold inline-flex items-center justify-center gap-2"
                          >
                            {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                            {submitting
                              ? 'Saving Quote…'
                              : quote.isCustom
                              ? 'Save Custom Quote'
                              : 'Save Tier & Generate Quote'}
                          </button>
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={handleDownloadQuote}
                        className="w-full h-9 rounded-lg border border-[#C6CFC7] bg-white hover:bg-[#E4E7DF] text-xs font-medium text-[#172321] inline-flex items-center justify-center gap-1.5 transition-colors"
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
                          className="w-full pt-1 text-[11px] font-medium text-[#68736F] hover:text-[#172321] underline underline-offset-2"
                        >
                          Switch back to Free tier
                        </button>
                      )}
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
