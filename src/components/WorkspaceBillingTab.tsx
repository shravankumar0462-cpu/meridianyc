import { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  ArrowUpRight,
  Trash2,
  UserPlus,
  Loader2,
  Receipt,
} from 'lucide-react';
import { motion } from 'framer-motion';
import {
  PLAN_CAPS,
  SAAS_PLANS,
  computeCheckoutQuote,
  computePipelineFunnel,
  buildInvoiceQuoteHtml,
  type BillingCycle,
  type DemoRequestInput,
  type PlanTierId,
} from '../utils/saas';
import {
  buildOrderReceiptHtml,
  formatOrderDate,
  loadBillingOrders,
  type BillingOrderRecord,
} from '../utils/orders';
import { useCelebration } from './ParticleField';
import { EASE_FLUID } from './MotionPrimitives';
import type {
  StoredDeal,
  StoredWorkspaceSettings,
} from '../lib/firebase';

interface Props {
  settings: StoredWorkspaceSettings;
  userEmail?: string | null;
  deals: StoredDeal[];
  formsCount: number;
  automationsCount: number;
  activityCount: number;
  demoRequests: DemoRequestInput[];
  onOpenCheckout: (plan: PlanTierId, cycle: BillingCycle, seats: number) => void;
  onConvertLeadToDeal: (lead: DemoRequestInput) => Promise<void>;
  onDismissLead: (leadId: string) => void;
}

