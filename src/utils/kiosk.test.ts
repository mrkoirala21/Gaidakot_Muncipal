import test from 'node:test';
import assert from 'node:assert/strict';
import { hashPin, isValidPinFormat, verifyPin, DEFAULT_STAFF_PIN } from './pin';
import { computeTableScrollOffset } from './kioskScroll';

test('isValidPinFormat accepts 4-6 digit numeric PINs and rejects invalid values', () => {
  assert.equal(isValidPinFormat('2083'), true);
  assert.equal(isValidPinFormat('123456'), true);
  assert.equal(isValidPinFormat('123'), false);
  assert.equal(isValidPinFormat('1234567'), false);
  assert.equal(isValidPinFormat('abcd'), false);
  assert.equal(isValidPinFormat('20a3'), false);
});

test('hashPin and verifyPin validate matching and non-matching PINs', async () => {
  const hash = await hashPin(DEFAULT_STAFF_PIN);
  assert.equal(hash.length, 64);
  assert.equal(await verifyPin(DEFAULT_STAFF_PIN, hash), true);
  assert.equal(await verifyPin('9999', hash), false);
  assert.equal(await verifyPin('abc', hash), false);
});

test('computeTableScrollOffset holds at top, scrolls smoothly to max, holds at bottom, and returns', () => {
  const duration = 10000;
  const max = 200;

  assert.equal(computeTableScrollOffset(0, duration, max), 0);
  assert.equal(computeTableScrollOffset(2000, duration, max), 0); // top hold
  const midScroll = computeTableScrollOffset(4100, duration, max);
  assert.ok(midScroll > 0 && midScroll < max, `Expected mid scroll between 0 and ${max}, got ${midScroll}`);
  assert.equal(computeTableScrollOffset(7000, duration, max), max); // bottom hold
  const returning = computeTableScrollOffset(9250, duration, max);
  assert.ok(returning > 0 && returning < max, `Expected returning scroll between 0 and ${max}, got ${returning}`);
  assert.equal(computeTableScrollOffset(0, duration, 0), 0); // non-overflowing table stays 0
});
