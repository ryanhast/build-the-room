"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Reorder, useDragControls } from "framer-motion";
import { daysUntil } from "@/lib/dates";
import { COLORS, RAMP } from "@/lib/type-scale";
import { useLongPressDrag } from "@/lib/use-long-press-drag";
import type { Goal } from "@/lib/types";

/**
 * Editorial-style goal row. Tap to open the goal detail; tap-and-hold to
 * grab the row (small scale + shadow), then drag vertically to reorder.
 *
 * iOS notes:
 * - Render as a plain div (not <a>/<Link>) so iOS doesn't trigger the
 *   link preview / text-selection callout on long-press.
 * - The hook attaches a non-passive touchmove listener via the returned
 *   ref to preventDefault scroll once the long-press fires.
 */
export default function PinnedGoalCard({ goal }: { goal: Goal }) {
  const router = useRouter();
  const days = goal.deadline ? Math.max(0, daysUntil(goal.deadline)) : null;
  const controls = useDragControls();
  const [dragging, setDragging] = useState(false);
  const { ref, grabbed, pressHandlers, suppressClickIfPressed } =
    useLongPressDrag<HTMLDivElement>(controls);
  const active = grabbed || dragging;

  return (
    <Reorder.Item
      value={goal}
      as="div"
      dragListener={false}
      dragControls={controls}
      onDragStart={() => setDragging(true)}
      onDragEnd={() => setDragging(false)}
      animate={{
        scale: active ? 1.04 : 1,
        boxShadow: active
          ? "0 14px 32px rgba(0, 55, 255, 0.18)"
          : "0 0 0 rgba(0, 55, 255, 0)",
      }}
      transition={{ type: "spring", stiffness: 350, damping: 28 }}
      style={{
        borderBottom: `1px solid ${COLORS.blue}`,
        background: COLORS.bg,
        position: "relative",
        zIndex: active ? 5 : 1,
        touchAction: active ? "none" : "pan-y",
      }}
    >
      <div
        ref={ref}
        role="link"
        tabIndex={0}
        onClick={(e) => {
          suppressClickIfPressed(e);
          if (e.defaultPrevented) return;
          router.push(`/goal/${goal.id}`);
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            router.push(`/goal/${goal.id}`);
          }
        }}
        {...pressHandlers}
        style={{
          display: "grid",
          gridTemplateColumns: "1fr auto",
          alignItems: "baseline",
          gap: 16,
          padding: "20px 0",
          color: COLORS.blue,
          textDecoration: "none",
          WebkitUserSelect: "none",
          userSelect: "none",
          WebkitTouchCallout: "none",
          WebkitTapHighlightColor: "transparent",
          cursor: active ? "grabbing" : "pointer",
          touchAction: "pan-y",
        }}
      >
        <div style={{ minWidth: 0 }}>
          <h3
            style={{
              fontSize: RAMP.display,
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
              fontSize: RAMP.body,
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
                  fontSize: RAMP.display,
                  fontWeight: 700,
                  fontVariantNumeric: "tabular-nums",
                  lineHeight: 1,
                  margin: 0,
                  letterSpacing: "-0.02em",
                }}
              >
                {days}
              </p>
              <p style={{ fontSize: RAMP.caption, margin: "6px 0 0" }}>days left</p>
            </>
          ) : (
            <p style={{ fontSize: RAMP.caption, margin: 0 }}>No deadline</p>
          )}
        </div>
      </div>
    </Reorder.Item>
  );
}
