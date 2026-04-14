"use client";

import { useState, useEffect, useRef } from "react";
import { createClient } from "@/lib/supabase";
import {
  formatDateISO,
  formatTime,
  computeStreak,
  getDateFields,
} from "@/lib/dates";
import type { DailyProof as DailyProofType } from "@/lib/types";
import AnimatedNumber from "./AnimatedNumber";
import { CardLabel } from "./BentoCard";

export function DailyProofCard({
  streak,
  todayCount,
}: {
  streak: number;
  todayCount: number;
}) {
  return (
    <div>
      <CardLabel variant="daily">Daily Proof</CardLabel>
      <AnimatedNumber value={streak} className="stat-hero" />
      <p className="card-subtitle">
        {streak === 0 ? "Start your streak" : "day streak"}
      </p>
      {todayCount > 0 && (
        <p className="text-[11px] opacity-35 mt-1">
          {todayCount} logged today
        </p>
      )}
    </div>
  );
}

export function DailyProofDetail({
  userId,
  goalId,
}: {
  userId: string;
  goalId: string;
}) {
  const [proofs, setProofs] = useState<DailyProofType[]>([]);
  const [input, setInput] = useState("");
  const [streak, setStreak] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const supabase = createClient();
  const today = formatDateISO(new Date());

  useEffect(() => {
    supabase
      .from("daily_proofs")
      .select("*")
      .eq("user_id", userId)
      .eq("goal_id", goalId)
      .eq("entry_date", today)
      .order("created_at", { ascending: false })
      .then(({ data }: any) => {
        if (data) setProofs(data);
      });

    supabase
      .from("daily_proofs")
      .select("entry_date")
      .eq("user_id", userId)
      .eq("goal_id", goalId)
      .then(({ data }: any) => {
        if (data) {
          setStreak(computeStreak(data.map((d: any) => d.entry_date)));
        }
      });
  }, [supabase, userId, goalId, today]);

  async function submit() {
    const text = input.trim();
    if (!text) return;
    const now = new Date();
    const { entry_date, week_year, month, quarter, year } = getDateFields(now);
    const optimistic: DailyProofType = {
      id: crypto.randomUUID(),
      user_id: userId,
      goal_id: goalId,
      text,
      entry_date,
      week_year,
      month,
      quarter,
      year,
      created_at: now.toISOString(),
    };
    setProofs((prev) => [optimistic, ...prev]);
    setInput("");
    if (proofs.length === 0) setStreak((s) => s + 1);

    const { error } = await supabase
      .from("daily_proofs")
      .insert({
        user_id: userId,
        goal_id: goalId,
        text,
        entry_date,
        week_year,
        month,
        quarter,
        year,
      });
    if (error) {
      console.error("Failed to insert daily proof:", error);
      setProofs((prev) => prev.filter((p) => p.id !== optimistic.id));
      if (proofs.length === 0) setStreak((s) => s - 1);
    }
    inputRef.current?.focus();
  }

  async function deleteProof(id: string) {
    setProofs((prev) => prev.filter((p) => p.id !== id));
    await supabase.from("daily_proofs").delete().eq("id", id);
  }

  return (
    <div>
      <div className="text-center mb-8">
        <AnimatedNumber value={streak} className="stat-hero" />
        <p className="text-[15px] opacity-50 mt-3">
          {streak === 0 ? "Start your streak" : "day streak"}
        </p>
      </div>

      <div className="mb-6">
        <input
          ref={inputRef}
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && input.trim()) submit();
          }}
          placeholder="What did you do today?"
          className="w-full px-4 py-3 text-[15px]"
          autoFocus
        />
        <button
          onClick={submit}
          disabled={!input.trim()}
          className="w-full mt-3 py-3 text-[15px] font-medium rounded-[14px] bg-black/10 disabled:opacity-30 transition-colors hover:bg-black/15"
        >
          Log proof
        </button>
      </div>

      <div className="space-y-3">
        {proofs.map((proof) => (
          <div key={proof.id} className="flex items-start gap-2 p-4 rounded-[14px] bg-black/5">
            <div className="flex-1 min-w-0">
              <p className="text-[15px]">{proof.text}</p>
              <p className="text-[11px] opacity-35 mt-1.5">
                {formatTime(proof.created_at)}
              </p>
            </div>
            <button onClick={() => deleteProof(proof.id)}
              className="text-[11px] opacity-20 hover:opacity-50 transition-opacity flex-shrink-0 mt-1">
              x
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function DailyProof({ userId, goalId }: { userId: string; goalId: string }) {
  return <DailyProofDetail userId={userId} goalId={goalId} />;
}
