import test from 'node:test';
import assert from 'node:assert/strict';
import {
  convertAdPartsToBs,
  formatCharterDate,
  formatNepalClock,
  getNepalTimeParts,
  toDevanagariDigits,
} from './dateTime';

test('toDevanagariDigits converts ASCII digits accurately', () => {
  assert.equal(toDevanagariDigits('2083/09/15'), '२०८३/०९/१५');
  assert.equal(toDevanagariDigits(102), '१०२');
});

test('getNepalTimeParts converts UTC to NST (UTC+5:45)', () => {
  // 2026-12-30T04:00:00Z -> 2026-12-30 09:45:00 NST
  const utcDate = new Date('2026-12-30T04:00:00Z');
  const parts = getNepalTimeParts(utcDate);
  assert.equal(parts.hours24, 9);
  assert.equal(parts.minutes, '45');
  assert.equal(parts.periodEn, 'AM');
  assert.equal(parts.periodNe, 'बिहान');
  assert.equal(formatNepalClock(parts, 'en'), '09:45:00 AM');
  assert.equal(formatNepalClock(parts, 'ne'), 'बिहान ०९:४५:००');
});

test('getNepalTimeParts handles date rollover across UTC+5:45 boundary', () => {
  // 2026-12-30T19:00:00Z -> 2026-12-31 00:45:00 NST
  const utcDate = new Date('2026-12-30T19:00:00Z');
  const parts = getNepalTimeParts(utcDate);
  assert.equal(parts.adDay, 31);
  assert.equal(parts.hours12, '12');
  assert.equal(parts.minutes, '45');
  assert.equal(parts.periodEn, 'AM');
});

test('convertAdPartsToBs converts reference and current dates accurately', () => {
  const ref = convertAdPartsToBs(2023, 3, 14); // 2023-04-14
  assert.deepEqual(ref, { year: 2080, monthIndex: 0, day: 1, inRange: true });

  const dec2026 = convertAdPartsToBs(2026, 11, 30); // 2026-12-30
  assert.equal(dec2026.year, 2083);
  assert.equal(dec2026.monthIndex, 8); // Poush
  assert.equal(dec2026.day, 15);
  assert.equal(dec2026.inRange, true);
});

test('formatCharterDate formats both BS and AD in Nepali and English', () => {
  const parts = getNepalTimeParts(new Date('2026-12-30T04:00:00Z'));
  assert.equal(formatCharterDate(parts, 'bs', 'ne'), 'बुधबार, १५ पौष २०८३');
  assert.equal(formatCharterDate(parts, 'bs', 'en'), 'Wed, 15 Poush 2083 BS');
  assert.equal(formatCharterDate(parts, 'ad', 'en'), 'Wed, 30 Dec 2026');
});
