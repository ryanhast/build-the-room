"use client";

import { useState, useEffect, useRef } from "react";
import { createClient } from "@/lib/supabase";
import {
  formatDateISO,
  formatTime,
  formatDateHuman,
  computeStreak,
  getDateFields,
} from "@/lib/dates";
import type { DailyProof as DailyProofType, Goal } from "@/lib/types";
import AnimatedNumber from "./AnimatedNumber";
import { CardLabel } from "./BentoCard";
import { getSetting } from "@/lib/card-settings";

export function DailyProofCard({
  streak,
  todayCount,
  weekCount,
  goal,
}: {
  streak: number;
  todayCount: number;
  weekCount?: number;
  goal?: Goal;
}) {
  const weeklyTarget = goal ? getSetting<number>(goal, "daily_proof", "weekly_target", 7) : 7;
  return (
    <div>
      <CardLabel variant="daily">Daily Proof</CardLabel>
      <AnimatedNumber value={streak} className="stat-hero" />
      <p className="card-subtitle">
        {streak === 0 ? "Start your streak" : "day streak"}
      </p>
      {goal && weekCount !== undefined && (
        <p className="text-[11px] opacity-35 mt-1">
          {weekCount}/{weeklyTarget} this week
        </p>
      )}
      {!goal && todayCount > 0 && (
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
  const [todayProofs, setTodayProofs] = useState<DailyProofType[]>([]);
  const [allProofs, setAllProofs] = useState<DailyProofType[]>([]);
  const [input, setInput] = useState("");
  const [streak, setStreak] = useState(0);
  const [showHistory, setShowHistory] = useState(false);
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
        if (data) setTodayProofs(data);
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

  function loadHistory() {
    supabase
      .from("daily_proofs")
      .select("*")
      .eq("user_id", userId)
      .eq("goal_id", goalId)
      .neq("entry_date", today)
      .order("entry_date", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(200)
      .then(({ data }: any) => {
        if (data) setAllProofs(data);
      });
    setShowHistory(true);
  }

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
    setTodayProofs((prev) => [optimistic, ...prev]);
    setInput("");
    if (todayProofs.length === 0) setStreak((s) => s + 1);

    const { error } = await supabase.from("daily_proofs").insert({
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
      setTodayProofs((prev) => prev.filter((p) => p.id !== optimistic.id));
      if (todayProofs.length === 0) setStreak((s) => s - 1);
    }
  }

  async function deleteProof(id: string) {
    setTodayProofs((prev) => prev.filter((p) => p.id !== id));
    setAllProofs((prev) => prev.filter((p) => p.id !== id));
    await supabase.from("daily_proofs").delete().eq("id", id);
  }

  // Group history proofs by date
  const groupedHistory: Record<string, DailyProofType[]> = {};
  for (const proof of allProofs) {
    if (!groupedHistory[proof.entry_date]) {
      groupedHistory[proof.entry_date] = [];
    }
    groupedHistory[proof.entry_date].push(proof);
  }
  const historyDates = Object.keys(groupedHistory).sort().reverse();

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
        />
        <button
          onClick={submit}
          disabled={!input.trim()}
          className="w-full mt-3 py-3 text-[15px] font-medium rounded-[14px] bg-black/10 disabled:opacity-30 transition-colors hover:bg-black/15"
        >
          Log proof
        </button>
      </div>

      {/* Today's proofs */}
      {todayProofs.length > 0 && (
        <div className="mb-6">
          <p className="text-[11px] font-semibold uppercase tracking-[0.08em] opacity-40 mb-3">
            Today
          </p>
          <div className="space-y-2">
            {todayProofs.map((proof) => (
              <div
                key={proof.id}
                className="flex items-start gap-2 p-4 rounded-[14px] bg-black/5"
              >
                <div className="flex-1 min-w-0">
                  <p className="text-[15px]">{proof.text}</p>
                  <p className="text-[11px] opacity-35 mt-1.5">
                    {formatTime(proof.created_at)}
                  </p>
                </div>
                <button
                  onClick={() => deleteProof(proof.id)}
                  className="w-8 h-8 flex items-center justify-center text-[16px] opacity-25 hover:opacity-60 transition-opacity flex-shrink-0 rounded-[8px] hover:bg-black/8"
                >
                  x
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* History */}
      {!showHistory ? (
        <button
          onClick={loadHistory}
          className="w-full py-3 text-[13px] opacity-40 hover:opacity-60 transition-opacity text-center"
        >
          View history
        </button>
      ) : (
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.08em] opacity-40 mb-3">
            History
          </p>
          {historyDates.map((date) => (
            <div key={date} className="mb-5">
              <p className="text-[13px] font-medium opacity-55 mb-2">
                {formatDateHuman(date)}
              </p>
              <div className="space-y-2">
                {groupedHistory[date].map((proof) => (
                  <div
                    key={proof.id}
                    className="flex items-start gap-2 p-3 rounded-[14px] bg-black/4"
                  >
                    <div className="flex-1 min-w-0">
                      <p className="text-[14px] opacity-70">{proof.text}</p>
                      <p className="text-[10px] opacity-25 mt-1">
                        {formatTime(proof.created_at)}
                      </p>
                    </div>
                    <button
                      onClick={() => deleteProof(proof.id)}
                      className="w-8 h-8 flex items-center justify-center text-[16px] opacity-20 hover:opacity-50 transition-opacity flex-shrink-0 rounded-[8px] hover:bg-black/8"
                    >
                      x
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ))}
          {historyDates.length === 0 && (
            <p className="text-[14px] opacity-30 text-center">
              No past entries yet.
            </p>
          )}
        </div>
      )}
    </div>
  );
}

export default function DailyProof({
  userId,
  goalId,
}: {
  userId: string;
  goalId: string;
}) {
  return <DailyProofDetail userId={userId} goalId={goalId} />;
}
