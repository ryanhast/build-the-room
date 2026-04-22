"use client";

import Link from "next/link";
import { useState } from "react";
import { Reorder, useDragControls } from "framer-motion";
import { COLORS, RAMP } from "@/lib/type-scale";
import type { Goal } from "@/lib/types";

function GripIcon() {
  return (
    <svg
      width="12"
      height="16"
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

export default function UnpinnedGoalRow({
  goal,
  showDivider,
}: {
  goal: Goal;
  showDivider: boolean;
}) {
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
        background: COLORS.bg,
        borderBottom: showDivider ? `1px solid ${COLORS.blue}` : "none",
        touchAction: "pan-y",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 8,
          padding: "12px 0",
        }}
      >
        <button
          aria-label="Drag to reorder"
          onPointerDown={(e) => {
            e.preventDefault();
            controls.start(e);
          }}
          style={{
            padding: "6px 4px",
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
            display: "flex",
            alignItems: "center",
            gap: 12,
            color: COLORS.blue,
            textDecoration: "none",
            flex: 1,
            minWidth: 0,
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
      </div>
    </Reorder.Item>
  );
}