export function WorkspaceBillingTab({
  settings,
  userEmail,
  deals,
  formsCount,
  automationsCount,
  activityCount,
  demoRequests,
  onOpenCheckout,
  onConvertLeadToDeal,
  onDismissLead,
}: Props) {
  const { burst } = useCelebration();
  const [copiedInvite, setCopiedInvite] = useState(false);
  const [convertingId, setConvertingId] = useState<string | null>(null);
  const [orders, setOrders] = useState<BillingOrderRecord[]>(() => loadBillingOrders());

  useEffect(() => {
    setOrders(loadBillingOrders());
  }, [settings]);

  const isFree = settings.planTier === 'free';
  const plan =
    isFree
      ? SAAS_PLANS[0]
      : SAAS_PLANS.find((p) => p.id === settings.planTier) ?? SAAS_PLANS[0];
  const caps = PLAN_CAPS[plan.id];
  const currentQuote = computeCheckoutQuote({
    planId: plan.id,
    cycle: settings.billingCycle,
    seats: settings.seatCount,
  });
  const funnel = computePipelineFunnel(deals);

  const inviteUrl = `${window.location.origin}/?ref=${encodeURIComponent(
    settings.orgSlug || 'meridian-org'
  )}`;

  const handleCopyInvite = async () => {
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setCopiedInvite(true);
      burst({ count: 16 });
      window.setTimeout(() => setCopiedInvite(false), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  const handleDownloadQuote = () => {
    const html = buildInvoiceQuoteHtml(currentQuote, {
      orgName: settings.orgName,
      email: userEmail ?? undefined,
      paymentMethod: 'Saved Workspace Plan',
    });
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `meridian-${settings.orgSlug || 'workspace'}-quote.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadOrderReceipt = (order: BillingOrderRecord) => {
    const html = buildOrderReceiptHtml(order);
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `meridian-receipt-${order.orderRef}.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const usageMeters = [
    {
      label: 'Configured seats',
      used: settings.seatCount,
      limit: caps.seatsIncluded,
      hint: `${caps.seatsIncluded === 5000 ? 'Enterprise cap' : `${caps.seatsIncluded} included`}`,
    },
    {
      label: 'Workflow rules',
      used: automationsCount,
      limit: caps.automationsMax,
      hint: caps.automationsMax === null ? 'Unlimited' : `${caps.automationsMax} max`,
    },
    {
      label: 'Linked Google Forms',
      used: formsCount,
      limit: caps.formsMax,
      hint: caps.formsMax === null ? 'Unlimited' : `${caps.formsMax} max`,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Row 1: Active Plan Summary & Usage Meters */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-5 rounded-xl border border-[#DCE2DC] bg-white p-6 flex flex-col justify-between gap-5 card-lift">
          <div className="space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-xs font-medium text-[#24786A] capitalize">
                  {isFree ? 'Free preview · Billing not connected' : `Saved plan blueprint · ${settings.billingCycle} (No charge)`}
                </div>
                <h2 className="text-2xl font-semibold text-[#172321] mt-0.5">
                  {isFree ? 'Free Tier' : `Meridian ${plan.name}`}
                </h2>
              </div>
              <div className="text-right font-mono tabular-nums">
                <div className="text-2xl font-semibold text-[#172321]">
                  {isFree
                    ? '$0'
                    : currentQuote.isCustom
                    ? 'Custom'
                    : `$${currentQuote.effectiveMonthlyUsd.toFixed(0)}`}
                </div>
                <div className="text-[11px] text-[#68736F]">
                  {isFree ? 'upgrade anytime' : currentQuote.isCustom ? 'annual contract' : '/mo effective'}
                </div>
              </div>
            </div>
            <p className="text-xs text-[#43504C] leading-relaxed">
              {plan.audience}. {settings.seatCount}{' '}
              {settings.seatCount === 1 ? 'seat' : 'seats'} configured for{' '}
              <span className="font-medium text-[#172321]">{settings.orgName}</span>.
            </p>
            <div className="grid grid-cols-2 gap-3 pt-2 text-xs">
              <div className="rounded-lg bg-[#F2F3ED] border border-[#DCE2DC] p-3">
                <div className="text-[#68736F]">CRM deals logged</div>
                <div className="text-lg font-semibold font-mono tabular-nums text-[#172321] mt-0.5">
                  {deals.length}
                </div>
              </div>
              <div className="rounded-lg bg-[#F2F3ED] border border-[#DCE2DC] p-3">
                <div className="text-[#68736F]">Activity records</div>
                <div className="text-lg font-semibold font-mono tabular-nums text-[#172321] mt-0.5">
                  {activityCount}
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-2 pt-2">
            <button
              type="button"
              onClick={() =>
                onOpenCheckout(
                  isFree ? 'starter' : (settings.planTier as PlanTierId),
                  settings.billingCycle,
                  settings.seatCount
                )
              }
              className="btn-shimmer w-full h-10 rounded-lg bg-[#24786A] hover:bg-[#1C6055] text-white text-xs font-semibold transition-colors"
            >
              {isFree ? 'Configure Demo Plan Quote' : 'Adjust Plan Blueprint or Seats'}
            </button>
            <button
              type="button"
              onClick={handleDownloadQuote}
              className="w-full h-9 rounded-lg border border-[#C6CFC7] bg-white hover:bg-[#EAECE5] text-xs font-medium text-[#172321] inline-flex items-center justify-center gap-1.5 transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              Download Current Quote (HTML)
            </button>
            <p className="text-[11px] text-[#68736F]">
              No live payment processor is connected. Ready for the owner to wire Stripe via <span className="font-mono">STRIPE_SECRET_KEY</span>.
            </p>
          </div>
        </div>

        <div className="lg:col-span-7 rounded-xl border border-[#DCE2DC] bg-white p-6 flex flex-col justify-between gap-6 card-lift">
          <div>
            <h2 className="text-base font-semibold text-[#172321]">Plan usage</h2>
            <p className="text-xs text-[#68736F] mt-0.5">
              Measured directly from your live workspace records.
            </p>
          </div>

          <div className="space-y-5 flex-1 flex flex-col justify-center">
            {usageMeters.map((m, idx) => {
              const pct =
                m.limit === null ? Math.min(100, m.used * 12) : Math.min(100, (m.used / m.limit) * 100);
              const over = m.limit !== null && m.used > m.limit;
              return (
                <div key={m.label} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[#172321]">{m.label}</span>
                    <span
                      className={`font-mono tabular-nums ${
                        over ? 'text-amber-800 font-semibold' : 'text-[#43504C]'
                      }`}
                    >
                      {m.used} / {m.limit === null ? '∞' : m.limit} · {m.hint}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-[#E4E7DF] overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.max(m.used > 0 ? 4 : 0, pct)}%` }}
                      transition={{ duration: 0.6, delay: idx * 0.08, ease: EASE_FLUID }}
                      className={`h-full rounded-full ${
                        over ? 'bg-amber-600' : 'bg-[#24786A]'
                      }`}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Shareable Invite Link */}
          <div className="border-t border-[#DCE2DC] pt-5 space-y-2">
            <div className="text-xs font-semibold text-[#172321]">Shareable invite link</div>
            <div className="flex gap-2">
              <input
                type="text"
                readOnly
                value={inviteUrl}
                aria-label="Shareable workspace invite link"
                className="flex-1 h-9 px-3 rounded-lg border border-[#C6CFC7] bg-[#F2F3ED] text-xs font-mono text-[#364440]"
              />
              <button
                type="button"
                onClick={() => void handleCopyInvite()}
                className="h-9 px-3.5 rounded-lg border border-[#C6CFC7] bg-white hover:bg-[#EAECE5] text-xs font-medium text-[#172321] inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
              >
                {copiedInvite ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedInvite ? 'Copied' : 'Copy Link'}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Row 2: Orders & Receipts History */}
      <div className="rounded-xl border border-[#DCE2DC] bg-white p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Receipt className="w-4 h-4 text-[#24786A]" />
            <div>
              <h2 className="text-base font-semibold text-[#172321]">
                Saved quotes &amp; tier changes ({orders.length})
              </h2>
              <p className="text-xs text-[#68736F] mt-0.5">
                Internal demo quote references and downloadable HTML summaries — no real payments collected.
              </p>
            </div>
          </div>
          {orders.length > 0 && (
            <button
              type="button"
              onClick={() =>
                onOpenCheckout(
                  isFree ? 'growth' : (settings.planTier as PlanTierId),
                  settings.billingCycle,
                  settings.seatCount
                )
              }
              className="text-xs font-medium text-[#24786A] hover:text-[#1C6055] inline-flex items-center gap-1 self-start sm:self-auto"
            >
              New quote
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {orders.length === 0 ? (
          <div className="py-8 text-center space-y-2 border border-dashed border-[#C6CFC7] rounded-xl bg-[#F2F3ED] px-4">
            <Receipt className="w-5 h-5 text-[#68736F] mx-auto" />
            <div className="text-xs font-medium text-[#364440]">No saved quotes yet</div>
            <p className="text-[11px] text-[#68736F] max-w-md mx-auto">
              Use the 3-step plan configurator to generate a demo quote reference and downloadable HTML summary.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs min-w-[680px]">
              <thead>
                <tr className="border-b border-[#DCE2DC] text-[11px] text-[#68736F]">
                  <th className="py-2.5 pr-4 font-medium">Quote ID</th>
                  <th className="py-2.5 pr-4 font-medium">Date</th>
                  <th className="py-2.5 pr-4 font-medium">Plan &amp; Seats</th>
                  <th className="py-2.5 pr-4 font-medium">Status</th>
                  <th className="py-2.5 pr-4 font-medium">Method</th>
                  <th className="py-2.5 pr-4 font-medium text-right">Est. Total</th>
                  <th className="py-2.5 pl-4 font-medium text-right">Quote</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EAECE5]">
                {orders.map((order) => (
                  <tr key={order.orderRef} className="hover:bg-[#F2F3ED]/80 transition-colors">
                    <td className="py-3 pr-4 font-mono font-semibold text-[#172321]">
                      {order.orderRef}
                    </td>
                    <td className="py-3 pr-4 text-[#43504C]">
                      {formatOrderDate(order.createdAt)}
                    </td>
                    <td className="py-3 pr-4 text-[#172321]">
                      <span className="font-medium capitalize">{order.planName}</span>
                      <span className="text-[#68736F] font-mono ml-1.5">
                        {order.seatCount} {order.seatCount === 1 ? 'seat' : 'seats'} · {order.billingCycle}
                      </span>
                    </td>
                    <td className="py-3 pr-4">
                      <span className="inline-flex items-center rounded border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[11px] font-mono font-medium text-amber-800">
                        {order.status === 'Active' ? 'Demo Quote' : order.status}
                      </span>
                    </td>
                    <td className="py-3 pr-4 text-[#43504C]">
                      {order.paymentMethod}
                      {order.promoCode ? (
                        <span className="ml-1 font-mono text-[11px] text-[#68736F]">
                          ({order.promoCode})
                        </span>
                      ) : null}
                    </td>
                    <td className="py-3 pr-4 font-mono tabular-nums font-semibold text-right text-[#172321]">
                      {order.isCustom
                        ? 'Custom'
                        : `$${order.totalDueUsd.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
                    </td>
                    <td className="py-3 pl-4 text-right">
                      <button
                        type="button"
                        onClick={() => handleDownloadOrderReceipt(order)}
                        className="h-7 px-2.5 rounded-md border border-[#C6CFC7] bg-white hover:bg-[#EAECE5] text-[11px] font-medium text-[#172321] inline-flex items-center gap-1 transition-colors"
                      >
                        <Download className="w-3 h-3" />
                        HTML
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Row 3: Live CRM Funnel & Inbound Demo Requests */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-6 rounded-xl border border-[#DCE2DC] bg-white p-6 space-y-5 card-lift">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-[#172321]">Pipeline conversion funnel</h2>
              <p className="text-xs text-[#68736F] mt-0.5">
                Stage-weighted forecast from your CRM deals.
              </p>
            </div>
            <div className="text-right">
              <div className="text-[11px] text-[#68736F]">Close rate</div>
              <div className="text-lg font-semibold font-mono tabular-nums text-[#24786A]">
                {funnel.closeRatePct.toFixed(1)}%
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 text-xs">
            <div className="rounded-lg bg-[#F2F3ED] border border-[#DCE2DC] p-3">
              <div className="text-[#68736F]">Total</div>
              <div className="text-base font-semibold font-mono tabular-nums text-[#172321] mt-0.5">
                ${funnel.totalValueMillions.toLocaleString('en-US')}M
              </div>
            </div>
            <div className="rounded-lg bg-[#F2F3ED] border border-[#DCE2DC] p-3">
              <div className="text-[#68736F]">Weighted</div>
              <div className="text-base font-semibold font-mono tabular-nums text-[#172321] mt-0.5">
                ${funnel.weightedValueMillions.toLocaleString('en-US')}M
              </div>
            </div>
            <div className="rounded-lg bg-[#F2F3ED] border border-[#DCE2DC] p-3">
              <div className="text-[#68736F]">Closed</div>
              <div className="text-base font-semibold font-mono tabular-nums text-emerald-700 mt-0.5">
                ${funnel.closedValueMillions.toLocaleString('en-US')}M
              </div>
            </div>
          </div>

          <div className="space-y-3.5">
            {funnel.stages.map((st, idx) => (
              <div key={st.stage} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-[#172321]">
                    {st.label}{' '}
                    <span className="text-[#68736F] font-normal">({st.count})</span>
                  </span>
                  <span className="font-mono tabular-nums text-[#364440]">
                    ${st.valueMillions.toLocaleString('en-US')}M · {st.shareOfPipelinePct.toFixed(1)}%
                  </span>
                </div>
                <div className="h-2 rounded-full bg-[#E4E7DF] overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${Math.max(st.count > 0 ? 3 : 0, st.shareOfPipelinePct)}%` }}
                    transition={{ duration: 0.65, delay: idx * 0.08, ease: EASE_FLUID }}
                    className={`h-full rounded-full ${
                      st.stage === 'closed'
                        ? 'bg-emerald-600'
                        : st.stage === 'negotiation'
                        ? 'bg-[#24786A]'
                        : st.stage === 'diligence'
                        ? 'bg-[#172321]'
                        : 'bg-[#9CA3AF]'
                    }`}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-6 rounded-xl border border-[#DCE2DC] bg-white p-6 space-y-4 card-lift">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-[#172321]">
                Onboarding requests ({demoRequests.length})
              </h2>
              <p className="text-xs text-[#68736F] mt-0.5">
                Leads captured from your landing page form — convert to CRM deals in one click.
              </p>
            </div>
          </div>

          {demoRequests.length === 0 ? (
            <div className="py-10 text-center space-y-2 border border-dashed border-[#C6CFC7] rounded-xl bg-[#F2F3ED] px-4">
              <UserPlus className="w-5 h-5 text-[#68736F] mx-auto" />
              <div className="text-xs font-medium text-[#364440]">No pending requests yet</div>
              <p className="text-[11px] text-[#68736F]">
                Submit the &ldquo;Request team onboarding&rdquo; form on the Overview page to test lead-to-CRM conversion.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#EAECE5]">
              {demoRequests.map((lead) => {
                const busy = convertingId === lead.id;
                return (
                  <div key={lead.id} className="py-4 space-y-2">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-[#172321] truncate">
                          {lead.company}
                        </div>
                        <div className="text-xs text-[#43504C] truncate">
                          {lead.fullName} · {lead.workEmail}
                        </div>
                        <div className="text-[11px] text-[#68736F] mt-0.5">
                          Team {lead.teamSize} · {lead.useCase}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => {
                            setConvertingId(lead.id);
                            void onConvertLeadToDeal(lead)
                              .then(() => burst({ count: 24 }))
                              .finally(() => setConvertingId(null));
                          }}
                          className="btn-shimmer h-8 px-3 rounded-lg bg-[#24786A] hover:bg-[#1C6055] disabled:opacity-50 text-white text-[11px] font-semibold inline-flex items-center gap-1 whitespace-nowrap"
                        >
                          {busy ? (
                            <Loader2 className="w-3 h-3 animate-spin" />
                          ) : (
                            <ArrowUpRight className="w-3 h-3" />
                          )}
                          Add to CRM
                        </button>
                        <button
                          type="button"
                          aria-label={`Dismiss request from ${lead.company}`}
                          onClick={() => onDismissLead(lead.id)}
                          className="p-1.5 rounded-lg border border-[#DCE2DC] text-[#68736F] hover:text-red-700 hover:bg-red-50 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
