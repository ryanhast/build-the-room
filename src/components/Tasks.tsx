"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { createClient } from "@/lib/supabase";
import { getDateFields } from "@/lib/dates";
import { COLORS, RAMP } from "@/lib/type-scale";
import EditorialLabel from "./editorial/EditorialLabel";
import type { Task } from "@/lib/types";
import AnimatedNumber from "./AnimatedNumber";

const summaryStat: React.CSSProperties = {
  fontSize: RAMP.xl,
  fontWeight: 700,
  color: COLORS.blue,
  lineHeight: 1,
  letterSpacing: "-0.02em",
  fontVariantNumeric: "tabular-nums",
  display: "inline-block",
};

const inputStyle: React.CSSProperties = {
  width: "100%",
  padding: "10px 12px",
  fontSize: RAMP.sm,
  lineHeight: 1.3,
};

function Checkbox({ checked, onClick }: { checked: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      aria-label={checked ? "Mark incomplete" : "Mark complete"}
      aria-pressed={checked}
      style={{
        marginTop: 2,
        width: 18,
        height: 18,
        flexShrink: 0,
        border: `1.5px solid ${COLORS.blue}`,
        background: checked ? COLORS.blue : "transparent",
        cursor: "pointer",
        padding: 0,
        borderRadius: 0,
      }}
    />
  );
}

export function TasksCard({
  pendingCount,
  completedToday,
}: {
  pendingCount: number;
  completedToday: number;
}) {
  return (
    <div>
      <EditorialLabel>Tasks</EditorialLabel>
      <div style={{ marginTop: 8 }}>
        <AnimatedNumber value={pendingCount} className="" style={summaryStat} />
      </div>
      <p style={{ fontSize: RAMP.xs, color: COLORS.blue, opacity: 0.6, margin: "6px 0 0" }}>
        to do
      </p>
      {completedToday > 0 && (
        <p style={{ fontSize: RAMP.xs, color: COLORS.blue, opacity: 0.45, margin: "6px 0 0", fontVariantNumeric: "tabular-nums" }}>
          {completedToday} done today
        </p>
      )}
    </div>
  );
}

