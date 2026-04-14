"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase";
import { daysUntil, formatDateHuman, computeStreak } from "@/lib/dates";
import type { GoalContext } from "@/lib/types";
import { CardLabel } from "./BentoCard";

export function GoalCardSummary({ context }: { context: GoalContext }) {
  const days = Math.max(0, daysUntil(context.bet_end_date));
  return (
    <div>
      <CardLabel variant="bet">Goal</CardLabel>
      <h3
        className="text-[22px] font-bold leading-tight mb-3"
        style={{ fontFamily: "var(--font-display)" }}
      >
        {context.north_star_text}
      </h3>
      <p className="text-[14px] leading-relaxed opacity-65 mb-4 line-clamp-3">
        {context.bet_text}
      </p>
      <p className="text-[13px] opacity-40">{days} days left</p>
    </div>
  );
}

export function GoalCardDetail({
  userId,
  context,
}: {
  userId: string;
  context: GoalContext;
}) {
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({
    north_star_text: context.north_star_text,
    bet_text: context.bet_text,
    bet_end_date: context.bet_end_date,
  });
  const [stats, setStats] = useState({
    proofsCount: 0,
    fearsLogged: 0,
    fearsSurvived: 0,
    followUpsDone: 0,
  });
  const supabase = createClient();
  const days = Math.max(0, daysUntil(context.bet_end_date));

  useEffect(() => {
    Promise.all([
      supabase
        .from("daily_proofs")
        .select("id", { count: "exact", head: true })
        .eq("user_id", userId),
      supabase
        .from("fear_log")
        .select("survived")
        .eq("user_id", userId),
      supabase
        .from("follow_ups")
        .select("id", { count: "exact", head: true })
        .eq("user_id", userId)
        .eq("contacted", true),
    ]).then(([proofsRes, fearsRes, followUpsRes]: any[]) => {
      const fears: any[] = fearsRes.data || [];
      setStats({
        proofsCount: proofsRes.count || 0,
        fearsLogged: fears.length,
        fearsSurvived: fears.filter((f: any) => f.survived).length,
        followUpsDone: followUpsRes.count || 0,
      });
    });
  }, [supabase, userId]);

  async function save() {
    const { error } = await supabase
      .from("goal_contexts")
      .update({
        north_star_text: form.north_star_text,
        bet_text: form.bet_text,
        bet_end_date: form.bet_end_date,
      })
      .eq("id", context.id);
    if (!error) setEditing(false);
  }

  if (editing) {
    return (
      <div>
        <div className="mb-4">
          <label className="card-label" style={{ color: "#8C7D00" }}>
            Goal title
          </label>
          <textarea
            value={form.north_star_text}
            onChange={(e) =>
              setForm((f) => ({ ...f, north_star_text: e.target.value }))
            }
            className="w-full px-4 py-3 text-[16px] min-h-[80px] resize-none"
          />
        </div>
        <div className="mb-4">
          <label className="card-label" style={{ color: "#8C7D00" }}>
            Measurement
          </label>
          <textarea
            value={form.bet_text}
            onChange={(e) =>
              setForm((f) => ({ ...f, bet_text: e.target.value }))
            }
            className="w-full px-4 py-3 text-[15px] min-h-[120px] resize-none"
          />
        </div>
        <div className="mb-6">
          <label className="card-label" style={{ color: "#8C7D00" }}>
            Deadline
          </label>
          <input
            type="date"
            value={form.bet_end_date}
            onChange={(e) =>
              setForm((f) => ({ ...f, bet_end_date: e.target.value }))
            }
            className="w-full px-4 py-3 text-[15px]"
          />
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
                north_star_text: context.north_star_text,
                bet_text: context.bet_text,
                bet_end_date: context.bet_end_date,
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

      {/* Goal title */}
      <h3
        className="text-[26px] font-bold leading-tight mb-4"
        style={{ fontFamily: "var(--font-display)" }}
      >
        {context.north_star_text}
      </h3>

      {/* Measurement */}
      <p className="text-[16px] leading-relaxed opacity-70 mb-6">
        {context.bet_text}
      </p>

      {/* Deadline */}
      <div className="flex items-baseline gap-2 mb-8 pb-6 border-b border-black/10">
        <span
          className="text-[36px] font-bold"
          style={{ fontFamily: "var(--font-display)" }}
        >
          {days}
        </span>
        <span className="text-[15px] opacity-45">
          days left (due {formatDateHuman(context.bet_end_date)})
        </span>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4">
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
            fears logged ({stats.fearsSurvived} survived)
          </p>
        </div>
        <div className="p-4 rounded-[14px] bg-black/5">
          <p
            className="text-[28px] font-bold"
            style={{ fontFamily: "var(--font-display)" }}
          >
            {stats.followUpsDone}
          </p>
          <p className="text-[12px] opacity-45 mt-1">follow-ups completed</p>
        </div>
      </div>
    </div>
  );
}
