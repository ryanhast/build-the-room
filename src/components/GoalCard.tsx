"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase";
import { daysUntil, formatDateHuman } from "@/lib/dates";
import type { Goal } from "@/lib/types";
import { CardLabel } from "./BentoCard";

export function GoalCardSummary({ goal }: { goal: Goal }) {
  const days = goal.deadline ? Math.max(0, daysUntil(goal.deadline)) : null;
  return (
    <div>
      <CardLabel variant="bet">Goal</CardLabel>
      <h3
        className="text-[22px] font-bold leading-tight mb-3"
        style={{ fontFamily: "var(--font-display)" }}
      >
        {goal.title}
      </h3>
      {goal.measurement && (
        <p className="text-[14px] leading-relaxed opacity-65 mb-4 line-clamp-3">
          {goal.measurement}
        </p>
      )}
      {days !== null && (
        <p className="text-[13px] opacity-40">{days} days left</p>
      )}
    </div>
  );
}

export function GoalCardDetail({
  userId,
  goal,
  onGoalUpdated,
  onArchive,
}: {
  userId: string;
  goal: Goal;
  onGoalUpdated?: (goal: Goal) => void;
  onArchive?: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({
    title: goal.title,
    short_name: goal.short_name || "",
    measurement: goal.measurement || "",
    deadline: goal.deadline || "",
    enabled_cards: goal.enabled_cards || [],
  });
  const [stats, setStats] = useState({
    proofsCount: 0,
    fearsLogged: 0,
    fearsSurvived: 0,
    followUpsDone: 0,
  });
  const [confirmArchive, setConfirmArchive] = useState(false);
  const supabase = createClient();
  const days = goal.deadline ? Math.max(0, daysUntil(goal.deadline)) : null;

  useEffect(() => {
    Promise.all([
      supabase
        .from("daily_proofs")
        .select("id", { count: "exact", head: true })
        .eq("user_id", userId)
        .eq("goal_id", goal.id),
      supabase
        .from("fear_log")
        .select("survived")
        .eq("user_id", userId)
        .eq("goal_id", goal.id),
      supabase
        .from("follow_ups")
        .select("id", { count: "exact", head: true })
        .eq("user_id", userId)
        .eq("goal_id", goal.id)
        .eq("completed", true),
    ]).then(([proofsRes, fearsRes, followUpsRes]: any[]) => {
      const fears: any[] = fearsRes.data || [];
      setStats({
        proofsCount: proofsRes.count || 0,
        fearsLogged: fears.length,
        fearsSurvived: fears.filter((f: any) => f.survived).length,
        followUpsDone: followUpsRes.count || 0,
      });
    });
  }, [supabase, userId, goal.id]);

  function toggleCard(id: string) {
    setForm((f) => ({
      ...f,
      enabled_cards: f.enabled_cards.includes(id as any)
        ? f.enabled_cards.filter((c) => c !== id)
        : [...f.enabled_cards, id as any],
    }));
  }

  async function save() {
    const { data, error } = await supabase
      .from("goals")
      .update({
        title: form.title,
        short_name: form.short_name || null,
        measurement: form.measurement || null,
        deadline: form.deadline || null,
        enabled_cards: form.enabled_cards,
      })
      .eq("id", goal.id)
      .select()
      .single();
    if (!error && data) {
      setEditing(false);
      onGoalUpdated?.(data);
    }
  }

  async function archiveGoal() {
    await supabase
      .from("goals")
      .update({ active: false, archived_at: new Date().toISOString() })
      .eq("id", goal.id);
    onArchive?.();
  }

  if (editing) {
    return (
      <div>
        <div className="mb-4">
          <label
            className="text-[11px] font-semibold uppercase tracking-[0.08em] opacity-45 block mb-2"
          >
            Goal title
          </label>
          <textarea
            value={form.title}
            onChange={(e) =>
              setForm((f) => ({ ...f, title: e.target.value }))
            }
            className="w-full px-4 py-3 text-[16px] min-h-[80px] resize-none"
          />
        </div>
        <div className="mb-4">
          <label className="text-[11px] font-semibold uppercase tracking-[0.08em] opacity-45 block mb-2">
            Tab name
          </label>
          <input
            value={form.short_name}
            onChange={(e) => setForm((f) => ({ ...f, short_name: e.target.value }))}
            placeholder="Short name for tab (e.g. Career)"
            className="w-full px-4 py-3 text-[15px]"
            maxLength={20}
          />
        </div>
        <div className="mb-4">
          <label
            className="text-[11px] font-semibold uppercase tracking-[0.08em] opacity-45 block mb-2"
          >
            Measurement
          </label>
          <textarea
            value={form.measurement}
            onChange={(e) =>
              setForm((f) => ({ ...f, measurement: e.target.value }))
            }
            className="w-full px-4 py-3 text-[15px] min-h-[120px] resize-none"
          />
        </div>
        <div className="mb-6">
          <label
            className="text-[11px] font-semibold uppercase tracking-[0.08em] opacity-45 block mb-2"
          >
            Deadline
          </label>
          <input
            type="date"
            value={form.deadline}
            onChange={(e) =>
              setForm((f) => ({ ...f, deadline: e.target.value }))
            }
            className="w-full px-4 py-3 text-[15px]"
          />
        </div>
        <div className="mb-6">
          <label className="text-[11px] font-semibold uppercase tracking-[0.08em] opacity-45 block mb-3">
            Enabled cards
          </label>
          <div className="flex flex-wrap gap-2">
            {["daily_proof", "fear_log", "follow_ups", "networking", "jobs", "events", "milestones"].map((card) => {
              const labels: Record<string, string> = {
                daily_proof: "Daily Proof", fear_log: "Fear Log", follow_ups: "Follow Ups",
                networking: "Networking", jobs: "Jobs", events: "Events", milestones: "Milestones",
              };
              const isOn = form.enabled_cards.includes(card as any);
              return (
                <button key={card} onClick={() => toggleCard(card)}
                  className={`label-pill cursor-pointer transition-colors ${isOn ? "bg-black/15" : "bg-black/5 opacity-40"}`}>
                  {labels[card]}
                </button>
              );
            })}
          </div>
        </div>
        <div className="flex gap-2">
          <button
            onClick={save}
            className="px-5 py-2.5 text-[14px] font-medium rounded-[10px] bg-black/12"
          >
            Save
          </button>
          <button
            onClick={() => {
              setEditing(false);
              setForm({
                title: goal.title,
                short_name: goal.short_name || "",
                measurement: goal.measurement || "",
                deadline: goal.deadline || "",
                enabled_cards: goal.enabled_cards || [],
              });
            }}
            className="px-4 py-2.5 text-[14px] opacity-45"
          >
            Cancel
          </button>
        </div>
      </div>
    );
  }

  return (
    <div>
      {/* Edit button */}
      <div className="flex justify-end mb-4">
        <button
          onClick={() => setEditing(true)}
          className="w-9 h-9 flex items-center justify-center rounded-full bg-black/8"
        >
          <svg
            width="14"
            height="14"
            viewBox="0 0 14 14"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M10 1.5l2.5 2.5L4.5 12H2v-2.5L10 1.5z" />
          </svg>
        </button>
      </div>

      <h3
        className="text-[26px] font-bold leading-tight mb-4"
        style={{ fontFamily: "var(--font-display)" }}
      >
        {goal.title}
      </h3>

      {goal.measurement && (
        <p className="text-[16px] leading-relaxed opacity-70 mb-6">
          {goal.measurement}
        </p>
      )}

      {days !== null && (
        <div className="flex items-baseline gap-2 mb-8 pb-6 border-b border-black/10">
          <span
            className="text-[36px] font-bold"
            style={{ fontFamily: "var(--font-display)" }}
          >
            {days}
          </span>
          <span className="text-[15px] opacity-45">
            days left{goal.deadline ? ` (due ${formatDateHuman(goal.deadline)})` : ""}
          </span>
        </div>
      )}

      <div className="grid grid-cols-2 gap-4 mb-8">
        <div className="p-4 rounded-[14px] bg-black/5">
          <p
            className="text-[28px] font-bold"
            style={{ fontFamily: "var(--font-display)" }}
          >
            {stats.proofsCount}
          </p>
          <p className="text-[12px] opacity-45 mt-1">proofs logged</p>
        </div>
        <div className="p-4 rounded-[14px] bg-black/5">
          <p
            className="text-[28px] font-bold"
            style={{ fontFamily: "var(--font-display)" }}
          >
            {stats.fearsLogged}
          </p>
          <p className="text-[12px] opacity-45 mt-1">
            fears ({stats.fearsSurvived} survived)
          </p>
        </div>
        <div className="p-4 rounded-[14px] bg-black/5">
          <p
            className="text-[28px] font-bold"
            style={{ fontFamily: "var(--font-display)" }}
          >
            {stats.followUpsDone}
          </p>
          <p className="text-[12px] opacity-45 mt-1">follow-ups done</p>
        </div>
      </div>

      {/* Archive */}
      <div className="pt-6 border-t border-black/10">
        {confirmArchive ? (
          <div>
            <p className="text-[14px] opacity-60 mb-3">
              Archive this goal? It will be hidden from the dashboard but all data is preserved.
            </p>
            <div className="flex gap-2">
              <button
                onClick={archiveGoal}
                className="px-4 py-2 text-[13px] rounded-[10px] bg-black/15"
              >
                Yes, archive
              </button>
              <button
                onClick={() => setConfirmArchive(false)}
                className="px-4 py-2 text-[13px] opacity-45"
              >
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <button
            onClick={() => setConfirmArchive(true)}
            className="text-[12px] opacity-30 hover:opacity-50 transition-opacity"
          >
            Archive this goal
          </button>
        )}
      </div>
    </div>
  );
}
