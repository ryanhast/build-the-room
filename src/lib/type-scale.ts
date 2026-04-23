// Editorial type scale — five tokens.
//
// Utility tier (caption, body, emphasis) is fixed pixels.
// Display tier (display, hero) is responsive — clamp with a mobile min
// and the design-target max. Display sits in two-column cards on mobile,
// so its min has to fit a ~148px column at 390px viewport.
//
// Each size carries one weight and one line-height. Always spread
// `...TYPE.X` rather than set size, weight, or line-height individually.
//
// Ratios between adjacent steps (at desktop ends of the clamps):
//
//   body      =  18 / 14  = 1.286×  (caption → body)
//   emphasis  =  24 / 18  = 1.333×  (body → emphasis)
//   display   =  52 / 24  = 2.167×  (emphasis → display, desktop max)
//   hero      =  72 / 52  = 1.385×  (display → hero, desktop max)
//
// Tight jumps at the utility tier, a wide leap at display, a shorter
// final climb to hero.

export const RAMP = {
  caption: 14,
  body: 18,
  emphasis: 24,
  /** 30px mobile → 52px wide desktop (target max). */
  display: "clamp(30px, 6.5vw, 52px)",
  /** 44px mobile → 72px wide desktop (target max). Page titles only. */
  hero: "clamp(44px, 8vw, 72px)",
} as const;

// Single weight per size.
export const WEIGHT = {
  caption: 400,
  body: 400,
  emphasis: 400,
  display: 700,
  hero: 700,
} as const;

// Single line-height per size. Tight at display/hero, roomier for
// reading-sized body/caption.
export const LINE_HEIGHT = {
  caption: 1.45,
  body: 1.4,
  emphasis: 1.25,
  display: 1.05,
  hero: 1,
} as const;

/**
 * Bundled size + weight + line-height presets — spread these into style
 * to guarantee all three stay in sync with the ramp.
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
  emphasisToDisplay: 52 / 24,
  displayToHero: 72 / 52,
} as const;

// Editorial color tokens. One blue, one background. Deliberately small palette.
export const COLORS = {
  blue: "#0037FF",
  bg: "#FFFFFF",
} as const;
