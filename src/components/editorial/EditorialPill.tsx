"use client";

import { COLORS, RAMP } from "@/lib/type-scale";

/**
 * Inline status/tag badge. Thin blue rule, no fill.
 */
export default function EditorialPill({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span
      className={`inline-block ${className}`}
      style={{
        fontSize: RAMP.caption,
        fontWeight: 500,
        color: COLORS.blue,
        border: `1px solid ${COLORS.blue}`,
        padding: "2px 10px",
        borderRadius: 999,
        lineHeight: 1.4,
        whiteSpace: "nowrap",
      }}
    >
      {children}
    </span>
  );
}
