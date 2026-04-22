"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { Reorder, useDragControls } from "framer-motion";
import { COLORS, RAMP } from "@/lib/type-scale";
import type { Goal } from "@/lib/types";

const LONG_PRESS_MS = 450;
const MOVE_CANCEL_PX = 8;

export default function UnpinnedGoalRow({
  goal,
  showDivider,
}: {
  goal: Goal;
  showDivider: boolean;
}) {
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
        background: COLORS.bg,
        borderBottom: showDivider ? `1px solid ${COLORS.blue}` : "none",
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
          display: "flex",
          alignItems: "center",
          gap: 12,
          padding: "12px 0",
          color: COLORS.blue,
          textDecoration: "none",
          WebkitUserSelect: "none",
          userSelect: "none",
          WebkitTouchCallout: "none",
          cursor: dragging ? "grabbing" : "pointer",
        }}
      >
        <span style={{ fontSize: RAMP.sm, flex: 1 }}>
          {goal.short_name || goal.title}
        </span>
        <svg
          width="12"
          height="12"
          viewBox="0 0 14 14"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
        >
          <polyline points="5 2 10 7 5 12" />
        </svg>
      </Link>
    </Reorder.Item>
  );
}
