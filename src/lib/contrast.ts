// Contrast helpers. Previously duplicated in 4 places — consolidated here so
// we only have to think about luminance thresholds once.
//
// The threshold 0.6 was the value the duplicates converged on. Leaving it
// unchanged to preserve existing behavior across all card renderings.

const LUMINANCE_THRESHOLD = 0.6;
const DARK_TEXT = "#1a1a1a";
const LIGHT_TEXT = "#FFFFFF";

/**
 * Relative luminance of a hex color on a 0..1 scale, using the classic
 * ITU-R BT.601 weights. Good enough for UI contrast decisions.
 */
export function luminance(hex: string): number {
  const h = hex.replace("#", "");
  const r = parseInt(h.substring(0, 2), 16);
  const g = parseInt(h.substring(2, 4), 16);
  const b = parseInt(h.substring(4, 6), 16);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}

/**
 * Pick dark or light text for a given background. Returns `#1a1a1a` on
 * light backgrounds, `#FFFFFF` on dark ones.
 */
export function getTextColor(bgHex: string): string {
  return luminance(bgHex) > LUMINANCE_THRESHOLD ? DARK_TEXT : LIGHT_TEXT;
}

/**
 * Returns both a readable text color AND a matching translucent "close button"
 * chip color for the given background. Used by CardDetail overlays.
 */
export function getTextColorForBg(bgHex: string): { text: string; closeBg: string } {
  return luminance(bgHex) > LUMINANCE_THRESHOLD
    ? { text: DARK_TEXT, closeBg: "rgba(0,0,0,0.08)" }
    : { text: LIGHT_TEXT, closeBg: "rgba(255,255,255,0.15)" };
}
