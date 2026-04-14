"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { createClient } from "@/lib/supabase";
import { getDateFields } from "@/lib/dates";
import type { Task } from "@/lib/types";
import AnimatedNumber from "./AnimatedNumber";
import { CardLabel } from "./BentoCard";

export function TasksCard({
  pendingCount,
  completedToday,
}: {
  pendingCount: number;
  completedToday: number;
}) {
  return (
    <div>
      <CardLabel variant="weekly">Tasks</CardLabel>
      <AnimatedNumber value={pendingCount} className="stat-number" />
      <p className="card-subtitle">to do</p>
      {completedToday > 0 && (
        <p className="text-[11px] opacity-35 mt-1">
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

    // Optimistic update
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

    // Update the task
    await supabase
      .from("tasks")
      .update({
        completed: newCompleted,
        completed_at: newCompleted ? now.toISOString() : null,
      })
      .eq("id", task.id);

    // Auto-log as daily proof when completing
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
      {/* Add task */}
      <div className="mb-6">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") addTask();
          }}
          placeholder="Add a task..."
          className="w-full px-4 py-3 text-[15px]"
          autoFocus
        />
        <button
          onClick={addTask}
          disabled={!input.trim()}
          className="detail-primary-btn w-full mt-3 py-3 text-[15px] rounded-[14px] disabled:opacity-30 transition-colors"
        >
          Add task
        </button>
      </div>

      {/* Pending tasks */}
      <div className="space-y-2">
        {pending.map((task) => (
          <motion.div
            key={task.id}
            layout
            className="flex items-start gap-3 p-4 rounded-[14px] bg-black/10"
          >
            <button
              onClick={() => toggleTask(task)}
              className="mt-0.5 w-6 h-6 flex-shrink-0 rounded-[5px] border-2 border-black/35 transition-all duration-200 hover:border-black/55"
            />
            <p className="flex-1 text-[15px] min-w-0">{task.text}</p>
            <button
              onClick={() => deleteTask(task.id)}
              className="w-8 h-8 flex items-center justify-center text-[16px] opacity-40 hover:opacity-80 transition-opacity flex-shrink-0 rounded-[8px] hover:bg-black/10"
            >
              x
            </button>
          </motion.div>
        ))}
      </div>

      {pending.length === 0 && completed.length === 0 && (
        <p className="text-[14px] opacity-35 text-center mt-4">
          No tasks yet. Add something to work on.
        </p>
      )}

      {/* Completed tasks */}
      {completed.length > 0 && (
        <div className="mt-6">
          <button
            onClick={() => setShowCompleted(!showCompleted)}
            className="text-[12px] opacity-40 hover:opacity-60 transition-opacity"
          >
            {showCompleted ? "Hide" : "Show"} completed ({completed.length})
          </button>
          {showCompleted && (
            <div className="space-y-2 mt-2">
              {completed.map((task) => (
                <motion.div
                  key={task.id}
                  layout
                  className="flex items-start gap-3 p-4 rounded-[14px] bg-black/5 opacity-55"
                >
                  <button
                    onClick={() => toggleTask(task)}
                    className="mt-0.5 w-6 h-6 flex-shrink-0 rounded-[5px] border-2 bg-[#1a1a1a] border-[#1a1a1a] transition-all duration-200"
                  />
                  <p className="flex-1 text-[14px] line-through min-w-0">
                    {task.text}
                  </p>
                  <button
                    onClick={() => deleteTask(task.id)}
                    className="w-8 h-8 flex items-center justify-center text-[16px] opacity-40 hover:opacity-80 transition-opacity flex-shrink-0 rounded-[8px] hover:bg-black/10"
                  >
                    x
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
