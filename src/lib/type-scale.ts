// Editorial type scale — five tokens. Three fixed (caption, body,
// emphasis) for utility and reading text; two responsive clamps
// (display, hero) for headlines and page-level titles.
//
// Each size has ONE weight. Don't override fontWeight at call sites.
// Use the TYPE presets below which bundle size + weight together.
//
// Ratios between adjacent steps (at desktop end of responsive tokens):
//
//   body      =  18 / 14  = 1.286×  (caption → body)
//   emphasis  =  24 / 18  = 1.333×  (body → emphasis)
//   display   =  64 / 24  = 2.67×   (emphasis → display, desktop max)
//   hero      =  76 / 64  = 1.19×   (display → hero, desktop max)
//
// To tweak, change numbers below and update the ratio comments so this
// stays an honest self-documenting source of truth.

export const RAMP = {
  caption: 14,
  body: 18,
  emphasis: 24,
  /** Responsive display: 32px on mobile, 64px on wide desktop. */
  display: "clamp(32px, 5vw, 64px)",
  /** Responsive hero: 48px on mobile, 76px on wide desktop. Page titles only. */
  hero: "clamp(48px, 5vw, 76px)",
} as const;

// Single weight per size. Do not override at call sites.
// Utility tier (caption/body/emphasis) all regular 400 — hierarchy comes
// from size alone. Display tier (display/hero) is bold.
export const WEIGHT = {
  caption: 400,
  body: 400,
  emphasis: 400,
  display: 700,
  hero: 700,
} as const;

// One line-height per size. Display tier is tight; utility tier is
// reading-friendly. Don't override lineHeight at call sites unless you're
// doing something intentionally special (e.g. a very tight hero block).
export const LINE_HEIGHT = {
  caption: 1.3,
  body: 1.4,
  emphasis: 1.3,
  display: 1,
  hero: 0.95,
} as const;

/**
 * Bundled size + weight presets — spread these into style to guarantee
 * both size and weight stay in sync with the ramp.
 *
 * Example:
 *   <p style={{ ...TYPE.caption, color: COLORS.blue }}>…</p>
 */
export const TYPE = {
  caption: {
    fontSize: RAMP.caption,
    fontWeight: WEIGHT.caption,
    lineHeight: LINE_HEIGHT.caption,
  },
  body: {
    fontSize: RAMP.body,
    fontWeight: WEIGHT.body,
    lineHeight: LINE_HEIGHT.body,
  },
  emphasis: {
    fontSize: RAMP.emphasis,
    fontWeight: WEIGHT.emphasis,
    lineHeight: LINE_HEIGHT.emphasis,
  },
  display: {
    fontSize: RAMP.display,
    fontWeight: WEIGHT.display,
    lineHeight: LINE_HEIGHT.display,
  },
  hero: {
    fontSize: RAMP.hero,
    fontWeight: WEIGHT.hero,
    lineHeight: LINE_HEIGHT.hero,
  },
} as const;

export const RATIOS = {
  captionToBody: 18 / 14,
  bodyToEmphasis: 24 / 18,
  emphasisToDisplayMax: 64 / 24,
  displayMaxToHeroMax: 76 / 64,
} as const;

// Editorial color tokens. One blue, one background. Deliberately small palette.
export const COLORS = {
  blue: "#0037FF",
  bg: "#FFFFFF",
} as const;
