"use client";

/**
 * 2px accent rule that carries a goal's color into the Editorial layout.
 * Lives beside a goal name (hero display, card header, row item) as the
 * single place color appears in an otherwise blue-and-white system.
 *
 * Two orientations:
 *   - "vertical" (default): a tall strip to the left of a headline; `height`
 *     should match the headline's line-height so the rule reads flush.
 *   - "horizontal": a short rule below a label — used in row lists where
 *     the accent sits under or above the goal name.
 */
export default function GoalColorRule({
  color,
  height,
  width = 2,
  orientation = "vertical",
  className = "",
}: {
  color: string;
  /** Required for vertical — match the headline's visual height in px. */
  height?: number | string;
  /** Default 2. For a horizontal rule, controls the rule width in px. */
  width?: number;
  orientation?: "vertical" | "horizontal";
  className?: string;
}) {
  if (orientation === "horizontal") {
    return (
      <span
        aria-hidden
        className={`inline-block ${className}`}
        style={{
          height: width,
          width: height ?? 24,
          backgroundColor: color,
        }}
      />
    );
  }
  return (
    <span
      aria-hidden
      className={`inline-block flex-shrink-0 ${className}`}
      style={{
        width,
        height: height ?? "1em",
        backgroundColor: color,
      }}
    />
  );
}
