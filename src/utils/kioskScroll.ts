/**
 * Pure scroll-position calculator for auto-scrolling long tables (e.g., LAB)
 * inside a fixed-height 16:9 TV viewport.
 *
 * Cycle timeline (normalized 0 -> 1):
 *   0.00 - 0.22 : Hold at top so visitors can read rows 1-4 comfortably
 *   0.22 - 0.60 : Smoothly scroll down to reveal remaining rows
 *   0.60 - 0.85 : Hold at bottom so visitors can read the last rows
 *   0.85 - 1.00 : Smoothly return to top before department rotation
 */
export function computeTableScrollOffset(
  elapsedMs: number,
  cycleDurationMs: number,
  maxScrollPx: number
): number {
  if (maxScrollPx <= 4 || cycleDurationMs <= 0) {
    return 0;
  }

  const progress = Math.max(0, Math.min(1, (elapsedMs % cycleDurationMs) / cycleDurationMs));

  const easeInOut = (t: number) =>
    t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;

  if (progress < 0.22) {
    return 0;
  }
  if (progress < 0.6) {
    const t = (progress - 0.22) / (0.6 - 0.22);
    return Math.round(maxScrollPx * easeInOut(t));
  }
  if (progress < 0.85) {
    return Math.round(maxScrollPx);
  }
  const t = (progress - 0.85) / (1 - 0.85);
  return Math.round(maxScrollPx * (1 - easeInOut(t)));
}
