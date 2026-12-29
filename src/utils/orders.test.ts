import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildOrderReceiptHtml,
  formatOrderDate,
  generateOrderReference,
  type BillingOrderRecord,
} from './orders';

test('generateOrderReference formats MRD-YYYYMMDD-XXXX accurately', () => {
  const ref = generateOrderReference(new Date('2026-12-28T12:00:00Z'));
  assert.match(ref, /^MRD-20261228-[A-Z0-9]{4}$/);
});

test('buildOrderReceiptHtml escapes untrusted organization and email strings', () => {
  const order: BillingOrderRecord = {
    orderRef: 'MRD-20261228-AB12',
    planTier: 'growth',
    planName: 'Growth',
    billingCycle: 'annual',
    seatCount: 5,
    orgName: '<script>alert(1)</script> Labs',
    workEmail: 'x@example.com"<img src=x>',
    paymentMethod: 'ACH / Wire',
    promoCode: 'YC20',
    totalDueUsd: 1526,
    isCustom: false,
    status: 'Active',
    createdAt: '2026-12-28T12:00:00Z',
  };
  const html = buildOrderReceiptHtml(order);
  assert.ok(!html.includes('<script>alert(1)</script>'));
  assert.ok(html.includes('&lt;script&gt;alert(1)&lt;/script&gt; Labs'));
  assert.ok(html.includes('MRD-20261228-AB12'));
  assert.ok(html.includes('$1,526'));
  assert.equal(formatOrderDate('2026-12-28T12:00:00Z'), 'Dec 28, 2026');
});
