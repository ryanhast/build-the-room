"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { createClient } from "@/lib/supabase";
import { formatDateHuman } from "@/lib/dates";
import type { Milestone } from "@/lib/types";
import { CardLabel } from "./BentoCard";

const CASA_MILESTONES = [
  { name: "Punch list complete", target_date: "2026-05-15", sort_order: 0 },
  { name: "Furnished and styled", target_date: "2026-06-15", sort_order: 1 },
  { name: "Photography shot", target_date: "2026-07-01", sort_order: 2 },
  { name: "Brand identity finalized", target_date: "2026-07-15", sort_order: 3 },
  { name: "Listings live", target_date: "2026-08-01", sort_order: 4 },
  { name: "First booking confirmed", target_date: "2026-09-01", sort_order: 5 },
];

export function MilestoneCard({ milestones }: { milestones: Milestone[] }) {
  const next = milestones.find((m) => !m.completed);
  const completedCount = milestones.filter((m) => m.completed).length;

  return (
    <div>
      <CardLabel variant="job">Milestones</CardLabel>
      {next ? (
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
  const supabase = createClient();

  useEffect(() => {
    supabase
      .from("milestones")
      .select("*")
      .eq("user_id", userId)
      .eq("goal_id", goalId)
      .order("sort_order")
      .then(async ({ data }: any) => {
        if (data && data.length > 0) {
          setMilestones(data);
        } else {
          // Seed milestones if none exist
          const toInsert = CASA_MILESTONES.map((m) => ({
            ...m,
            user_id: userId,
            goal_id: goalId,
          }));
          const { data: seeded } = await supabase
            .from("milestones")
            .insert(toInsert)
            .select()
            .order("sort_order");
          if (seeded) setMilestones(seeded);
        }
      });
  }, [supabase, userId, goalId]);

  async function toggleMilestone(milestone: Milestone) {
    const newCompleted = !milestone.completed;
    setMilestones((prev) =>
      prev.map((m) =>
        m.id === milestone.id
          ? {
              ...m,
              completed: newCompleted,
              completed_at: newCompleted
                ? new Date().toISOString()
                : null,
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

  return (
    <div>
      <div className="space-y-2">
        {milestones.map((m) => {
          const isPast = m.target_date ? new Date(m.target_date) < new Date() && !m.completed : false;
          return (
            <motion.div
              key={m.id}
              animate={m.completed ? { scale: [1, 1.02, 1] } : {}}
              transition={{ duration: 0.2 }}
              className={`flex items-center gap-3 p-4 rounded-[14px] ${
                m.completed ? "bg-black/3 opacity-55" : isPast ? "bg-black/8" : "bg-black/5"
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
                  {m.target_date ? formatDateHuman(m.target_date) : "TBD"}
                  {isPast && " (overdue)"}
                </p>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
