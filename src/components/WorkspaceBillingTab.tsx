import { useState } from 'react';
import {
  Check,
  Copy,
  Download,
  ArrowUpRight,
  Trash2,
  UserPlus,
  Loader2,
} from 'lucide-react';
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
  const [copiedInvite, setCopiedInvite] = useState(false);
  const [convertingId, setConvertingId] = useState<string | null>(null);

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
        <div className="lg:col-span-5 rounded-xl border border-[#E5E7EB] bg-white p-6 flex flex-col justify-between gap-5">
          <div className="space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-xs font-medium text-[#F26522] capitalize">
                  {isFree ? 'Free preview · limited access' : `${settings.billingCycle} billing preference`}
                </div>
                <h2 className="text-2xl font-semibold text-[#111318] mt-0.5">
                  {isFree ? 'Free Preview' : `Meridian ${plan.name}`}
                </h2>
              </div>
              <div className="text-right font-mono tabular-nums">
                <div className="text-2xl font-semibold text-[#111318]">
                  {isFree
                    ? '$0'
                    : currentQuote.isCustom
                    ? 'Custom'
                    : `$${currentQuote.effectiveMonthlyUsd.toFixed(0)}`}
                </div>
                <div className="text-[11px] text-[#6B7280]">
                  {isFree ? 'upgrade anytime' : currentQuote.isCustom ? 'annual contract' : '/mo effective'}
                </div>
              </div>
            </div>
            <p className="text-xs text-[#4B5563] leading-relaxed">
              {plan.audience}. {settings.seatCount}{' '}
              {settings.seatCount === 1 ? 'seat' : 'seats'} configured for{' '}
              <span className="font-medium text-[#111318]">{settings.orgName}</span>.
            </p>
            <div className="grid grid-cols-2 gap-3 pt-2 text-xs">
              <div className="rounded-lg bg-[#F9FAFB] border border-[#E5E7EB] p-3">
                <div className="text-[#6B7280]">CRM deals logged</div>
                <div className="text-lg font-semibold font-mono tabular-nums text-[#111318] mt-0.5">
                  {deals.length}
                </div>
              </div>
              <div className="rounded-lg bg-[#F9FAFB] border border-[#E5E7EB] p-3">
                <div className="text-[#6B7280]">Activity records</div>
                <div className="text-lg font-semibold font-mono tabular-nums text-[#111318] mt-0.5">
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
              className="w-full h-10 rounded-lg bg-[#F26522] hover:bg-[#DC5416] text-white text-xs font-semibold transition-colors"
            >
              {isFree ? 'Activate Starter or Growth' : 'Change Plan or Adjust Seats'}
            </button>
            <button
              type="button"
              onClick={handleDownloadQuote}
              className="w-full h-9 rounded-lg border border-[#D1D5DB] bg-white hover:bg-[#F3F4F6] text-xs font-medium text-[#111318] inline-flex items-center justify-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              Download Current Quote (HTML)
            </button>
            <p className="text-[11px] text-[#6B7280]">
              Preview billing only — no external card processor is connected.
            </p>
          </div>
        </div>

        <div className="lg:col-span-7 rounded-xl border border-[#E5E7EB] bg-white p-6 flex flex-col justify-between gap-6">
          <div>
            <h2 className="text-base font-semibold text-[#111318]">Plan usage</h2>
            <p className="text-xs text-[#6B7280] mt-0.5">
              Measured directly from your live workspace records.
            </p>
          </div>

          <div className="space-y-5 flex-1 flex flex-col justify-center">
            {usageMeters.map((m) => {
              const pct =
                m.limit === null ? Math.min(100, m.used * 12) : Math.min(100, (m.used / m.limit) * 100);
              const over = m.limit !== null && m.used > m.limit;
              return (
                <div key={m.label} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[#111318]">{m.label}</span>
                    <span
                      className={`font-mono tabular-nums ${
                        over ? 'text-amber-800 font-semibold' : 'text-[#4B5563]'
                      }`}
                    >
                      {m.used} / {m.limit === null ? '∞' : m.limit} · {m.hint}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-[#ECEEF2] overflow-hidden">
                    <div
                      style={{ width: `${Math.max(m.used > 0 ? 4 : 0, pct)}%` }}
                      className={`h-full rounded-full transition-all ${
                        over ? 'bg-amber-600' : 'bg-[#F26522]'
                      }`}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Shareable Invite Link */}
          <div className="border-t border-[#E5E7EB] pt-5 space-y-2">
            <div className="text-xs font-semibold text-[#111318]">Shareable invite link</div>
            <div className="flex gap-2">
              <input
                type="text"
                readOnly
                value={inviteUrl}
                aria-label="Shareable workspace invite link"
                className="flex-1 h-9 px-3 rounded-lg border border-[#D1D5DB] bg-[#F9FAFB] text-xs font-mono text-[#374151]"
              />
              <button
                type="button"
                onClick={() => void handleCopyInvite()}
                className="h-9 px-3.5 rounded-lg border border-[#D1D5DB] bg-white hover:bg-[#F3F4F6] text-xs font-medium text-[#111318] inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                {copiedInvite ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedInvite ? 'Copied' : 'Copy Link'}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Row 2: Live CRM Funnel & Inbound Demo Requests */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-6 rounded-xl border border-[#E5E7EB] bg-white p-6 space-y-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-[#111318]">Pipeline conversion funnel</h2>
              <p className="text-xs text-[#6B7280] mt-0.5">
                Stage-weighted forecast from your CRM deals.
              </p>
            </div>
            <div className="text-right">
              <div className="text-[11px] text-[#6B7280]">Close rate</div>
              <div className="text-lg font-semibold font-mono tabular-nums text-[#F26522]">
                {funnel.closeRatePct.toFixed(1)}%
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 text-xs">
            <div className="rounded-lg bg-[#F9FAFB] border border-[#E5E7EB] p-3">
              <div className="text-[#6B7280]">Total</div>
              <div className="text-base font-semibold font-mono tabular-nums text-[#111318] mt-0.5">
                ${funnel.totalValueMillions.toLocaleString('en-US')}M
              </div>
            </div>
            <div className="rounded-lg bg-[#F9FAFB] border border-[#E5E7EB] p-3">
              <div className="text-[#6B7280]">Weighted</div>
              <div className="text-base font-semibold font-mono tabular-nums text-[#111318] mt-0.5">
                ${funnel.weightedValueMillions.toLocaleString('en-US')}M
              </div>
            </div>
            <div className="rounded-lg bg-[#F9FAFB] border border-[#E5E7EB] p-3">
              <div className="text-[#6B7280]">Closed</div>
              <div className="text-base font-semibold font-mono tabular-nums text-emerald-700 mt-0.5">
                ${funnel.closedValueMillions.toLocaleString('en-US')}M
              </div>
            </div>
          </div>

          <div className="space-y-3.5">
            {funnel.stages.map((st) => (
              <div key={st.stage} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-[#111318]">
                    {st.label}{' '}
                    <span className="text-[#6B7280] font-normal">({st.count})</span>
                  </span>
                  <span className="font-mono tabular-nums text-[#374151]">
                    ${st.valueMillions.toLocaleString('en-US')}M · {st.shareOfPipelinePct.toFixed(1)}%
                  </span>
                </div>
                <div className="h-2 rounded-full bg-[#ECEEF2] overflow-hidden">
                  <div
                    style={{ width: `${Math.max(st.count > 0 ? 3 : 0, st.shareOfPipelinePct)}%` }}
                    className={`h-full rounded-full ${
                      st.stage === 'closed'
                        ? 'bg-emerald-600'
                        : st.stage === 'negotiation'
                        ? 'bg-[#F26522]'
                        : st.stage === 'diligence'
                        ? 'bg-[#111318]'
                        : 'bg-[#9CA3AF]'
                    }`}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-6 rounded-xl border border-[#E5E7EB] bg-white p-6 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-[#111318]">
                Onboarding requests ({demoRequests.length})
              </h2>
              <p className="text-xs text-[#6B7280] mt-0.5">
                Leads captured from your landing page form — convert to CRM deals in one click.
              </p>
            </div>
          </div>

          {demoRequests.length === 0 ? (
            <div className="py-10 text-center space-y-2 border border-dashed border-[#D1D5DB] rounded-xl bg-[#F9FAFB] px-4">
              <UserPlus className="w-5 h-5 text-[#9CA3AF] mx-auto" />
              <div className="text-xs font-medium text-[#374151]">No pending requests yet</div>
              <p className="text-[11px] text-[#6B7280]">
                Submit the "Request team onboarding" form on the Overview page to test lead-to-CRM conversion.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#F0F1F4]">
              {demoRequests.map((lead) => {
                const busy = convertingId === lead.id;
                return (
                  <div key={lead.id} className="py-4 space-y-2">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-[#111318] truncate">
                          {lead.company}
                        </div>
                        <div className="text-xs text-[#4B5563] truncate">
                          {lead.fullName} · {lead.workEmail}
                        </div>
                        <div className="text-[11px] text-[#6B7280] mt-0.5">
                          Team {lead.teamSize} · {lead.useCase}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => {
                            setConvertingId(lead.id);
                            void onConvertLeadToDeal(lead).finally(() => setConvertingId(null));
                          }}
                          className="h-8 px-3 rounded-lg bg-[#F26522] hover:bg-[#DC5416] disabled:opacity-50 text-white text-[11px] font-semibold inline-flex items-center gap-1 whitespace-nowrap"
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
                          className="p-1.5 rounded-lg border border-[#E5E7EB] text-[#6B7280] hover:text-red-700 hover:bg-red-50"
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
