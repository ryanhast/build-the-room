"use client";

import Link from "next/link";
import { daysUntil } from "@/lib/dates";
import type { Goal } from "@/lib/types";

function getTextColor(bgHex: string): string {
  const h = bgHex.replace("#", "");
  const r = parseInt(h.substring(0, 2), 16);
  const g = parseInt(h.substring(2, 4), 16);
  const b = parseInt(h.substring(4, 6), 16);
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return lum > 0.6 ? "#1a1a1a" : "#FFFFFF";
}

export default function PinnedGoalCard({ goal }: { goal: Goal }) {
  const days = goal.deadline ? Math.max(0, daysUntil(goal.deadline)) : null;
  const text = getTextColor(goal.color);
  const labelColor = text === "#FFFFFF" ? "rgba(255,255,255,0.55)" : "rgba(0,0,0,0.5)";

  return (
    <Link
      href={`/goal/${goal.id}`}
      className="rounded-[20px] p-5 block transition-transform duration-150 active:scale-[0.97]"
      style={{ backgroundColor: goal.color, color: text }}
    >
      <p
        className="text-[10px] font-semibold uppercase tracking-[0.12em] mb-2"
        style={{ color: labelColor }}
      >
        {goal.short_name || "Goal"}
      </p>
      <p className="text-[14px] font-medium leading-snug line-clamp-2 mb-3">
        {goal.title}
      </p>
      {days !== null ? (
        <div className="flex items-baseline gap-1">
          <span
            className="text-[28px] font-bold leading-none"
            style={{ fontFamily: "var(--font-display)" }}
          >
            {days}
          </span>
          <span className="text-[11px] opacity-60">days left</span>
        </div>
      ) : (
        <span className="text-[11px] opacity-50">No deadline</span>
      )}
    </Link>
  );
}
