export interface PixelShiftOffset {
  x: number;
  y: number;
}

/**
 * Computes a gentle, continuous sub-pixel/few-pixel Lissajous drift
 * to protect lobby LED/OLED panels from static image retention.
 * Always stays strictly bounded within [-maxOffsetPx, +maxOffsetPx].
 */
export function computePixelShiftOffset(
  elapsedMs: number,
  maxOffsetPx = 2,
  periodMs = 360000
): PixelShiftOffset {
  if (!Number.isFinite(elapsedMs) || !Number.isFinite(maxOffsetPx) || maxOffsetPx <= 0) {
    return { x: 0, y: 0 };
  }
  const safePeriod = periodMs > 0 ? periodMs : 360000;
  const phase = (Math.max(0, elapsedMs) / safePeriod) * Math.PI * 2;
  const rawX = Math.sin(phase) * maxOffsetPx;
  const rawY = Math.sin(phase * 0.5) * maxOffsetPx;
  // Round to 2 decimals for clean CSS transforms
  const x = Math.round(rawX * 100) / 100;
  const y = Math.round(rawY * 100) / 100;
  return {
    x: Object.is(x, -0) ? 0 : x,
    y: Object.is(y, -0) ? 0 : y,
  };
}
