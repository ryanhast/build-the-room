// Editorial type scale — five tokens. Three fixed (caption, body,
// emphasis) for utility and reading text; two responsive clamps
// (display, hero) for headlines and page-level titles.
//
// Ratios between adjacent steps (at desktop end of responsive tokens):
//
//   body      =  16 / 12  = 1.33×   (caption → body)
//   emphasis  =  22 / 16  = 1.375×  (body → emphasis)
//   display   =  60 / 22  = 2.73×   (emphasis → display, desktop max)
//   hero      = 128 / 60  = 2.13×   (display → hero, desktop max)
//
// Tight jumps at the utility tier, wide jumps at the display tier —
// that's the editorial shape. To tweak, change numbers below and
// update the ratio comments so this stays an honest self-documenting
// source of truth.
//
// Weights are not part of this file but typically pair as:
//   caption, body   → 400 regular
//   emphasis        → 500 medium
//   display, hero   → 700 bold
//
// Line heights (roughly):
//   caption         → 1.2
//   body, emphasis  → 1.3–1.45
//   display, hero   → 0.9–1.0

export const RAMP = {
  caption: 12,
  body: 16,
  emphasis: 22,
  /** Responsive display: 28px on mobile, 60px on wide desktop. */
  display: "clamp(28px, 5vw, 60px)",
  /** Responsive hero: 48px on mobile, 128px on wide desktop. Page titles only. */
  hero: "clamp(48px, 11vw, 128px)",
} as const;

export const RATIOS = {
  captionToBody: 16 / 12,
  bodyToEmphasis: 22 / 16,
  emphasisToDisplayMax: 60 / 22,
  displayMaxToHeroMax: 128 / 60,
} as const;

// Editorial color tokens. One blue, one background. Deliberately small palette.
export const COLORS = {
  blue: "#0037FF",
  bg: "#FFFFFF",
} as const;
