import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { computePixelShiftOffset } from './pixelShift.ts';

describe('computePixelShiftOffset', () => {
  it('starts at zero offset at t=0', () => {
    assert.deepEqual(computePixelShiftOffset(0, 2, 10000), { x: 0, y: 0 });
  });

  it('returns zero offset when maxOffsetPx is zero or negative', () => {
    assert.deepEqual(computePixelShiftOffset(5000, 0), { x: 0, y: 0 });
    assert.deepEqual(computePixelShiftOffset(5000, -3), { x: 0, y: 0 });
  });

  it('keeps x and y strictly within [-maxOffsetPx, +maxOffsetPx] across a full cycle', () => {
    const maxPx = 2;
    const period = 360000;
    for (let t = 0; t <= period * 2; t += 15000) {
      const { x, y } = computePixelShiftOffset(t, maxPx, period);
      assert.ok(x >= -maxPx && x <= maxPx, `x=${x} out of bounds at t=${t}`);
      assert.ok(y >= -maxPx && y <= maxPx, `y=${y} out of bounds at t=${t}`);
    }
  });

  it('produces non-zero drift mid-cycle', () => {
    const period = 10000;
    const { x, y } = computePixelShiftOffset(period / 4, 2, period);
    assert.equal(x, 2);
    assert.ok(y > 0 && y < 2);
  });
});
