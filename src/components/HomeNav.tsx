"use client";

import Link from "next/link";
import { COLORS, RAMP } from "@/lib/type-scale";

/**
 * Editorial-style masthead. Sticky, white bg, thin blue rule below.
 * Left: a small home link (text, not an icon — the whole nav is tiny).
 * Right: "Build the Room · Vol. 1" wordmark-style label.
 */
export default function HomeNav() {
  return (
    <div
      className="sticky top-0 z-40"
      style={{
        backgroundColor: COLORS.bg,
        borderBottom: `1px solid ${COLORS.blue}`,
      }}
    >
      <div
        className="max-w-[880px] mx-auto px-6 flex items-center justify-between"
        style={{ paddingTop: 14, paddingBottom: 14 }}
      >
        <Link
          href="/"
          aria-label="Home"
          style={{
            fontSize: RAMP.caption,
            fontWeight: 500,
            color: COLORS.blue,
            textDecoration: "none",
            letterSpacing: "-0.005em",
          }}
        >
          Home
        </Link>
        <p
          style={{
            fontSize: RAMP.caption,
            fontWeight: 500,
            color: COLORS.blue,
            margin: 0,
          }}
        >
          Ryan&apos;s Goals
        </p>
      </div>
    </div>
  );
}
