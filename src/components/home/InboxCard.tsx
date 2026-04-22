"use client";

import { useState, useEffect, useCallback } from "react";
import { createClient } from "@/lib/supabase";
import EditorialDetail from "@/components/editorial/EditorialDetail";
import EditorialLabel from "@/components/editorial/EditorialLabel";
import { TasksDetail } from "@/components/Tasks";
import AnimatedNumber from "@/components/AnimatedNumber";
import { COLORS, RAMP } from "@/lib/type-scale";

const summaryStat: React.CSSProperties = {
  fontSize: RAMP.xl,
  fontWeight: 700,
  color: COLORS.blue,
  lineHeight: 1,
  letterSpacing: "-0.02em",
  fontVariantNumeric: "tabular-nums",
  display: "inline-block",
};

/**
 * Pinned "Inbox" row on the home page: tasks with goal_id IS NULL.
 * Tap to open the full TasksDetail overlay for null-goal tasks.
 */
export default function InboxCard({ userId }: { userId: string }) {
  const [pendingCount, setPendingCount] = useState<number>(0);
  const [open, setOpen] = useState(false);
  const supabase = createClient();

  const refresh = useCallback(async () => {
    const { count } = await supabase
      .from("tasks")
      .select("*", { count: "exact", head: true })
      .eq("user_id", userId)
      .is("goal_id", null)
      .eq("completed", false);
    setPendingCount(count ?? 0);
  }, [supabase, userId]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  // Refresh count when the detail overlay closes (tasks may have been added/completed)
  useEffect(() => {
    if (!open) refresh();
  }, [open, refresh]);

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        style={{
          width: "100%",
          display: "grid",
          gridTemplateColumns: "1fr auto",
          alignItems: "center",
          gap: 16,
          padding: "20px 0",
          background: "transparent",
          border: "none",
          borderBottom: `1px solid ${COLORS.blue}`,
          color: COLORS.blue,
          cursor: "pointer",
          textAlign: "left",
        }}
      >
        <div>
          <EditorialLabel>Inbox</EditorialLabel>
          <p
            style={{
              fontSize: RAMP.sm,
              margin: "6px 0 0",
              color: COLORS.blue,
              lineHeight: 1.3,
            }}
          >
            Unassigned tasks. Land here first, get moved to a goal.
          </p>
        </div>
        <div style={{ textAlign: "right" }}>
          <AnimatedNumber value={pendingCount} className="" style={summaryStat} />
          <p style={{ fontSize: RAMP.xs, margin: "6px 0 0" }}>to do</p>
        </div>
      </button>

      <EditorialDetail isOpen={open} onClose={() => setOpen(false)} title="Inbox">
        <TasksDetail userId={userId} goalId={null} />
      </EditorialDetail>
    </>
  );
}
