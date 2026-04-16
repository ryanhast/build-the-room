"use client";

import Link from "next/link";
import { daysUntil } from "@/lib/dates";
import { COLORS, RAMP, CLAMP } from "@/lib/type-scale";
import GoalColorRule from "@/components/editorial/GoalColorRule";
import type { Goal } from "@/lib/types";

/**
 * Editorial-style goal row. No background fill — the goal color rides as
 * a 2px accent rule beside the name. Days-left countdown right-aligned.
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
      <div style={{ display: "flex", alignItems: "baseline", gap: 12, minWidth: 0 }}>
        <GoalColorRule color={goal.color} height={CLAMP.goalRow} />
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
