// Editorial type scale — five tokens. Three fixed (caption, body,
// emphasis) for utility and reading text; two responsive clamps
// (display, hero) for headlines and page-level titles.
//
// Ratios between adjacent steps (at desktop end of responsive tokens):
//
//   body      =  18 / 14  = 1.286×  (caption → body)
//   emphasis  =  24 / 18  = 1.333×  (body → emphasis)
//   display   =  64 / 24  = 2.67×   (emphasis → display, desktop max)
//   hero      = 136 / 64  = 2.125×  (display → hero, desktop max)
//
// Tight jumps at the utility tier, wide jumps at the display tier —
// that's the editorial shape. To tweak, change numbers below and
// update the ratio comments so this stays an honest self-documenting
// source of truth.
//
// Weights pair with the ramp as:
//   caption         → 500 medium for labels/chrome, 400 regular for meta
//   body            → 400 regular
//   emphasis        → 500 medium
//   display, hero   → 700 bold
//
// Line heights (roughly):
//   caption         → 1.2
//   body, emphasis  → 1.3–1.45
//   display, hero   → 0.9–1.0

export const RAMP = {
  caption: 14,
  body: 18,
  emphasis: 24,
  /** Responsive display: 32px on mobile, 64px on wide desktop. */
  display: "clamp(32px, 5vw, 64px)",
  /** Responsive hero: 52px on mobile, 136px on wide desktop. Page titles only. */
  hero: "clamp(52px, 11vw, 136px)",
} as const;

export const RATIOS = {
  captionToBody: 18 / 14,
  bodyToEmphasis: 24 / 18,
  emphasisToDisplayMax: 64 / 24,
  displayMaxToHeroMax: 136 / 64,
} as const;

// Editorial color tokens. One blue, one background. Deliberately small palette.
export const COLORS = {
  blue: "#0037FF",
  bg: "#FFFFFF",
} as const;
