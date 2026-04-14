"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { createClient } from "@/lib/supabase";
import { formatDateHuman } from "@/lib/dates";
import type { Milestone } from "@/lib/types";
import { CardLabel } from "./BentoCard";

export function MilestoneCard({ milestones }: { milestones: Milestone[] }) {
  const next = milestones.find((m) => !m.completed);
  const completedCount = milestones.filter((m) => m.completed).length;

  return (
    <div>
      <CardLabel variant="job">Milestones</CardLabel>
      {milestones.length === 0 ? (
        <>
          <p className="stat-number-sm">0</p>
          <p className="card-subtitle">add milestones</p>
        </>
      ) : next ? (
        <>
          <p className="text-[16px] font-medium mb-1">{next.name}</p>
          <p className="text-[13px] opacity-45">
            {next.target_date ? formatDateHuman(next.target_date) : "TBD"}
          </p>
          <p className="text-[11px] opacity-30 mt-2">
            {completedCount}/{milestones.length} complete
          </p>
        </>
      ) : (
        <>
          <p className="stat-number-sm">{completedCount}</p>
          <p className="card-subtitle">all milestones complete</p>
        </>
      )}
    </div>
  );
}

export function MilestoneDetail({
  userId,
  goalId,
}: {
  userId: string;
  goalId: string;
}) {
  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: "", target_date: "" });
  const supabase = createClient();

  useEffect(() => {
    supabase
      .from("milestones")
      .select("*")
      .eq("user_id", userId)
      .eq("goal_id", goalId)
      .order("sort_order")
      .order("target_date")
      .then(({ data }: any) => {
        if (data) setMilestones(data);
      });
  }, [supabase, userId, goalId]);

  async function addMilestone() {
    const name = form.name.trim();
    if (!name) return;
    const optimistic: Milestone = {
      id: crypto.randomUUID(),
      user_id: userId,
      goal_id: goalId,
      name,
      target_date: form.target_date || null,
      actual_date: null,
      completed: false,
      sort_order: milestones.length,
      notes: null,
      created_at: new Date().toISOString(),
    };
    setMilestones((prev) => [...prev, optimistic]);
    setForm({ name: "", target_date: "" });
    setShowForm(false);

    const { error } = await supabase.from("milestones").insert({
      user_id: userId,
      goal_id: goalId,
      name,
      target_date: form.target_date || null,
      sort_order: milestones.length,
    });
    if (error) setMilestones((prev) => prev.filter((m) => m.id !== optimistic.id));
  }

  async function toggleMilestone(milestone: Milestone) {
    const newCompleted = !milestone.completed;
    setMilestones((prev) =>
      prev.map((m) =>
        m.id === milestone.id
          ? {
              ...m,
              completed: newCompleted,
              completed_at: newCompleted ? new Date().toISOString() : null,
            }
          : m
      )
    );
    await supabase
      .from("milestones")
      .update({
        completed: newCompleted,
        completed_at: newCompleted ? new Date().toISOString() : null,
      })
      .eq("id", milestone.id);
  }

  async function deleteMilestone(id: string) {
    setMilestones((prev) => prev.filter((m) => m.id !== id));
    await supabase.from("milestones").delete().eq("id", id);
  }

  return (
    <div>
      {!showForm && (
        <button
          onClick={() => setShowForm(true)}
          className="w-full py-3 mb-4 text-[14px] font-medium rounded-[14px] bg-black/8 hover:bg-black/12 transition-colors"
        >
          + Add milestone
        </button>
      )}

      {showForm && (
        <div className="mb-5 p-4 rounded-[14px] bg-black/5">
          <input
            value={form.name}
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            placeholder="Milestone name"
            className="w-full px-3 py-2.5 text-[15px] mb-2"
          />
          <input
            type="date"
            value={form.target_date}
            onChange={(e) =>
              setForm((f) => ({ ...f, target_date: e.target.value }))
            }
            className="w-full px-3 py-2.5 text-[14px] mb-3"
          />
          <div className="flex gap-2">
            <button
              onClick={addMilestone}
              disabled={!form.name.trim()}
              className="label-pill bg-black/12 cursor-pointer disabled:opacity-30"
            >
              Save
            </button>
            <button
              onClick={() => {
                setShowForm(false);
                setForm({ name: "", target_date: "" });
              }}
              className="label-pill bg-black/5 cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      <div className="space-y-2">
        {milestones.map((m) => {
          const isPast = m.target_date
            ? new Date(m.target_date) < new Date() && !m.completed
            : false;
          return (
            <motion.div
              key={m.id}
              animate={m.completed ? { scale: [1, 1.02, 1] } : {}}
              transition={{ duration: 0.2 }}
              className={`flex items-center gap-3 p-4 rounded-[14px] ${
                m.completed
                  ? "bg-black/3 opacity-55"
                  : isPast
                    ? "bg-black/8"
                    : "bg-black/5"
              }`}
            >
              <button
                onClick={() => toggleMilestone(m)}
                className={`w-5 h-5 flex-shrink-0 rounded-[4px] border-2 transition-all duration-200 ${
                  m.completed
                    ? "bg-[#1a1a1a] border-[#1a1a1a]"
                    : "border-black/20"
                }`}
              />
              <div className="flex-1 min-w-0">
                <p
                  className={`text-[15px] ${m.completed ? "line-through opacity-60" : ""}`}
                >
                  {m.name}
                </p>
                <p className="text-[12px] opacity-40">
                  {m.target_date ? formatDateHuman(m.target_date) : "No date"}
                  {isPast && " (overdue)"}
                </p>
              </div>
              <button
                onClick={() => deleteMilestone(m.id)}
                className="w-8 h-8 flex items-center justify-center text-[16px] opacity-25 hover:opacity-60 transition-opacity flex-shrink-0 rounded-[8px] hover:bg-black/8"
              >
                x
              </button>
            </motion.div>
          );
        })}
      </div>

      {milestones.length === 0 && !showForm && (
        <p className="text-[14px] opacity-35 text-center mt-4">
          No milestones yet. Add your first one.
        </p>
      )}
    </div>
  );
}
