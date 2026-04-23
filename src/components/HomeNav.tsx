"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { COLORS, TYPE } from "@/lib/type-scale";

/**
 * Editorial-style masthead. Sticky, white bg, thin blue rule below.
 * Left: a small home link (text, not an icon — the whole nav is tiny).
 * Right: today's date, formatted "Thu April 23, 2026".
 */
function formatToday(d: Date): string {
  const weekday = d.toLocaleDateString(undefined, { weekday: "short" });
  const month = d.toLocaleDateString(undefined, { month: "long" });
  const day = d.getDate();
  const year = d.getFullYear();
  return `${weekday} ${month} ${day}, ${year}`;
}

export default function HomeNav() {
  // Render empty on the server to avoid a locale/tz-driven hydration mismatch.
  // Flip to the real date once we're on the client.
  const [today, setToday] = useState<string>("");
  useEffect(() => {
    setToday(formatToday(new Date()));
  }, []);

  return (
    <div
      className="sticky top-0 z-40"
      style={{ backgroundColor: COLORS.bg }}
    >
      <div className="max-w-[880px] mx-auto px-6">
        <div
          className="flex items-center justify-between"
          style={{
            paddingTop: 14,
            paddingBottom: 14,
            borderBottom: `1px solid ${COLORS.blue}`,
          }}
        >
          <Link
            href="/"
            aria-label="Home"
            style={{
              ...TYPE.caption,
              color: COLORS.blue,
              textDecoration: "none",
              letterSpacing: "-0.005em",
            }}
          >
            Home
          </Link>
          <p
            suppressHydrationWarning
            style={{
              ...TYPE.caption,
              color: COLORS.blue,
              margin: 0,
            }}
          >
            {today}
          </p>
        </div>
      </div>
    </div>
  );
}
