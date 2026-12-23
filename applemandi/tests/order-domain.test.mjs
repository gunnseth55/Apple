import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateOrderTotal,
  canTransitionOrderStatus,
  parsePurchaseRequest,
} from '../lib/order-domain.mjs';
import { createMerchantSession, getMerchantSession, hashPassword, verifyPassword } from '../lib/merchant-auth.js';

test('purchase request parsing trims valid buyer fields and converts quantity', () => {
  const result = parsePurchaseRequest({
    listingId: ' listing-123 ',
    buyerName: '  Asha Thakur  ',
    buyerPhone: ' +91 98160 12345 ',
    buyerNote: '  Please call in the morning.  ',
    quantity: '12.5',
  });

  assert.deepEqual(result, {
    valid: true,
    data: {
      listingId: 'listing-123',
      buyerName: 'Asha Thakur',
      buyerPhone: '+91 98160 12345',
      buyerNote: 'Please call in the morning.',
      quantity: 12.5,
    },
  });
});

test('purchase request parsing rejects missing details, malformed phones, and invalid quantities', () => {
  const base = { listingId: 'listing-123', buyerName: 'Asha', buyerPhone: '9816012345', quantity: 2 };
  for (const body of [
    { ...base, listingId: '' },
    { ...base, buyerName: '   ' },
    { ...base, buyerPhone: 'not a phone' },
    { ...base, quantity: 0 },
    { ...base, quantity: -3 },
    { ...base, quantity: 'not a number' },
    null,
  ]) {
    assert.equal(parsePurchaseRequest(body).valid, false);
  }
});

test('purchase request parsing enforces name and note limits', () => {
  const base = { listingId: 'listing-123', buyerName: 'Asha', buyerPhone: '9816012345', quantity: 2 };
  assert.equal(parsePurchaseRequest({ ...base, buyerName: 'a'.repeat(101) }).valid, false);
  assert.equal(parsePurchaseRequest({ ...base, buyerNote: 'a'.repeat(1001) }).valid, false);
});

test('order totals use server supplied quantity and unit price', () => {
  assert.equal(calculateOrderTotal(12.5, 42), 525);
  assert.equal(calculateOrderTotal('2', '0'), 0);
  assert.throws(() => calculateOrderTotal(0, 10), RangeError);
  assert.throws(() => calculateOrderTotal(2, -1), RangeError);
});

test('order statuses only allow pending to accepted/rejected and accepted to completed', () => {
  assert.equal(canTransitionOrderStatus('PENDING', 'ACCEPTED'), true);
  assert.equal(canTransitionOrderStatus('PENDING', 'REJECTED'), true);
  assert.equal(canTransitionOrderStatus('ACCEPTED', 'COMPLETED'), true);
  assert.equal(canTransitionOrderStatus('PENDING', 'COMPLETED'), false);
  assert.equal(canTransitionOrderStatus('REJECTED', 'ACCEPTED'), false);
  assert.equal(canTransitionOrderStatus('COMPLETED', 'REJECTED'), false);
  assert.equal(canTransitionOrderStatus('ACCEPTED', 'REJECTED'), false);
});

test('merchant password hashes verify the correct password and reject a wrong one', async () => {
  const hash = await hashPassword('orchard-password-42');
  assert.notEqual(hash, 'orchard-password-42');
  assert.equal(await verifyPassword('orchard-password-42', hash), true);
  assert.equal(await verifyPassword('different-password', hash), false);
  assert.equal(await verifyPassword('orchard-password-42', 'invalid-hash'), false);
});

test('merchant sessions validate signatures and reject tampered tokens', () => {
  const previousSecret = process.env.MERCHANT_SESSION_SECRET;
  process.env.MERCHANT_SESSION_SECRET = 'test-only-merchant-session-secret-0123456789';
  try {
    const token = createMerchantSession('merchant-user-1');
    const request = { cookies: { get: (name) => name === 'applemandi_merchant_session' ? { value: token } : undefined } };
    assert.equal(getMerchantSession(request).sub, 'merchant-user-1');

    const tamperedRequest = { cookies: { get: () => ({ value: `${token}tampered` }) } };
    assert.equal(getMerchantSession(tamperedRequest), null);
    assert.equal(getMerchantSession({ cookies: { get: () => undefined } }), null);
  } finally {
    if (previousSecret === undefined) delete process.env.MERCHANT_SESSION_SECRET;
    else process.env.MERCHANT_SESSION_SECRET = previousSecret;
  }
});