export function TasksDetail({
  userId,
  goalId,
}: {
  userId: string;
  goalId: string;
}) {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [input, setInput] = useState("");
  const [showCompleted, setShowCompleted] = useState(false);
  const supabase = createClient();

  useEffect(() => {
    supabase
      .from("tasks")
      .select("*")
      .eq("user_id", userId)
      .eq("goal_id", goalId)
      .order("completed", { ascending: true })
      .order("created_at", { ascending: false })
      .then(({ data }: any) => {
        if (data) setTasks(data);
      });
  }, [supabase, userId, goalId]);

  async function addTask() {
    const text = input.trim();
    if (!text) return;
    const optimistic: Task = {
      id: crypto.randomUUID(),
      user_id: userId,
      goal_id: goalId,
      text,
      completed: false,
      completed_at: null,
      sort_order: 0,
      created_at: new Date().toISOString(),
    };
    setTasks((prev) => [optimistic, ...prev]);
    setInput("");

    const { error } = await supabase.from("tasks").insert({
      user_id: userId,
      goal_id: goalId,
      text,
    });
    if (error) setTasks((prev) => prev.filter((t) => t.id !== optimistic.id));
  }

  async function toggleTask(task: Task) {
    const newCompleted = !task.completed;
    const now = new Date();

    setTasks((prev) =>
      prev.map((t) =>
        t.id === task.id
          ? {
              ...t,
              completed: newCompleted,
              completed_at: newCompleted ? now.toISOString() : null,
            }
          : t
      )
    );

    await supabase
      .from("tasks")
      .update({
        completed: newCompleted,
        completed_at: newCompleted ? now.toISOString() : null,
      })
      .eq("id", task.id);

    if (newCompleted) {
      const { entry_date, week_year, month, quarter, year } = getDateFields(now);
      await supabase.from("daily_proofs").insert({
        user_id: userId,
        goal_id: goalId,
        text: task.text,
        entry_date,
        week_year,
        month,
        quarter,
        year,
      });
    }
  }

  async function deleteTask(id: string) {
    setTasks((prev) => prev.filter((t) => t.id !== id));
    await supabase.from("tasks").delete().eq("id", id);
  }

  const pending = tasks.filter((t) => !t.completed);
  const completed = tasks.filter((t) => t.completed);

  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") addTask();
          }}
          placeholder="Add a task..."
          style={inputStyle}
          autoFocus
        />
        <button
          onClick={addTask}
          disabled={!input.trim()}
          style={{
            width: "100%",
            marginTop: 12,
            padding: "12px 16px",
            fontSize: RAMP.sm,
            fontWeight: 700,
            background: COLORS.blue,
            color: COLORS.bg,
            border: "none",
            cursor: input.trim() ? "pointer" : "not-allowed",
            opacity: input.trim() ? 1 : 0.3,
          }}
        >
          Add task
        </button>
      </div>

      <div>
        {pending.map((task, i) => (
          <motion.div
            key={task.id}
            layout
            style={{
              display: "flex",
              alignItems: "flex-start",
              gap: 12,
              padding: "14px 0",
              borderBottom: i === pending.length - 1 ? "none" : `1px solid ${COLORS.blue}`,
            }}
          >
            <Checkbox checked={false} onClick={() => toggleTask(task)} />
            <p style={{ flex: 1, fontSize: RAMP.sm, margin: 0, lineHeight: 1.4, minWidth: 0 }}>
              {task.text}
            </p>
            <button
              onClick={() => deleteTask(task.id)}
              aria-label="Delete"
              style={{
                width: 28,
                height: 28,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: RAMP.sm,
                background: "transparent",
                color: COLORS.blue,
                border: "none",
                cursor: "pointer",
                opacity: 0.4,
                flexShrink: 0,
              }}
              className="hover:opacity-100 transition-opacity"
            >
              ×
            </button>
          </motion.div>
        ))}
      </div>

      {pending.length === 0 && completed.length === 0 && (
        <p style={{ fontSize: RAMP.sm, opacity: 0.45, textAlign: "center", marginTop: 16 }}>
          No tasks yet. Add something to work on.
        </p>
      )}

      {completed.length > 0 && (
        <div style={{ marginTop: 24 }}>
          <button
            onClick={() => setShowCompleted(!showCompleted)}
            style={{
              fontSize: RAMP.xs,
              opacity: 0.55,
              background: "transparent",
              color: COLORS.blue,
              border: "none",
              padding: 0,
              cursor: "pointer",
            }}
            className="hover:opacity-100 transition-opacity"
          >
            {showCompleted ? "Hide" : "Show"} completed ({completed.length})
          </button>
          {showCompleted && (
            <div style={{ marginTop: 12 }}>
              {completed.map((task, i) => (
                <motion.div
                  key={task.id}
                  layout
                  style={{
                    display: "flex",
                    alignItems: "flex-start",
                    gap: 12,
                    padding: "12px 0",
                    borderBottom: i === completed.length - 1 ? "none" : `1px solid ${COLORS.blue}`,
                    opacity: 0.55,
                  }}
                >
                  <Checkbox checked={true} onClick={() => toggleTask(task)} />
                  <p
                    style={{
                      flex: 1,
                      fontSize: RAMP.sm,
                      margin: 0,
                      lineHeight: 1.4,
                      minWidth: 0,
                      textDecoration: "line-through",
                    }}
                  >
                    {task.text}
                  </p>
                  <button
                    onClick={() => deleteTask(task.id)}
                    aria-label="Delete"
                    style={{
                      width: 28,
                      height: 28,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: RAMP.sm,
                      background: "transparent",
                      color: COLORS.blue,
                      border: "none",
                      cursor: "pointer",
                      opacity: 0.4,
                      flexShrink: 0,
                    }}
                    className="hover:opacity-100 transition-opacity"
                  >
                    ×
                  </button>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
