"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Reorder, useDragControls } from "framer-motion";
import { COLORS, RAMP } from "@/lib/type-scale";
import { useLongPressDrag } from "@/lib/use-long-press-drag";
import type { Goal } from "@/lib/types";

export default function UnpinnedGoalRow({
  goal,
  showDivider,
}: {
  goal: Goal;
  showDivider: boolean;
}) {
  const router = useRouter();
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
        background: COLORS.bg,
        borderBottom: showDivider ? `1px solid ${COLORS.blue}` : "none",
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
          display: "flex",
          alignItems: "center",
          gap: 12,
          padding: "12px 0",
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
        <span style={{ fontSize: RAMP.body, flex: 1 }}>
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
      </div>
    </Reorder.Item>
  );
}
