"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { Reorder, useDragControls } from "framer-motion";
import { daysUntil } from "@/lib/dates";
import { COLORS, RAMP, CLAMP } from "@/lib/type-scale";
import type { Goal } from "@/lib/types";

const LONG_PRESS_MS = 450;
const MOVE_CANCEL_PX = 8;

/**
 * Editorial-style goal row. Blue-on-white, no color fill, no color rule —
 * hierarchy comes from size + weight. Days-left countdown right-aligned.
 * Whole row is clickable to the goal detail; tap-and-hold initiates a
 * drag to reorder inside a Reorder.Group.
 */
export default function PinnedGoalCard({ goal }: { goal: Goal }) {
  const days = goal.deadline ? Math.max(0, daysUntil(goal.deadline)) : null;
  const controls = useDragControls();
  const [dragging, setDragging] = useState(false);
  const press = useRef({
    timer: null as number | null,
    fired: false,
    startX: 0,
    startY: 0,
  });

  function onPointerDown(e: React.PointerEvent) {
    const s = press.current;
    s.fired = false;
    s.startX = e.clientX;
    s.startY = e.clientY;
    if (s.timer) window.clearTimeout(s.timer);
    const nativeEvent = e.nativeEvent;
    s.timer = window.setTimeout(() => {
      s.fired = true;
      controls.start(nativeEvent);
      if (typeof navigator !== "undefined" && "vibrate" in navigator) {
        navigator.vibrate?.(15);
      }
    }, LONG_PRESS_MS);
  }

  function onPointerMove(e: React.PointerEvent) {
    const s = press.current;
    if (!s.timer || s.fired) return;
    if (
      Math.abs(e.clientX - s.startX) > MOVE_CANCEL_PX ||
      Math.abs(e.clientY - s.startY) > MOVE_CANCEL_PX
    ) {
      window.clearTimeout(s.timer);
      s.timer = null;
    }
  }

  function cancelPress() {
    const s = press.current;
    if (s.timer) {
      window.clearTimeout(s.timer);
      s.timer = null;
    }
  }

  function onLinkClick(e: React.MouseEvent) {
    if (press.current.fired || dragging) {
      e.preventDefault();
      press.current.fired = false;
    }
  }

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
      <Link
        href={`/goal/${goal.id}`}
        draggable={false}
        onClick={onLinkClick}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={cancelPress}
        onPointerCancel={cancelPress}
        onPointerLeave={cancelPress}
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
          cursor: dragging ? "grabbing" : "pointer",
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
    </Reorder.Item>
  );
}
