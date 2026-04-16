"use client";

import { COLORS, RAMP } from "@/lib/type-scale";

/**
 * Small blue label used above a section of content. Replaces the old
 * `.card-label` utility (which was uppercase + letter-spaced). Sentence
 * case, weight 500, no transforms — hierarchy comes from size.
 */
export default function EditorialLabel({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <p
      className={className}
      style={{
        fontSize: RAMP.xs,
        fontWeight: 500,
        color: COLORS.blue,
        lineHeight: 1.2,
        margin: 0,
      }}
    >
      {children}
    </p>
  );
}
