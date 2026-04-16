// Editorial type scale — perfect fourth (ratio 1.333) from a 16px base.
// Each step is 1.333× the previous, rounded to the nearest whole px.
// Canonical location for the app. The design-preview prototype re-exports
// from here so the two can never drift.
//
//   xs   12   →  labels, captions, tags, meta
//   sm   16   →  body, rows (base)
//   md   21   →  body-large, emphasized names
//   lg   28   →  hero body / synthesis
//   xl   38   →  section headline, secondary display
//   2xl  51   →  small display, stat numerals
//   3xl  67   →  large display, goal row
//   4xl  90   →  hero display, big stats
//   5xl  120  →  mega display
//   6xl  160  →  ultra display (goal detail name)
//
// Weights:
//   400 → body / paragraphs / captions
//   500 → labels / emphasized row names
//   700 → display / headlines / stat numerals
//
// Line heights:
//   display  0.9–1.0
//   body     1.3–1.45
//   label    1.2

export const RAMP = {
  xs: 12,
  sm: 16,
  md: 21,
  lg: 28,
  xl: 38,
  "2xl": 51,
  "3xl": 67,
  "4xl": 90,
  "5xl": 120,
  "6xl": 160,
} as const;

// Responsive clamps — min hits at mobile, max at desktop.
// Middle vw slope chosen to land near scale steps at common breakpoints.
export const CLAMP = {
  heroDate: `clamp(${RAMP["2xl"]}px, 10vw, ${RAMP["5xl"]}px)`, // 51 → 120
  heroGoal: `clamp(${RAMP["3xl"]}px, 14vw, ${RAMP["6xl"]}px)`, // 67 → 160
  goalRow: `clamp(${RAMP.xl}px, 6vw, ${RAMP["3xl"]}px)`, // 38 → 67
  secondary: `clamp(${RAMP.xl}px, 5vw, ${RAMP["3xl"]}px)`, // 38 → 67
  stat: `clamp(${RAMP["2xl"]}px, 8vw, ${RAMP["4xl"]}px)`, // 51 → 90
  synthesis: `clamp(${RAMP.md}px, 2.6vw, ${RAMP.lg}px)`, // 21 → 28
} as const;

// Editorial color tokens. One blue, one background. Deliberately small palette.
export const COLORS = {
  blue: "#0037FF",
  bg: "#FFFFFF",
} as const;
