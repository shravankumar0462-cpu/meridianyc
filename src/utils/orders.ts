import type { BillingCycle, PlanTierId } from './saas';

export interface BillingOrderRecord {
  orderRef: string;
  planTier: PlanTierId;
  planName: string;
  billingCycle: BillingCycle;
  seatCount: number;
  orgName: string;
  workEmail: string;
  paymentMethod: string;
  promoCode?: string;
  totalDueUsd: number;
  isCustom: boolean;
  status: 'Demo Quote' | 'Pending Quote' | 'Active';
  createdAt: string;
}

export const ORDERS_STORAGE_KEY = 'meridian_billing_orders_v1';

export function generateOrderReference(date = new Date()): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase().padEnd(4, '0');
  return `MRD-${y}${m}${d}-${rand}`;
}

export function saveBillingOrder(order: BillingOrderRecord): BillingOrderRecord[] {
  const existing = loadBillingOrders();
  const next = [order, ...existing.filter((o) => o.orderRef !== order.orderRef)].slice(0, 25);
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(next));
    }
  } catch {
    // Ignore storage quota errors
  }
  return next;
}

export function loadBillingOrders(): BillingOrderRecord[] {
  try {
    if (typeof localStorage === 'undefined') return [];
    const raw = localStorage.getItem(ORDERS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (o): o is BillingOrderRecord =>
        Boolean(o) &&
        typeof o.orderRef === 'string' &&
        typeof o.planTier === 'string' &&
        typeof o.orgName === 'string' &&
        typeof o.seatCount === 'number'
    );
  } catch {
    return [];
  }
}

export function formatOrderDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function escapeReceiptHtml(raw: string): string {
  return raw
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function buildOrderReceiptHtml(order: BillingOrderRecord): string {
  const safeOrg = escapeReceiptHtml(order.orgName);
  const safeEmail = escapeReceiptHtml(order.workEmail || 'Not provided');
  const safeMethod = escapeReceiptHtml(order.paymentMethod);
  const safeRef = escapeReceiptHtml(order.orderRef);
  const safePlan = escapeReceiptHtml(order.planName);
  const safePromo = order.promoCode ? escapeReceiptHtml(order.promoCode) : '';
  const totalLabel = order.isCustom
    ? 'Custom Annual Agreement'
    : `$${order.totalDueUsd.toLocaleString('en-US')}`;

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Meridian Plan Quote ${safeRef}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; color: #172321; max-width: 720px; margin: 40px auto; padding: 0 24px; line-height: 1.5; }
    .head { display: flex; justify-content: space-between; border-bottom: 2px solid #172321; padding-bottom: 16px; margin-bottom: 24px; }
    .brand { font-size: 20px; font-weight: 700; }
    .ref { font-family: ui-monospace, monospace; font-size: 13px; color: #43504C; text-align: right; }
    .meta { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; background: #F2F3ED; padding: 16px; border-radius: 8px; font-size: 13px; margin-bottom: 24px; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 24px; font-size: 14px; }
    th, td { text-align: left; padding: 10px 8px; border-bottom: 1px solid #DCE2DC; }
    td.num, th.num { text-align: right; font-family: ui-monospace, monospace; }
    .total { font-size: 18px; font-weight: 700; }
    .note { font-size: 12px; color: #68736F; border-top: 1px solid #DCE2DC; padding-top: 14px; }
  </style>
</head>
<body>
  <div class="head">
    <div>
      <div class="brand">Meridian</div>
      <div style="font-size:12px;color:#68736F;">Internal Plan Quote &amp; Configuration Summary</div>
    </div>
    <div class="ref">
      <div><strong>${safeRef}</strong></div>
      <div>${escapeReceiptHtml(formatOrderDate(order.createdAt))}</div>
    </div>
  </div>
  <div class="meta">
    <div><strong>Prepared For</strong><br/>${safeOrg}<br/>${safeEmail}</div>
    <div><strong>Intended Method</strong><br/>${safeMethod}<br/>Status: Demo Quote (No Payment Collected)</div>
  </div>
  <table>
    <thead>
      <tr><th>Description</th><th class="num">Seats</th><th class="num">Cadence</th><th class="num">Total</th></tr>
    </thead>
    <tbody>
      <tr>
        <td>Meridian ${safePlan}${safePromo ? ` (Promo: ${safePromo})` : ''}</td>
        <td class="num">${order.seatCount}</td>
        <td class="num">${escapeReceiptHtml(order.billingCycle)}</td>
        <td class="num">${totalLabel}</td>
      </tr>
      <tr class="total">
        <td colspan="3">Estimated Total</td>
        <td class="num">${totalLabel}</td>
      </tr>
    </tbody>
  </table>
  <p class="note">Internal configuration quote only — no payment processor is connected and no card was charged. Ready for buyer Stripe integration (<span style="font-family:ui-monospace,monospace;">STRIPE_SECRET_KEY</span>).</p>
</body>
</html>`;
}
