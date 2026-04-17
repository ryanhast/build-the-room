"use client";

import Link from "next/link";
import { daysUntil } from "@/lib/dates";
import { COLORS, RAMP, CLAMP } from "@/lib/type-scale";
import type { Goal } from "@/lib/types";

/**
 * Editorial-style goal row. Blue-on-white, no color fill, no color rule —
 * hierarchy comes from size + weight. Days-left countdown right-aligned.
 * Whole row is clickable to the goal detail.
 */
export default function PinnedGoalCard({ goal }: { goal: Goal }) {
  const days = goal.deadline ? Math.max(0, daysUntil(goal.deadline)) : null;

  return (
    <Link
      href={`/goal/${goal.id}`}
      className="block transition-opacity duration-150 hover:opacity-80"
      style={{
        display: "grid",
        gridTemplateColumns: "1fr auto",
        alignItems: "baseline",
        gap: 16,
        padding: "20px 0",
        color: COLORS.blue,
        textDecoration: "none",
        borderBottom: `1px solid ${COLORS.blue}`,
      }}
    >
      <div style={{ minWidth: 0 }}>
        <h3
          style={{
            fontSize: CLAMP.goalRow,
            fontWeight: 700,
            lineHeight: 0.95,
            letterSpacing: "-0.02em",
            color: COLORS.blue,
            margin: 0,
          }}
        >
          {goal.short_name || "Goal"}
        </h3>
        <p
          style={{
            fontSize: RAMP.sm,
            margin: "6px 0 0",
            maxWidth: 520,
            color: COLORS.blue,
            lineHeight: 1.3,
          }}
        >
          {goal.title}
        </p>
      </div>
      <div style={{ textAlign: "right" }}>
        {days !== null ? (
          <>
            <p
              style={{
                fontSize: RAMP.xl,
                fontWeight: 700,
                fontVariantNumeric: "tabular-nums",
                lineHeight: 1,
                margin: 0,
                letterSpacing: "-0.02em",
              }}
            >
              {days}
            </p>
            <p style={{ fontSize: RAMP.xs, margin: "6px 0 0" }}>days left</p>
          </>
        ) : (
          <p style={{ fontSize: RAMP.xs, margin: 0 }}>No deadline</p>
        )}
      </div>
    </Link>
  );
}
