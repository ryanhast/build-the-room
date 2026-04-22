"use client";

import Link from "next/link";
import { useState } from "react";
import { Reorder, useDragControls } from "framer-motion";
import { daysUntil } from "@/lib/dates";
import { COLORS, RAMP, CLAMP } from "@/lib/type-scale";
import type { Goal } from "@/lib/types";

function GripIcon() {
  return (
    <svg
      width="14"
      height="18"
      viewBox="0 0 14 18"
      fill="none"
      aria-hidden
      style={{ flexShrink: 0, color: COLORS.blue, opacity: 0.45 }}
    >
      <circle cx="4" cy="4" r="1.2" fill="currentColor" />
      <circle cx="10" cy="4" r="1.2" fill="currentColor" />
      <circle cx="4" cy="9" r="1.2" fill="currentColor" />
      <circle cx="10" cy="9" r="1.2" fill="currentColor" />
      <circle cx="4" cy="14" r="1.2" fill="currentColor" />
      <circle cx="10" cy="14" r="1.2" fill="currentColor" />
    </svg>
  );
}

/**
 * Editorial-style goal row. Blue-on-white, no color fill, no color rule —
 * hierarchy comes from size + weight. Days-left countdown right-aligned.
 * Whole row is clickable to the goal detail. Row is draggable inside a
 * Reorder.Group; the grip handle on the left initiates the drag.
 */
export default function PinnedGoalCard({ goal }: { goal: Goal }) {
  const days = goal.deadline ? Math.max(0, daysUntil(goal.deadline)) : null;
  const controls = useDragControls();
  const [dragging, setDragging] = useState(false);

  return (
    <Reorder.Item
      value={goal}
      as="div"
      dragListener={false}
      dragControls={controls}
      onDragStart={() => setDragging(true)}
      onDragEnd={() => setDragging(false)}
      style={{
        borderBottom: `1px solid ${COLORS.blue}`,
        background: COLORS.bg,
        touchAction: "pan-y",
      }}
    >
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "auto 1fr auto",
          alignItems: "center",
          gap: 12,
          padding: "20px 0",
        }}
      >
        <button
          aria-label="Drag to reorder"
          onPointerDown={(e) => {
            e.preventDefault();
            controls.start(e);
          }}
          style={{
            padding: "8px 6px",
            background: "transparent",
            border: "none",
            cursor: "grab",
            touchAction: "none",
            display: "flex",
            alignItems: "center",
          }}
        >
          <GripIcon />
        </button>

        <Link
          href={`/goal/${goal.id}`}
          draggable={false}
          onClick={(e) => {
            if (dragging) e.preventDefault();
          }}
          style={{
            display: "grid",
            gridTemplateColumns: "1fr auto",
            alignItems: "baseline",
            gap: 16,
            color: COLORS.blue,
            textDecoration: "none",
            minWidth: 0,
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
      </div>
    </Reorder.Item>
  );
}
