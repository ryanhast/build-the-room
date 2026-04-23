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
import { COLORS, RAMP } from "@/lib/type-scale";
import EditorialLabel from "./editorial/EditorialLabel";
import type { DailyProof as DailyProofType, Goal } from "@/lib/types";
import AnimatedNumber from "./AnimatedNumber";
import { getSetting } from "@/lib/card-settings";

const heroStat: React.CSSProperties = {
  fontSize: RAMP.hero,
  fontWeight: 700,
  color: COLORS.blue,
  lineHeight: 1,
  letterSpacing: "-0.02em",
  fontVariantNumeric: "tabular-nums",
  display: "inline-block",
};

const summaryStat: React.CSSProperties = {
  fontSize: RAMP.display,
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
  fontSize: RAMP.body,
  lineHeight: 1.3,
};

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
      <EditorialLabel>Daily Proof</EditorialLabel>
      <div style={{ marginTop: 8 }}>
        <AnimatedNumber value={streak} className="" style={summaryStat} />
      </div>
      <p style={{ fontSize: RAMP.caption, color: COLORS.blue, margin: "6px 0 0" }}>
        {streak === 0 ? "Start your streak" : "day streak"}
      </p>
      {goal && weekCount !== undefined && (
        <p style={{ fontSize: RAMP.caption, color: COLORS.blue, margin: "6px 0 0", fontVariantNumeric: "tabular-nums" }}>
          {weekCount}/{weeklyTarget} this week
        </p>
      )}
      {!goal && todayCount > 0 && (
        <p style={{ fontSize: RAMP.caption, color: COLORS.blue, margin: "6px 0 0", fontVariantNumeric: "tabular-nums" }}>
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
      <div style={{ textAlign: "center", marginBottom: 32 }}>
        <AnimatedNumber value={streak} className="" style={heroStat} />
        <p style={{ fontSize: RAMP.body, color: COLORS.blue, margin: "12px 0 0" }}>
          {streak === 0 ? "Start your streak" : "day streak"}
        </p>
      </div>

      <div style={{ marginBottom: 24 }}>
        <input
          ref={inputRef}
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && input.trim()) submit();
          }}
          placeholder="What did you do today?"
          style={inputStyle}
        />
        <button
          onClick={submit}
          disabled={!input.trim()}
          style={{
            width: "100%",
            marginTop: 12,
            padding: "12px 16px",
            fontSize: RAMP.body,
            fontWeight: 700,
            background: COLORS.blue,
            color: COLORS.bg,
            border: "none",
            cursor: input.trim() ? "pointer" : "not-allowed",
          }}
        >
          Log proof
        </button>
      </div>

      {todayProofs.length > 0 && (
        <div style={{ marginBottom: 24 }}>
          <EditorialLabel>Today</EditorialLabel>
          <div style={{ marginTop: 8 }}>
            {todayProofs.map((proof, i) => (
              <div
                key={proof.id}
                style={{
                  display: "flex",
                  alignItems: "flex-start",
                  gap: 8,
                  padding: "14px 0",
                  borderBottom:
                    i === todayProofs.length - 1 ? "none" : `1px solid ${COLORS.blue}`,
                }}
              >
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p style={{ fontSize: RAMP.body, margin: 0, lineHeight: 1.4 }}>{proof.text}</p>
                  <p style={{ fontSize: RAMP.caption, margin: "6px 0 0", fontVariantNumeric: "tabular-nums" }}>
                    {formatTime(proof.created_at)}
                  </p>
                </div>
                <button
                  onClick={() => deleteProof(proof.id)}
                  aria-label="Delete"
                  style={{
                    width: 28,
                    height: 28,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: RAMP.body,
                    background: "transparent",
                    color: COLORS.blue,
                    border: "none",
                    cursor: "pointer",
                    flexShrink: 0,
                  }}
                >
                  ×
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {!showHistory ? (
        <button
          onClick={loadHistory}
          style={{
            width: "100%",
            padding: "12px 0",
            fontSize: RAMP.caption,
            color: COLORS.blue,
            background: "transparent",
            border: "none",
            cursor: "pointer",
            textAlign: "center",
          }}
        >
          View history
        </button>
      ) : (
        <div>
          <EditorialLabel>History</EditorialLabel>
          <div style={{ marginTop: 12 }}>
            {historyDates.map((date) => (
              <div key={date} style={{ marginBottom: 20 }}>
                <p style={{ fontSize: RAMP.caption, fontWeight: 500, color: COLORS.blue, margin: "0 0 8px" }}>
                  {formatDateHuman(date)}
                </p>
                <div>
                  {groupedHistory[date].map((proof, i) => (
                    <div
                      key={proof.id}
                      style={{
                        display: "flex",
                        alignItems: "flex-start",
                        gap: 8,
                        padding: "10px 0",
                        borderBottom:
                          i === groupedHistory[date].length - 1 ? "none" : `1px solid ${COLORS.blue}`,
                      }}
                    >
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <p style={{ fontSize: RAMP.body, margin: 0, lineHeight: 1.4 }}>{proof.text}</p>
                        <p style={{ fontSize: RAMP.caption, margin: "4px 0 0", fontVariantNumeric: "tabular-nums" }}>
                          {formatTime(proof.created_at)}
                        </p>
                      </div>
                      <button
                        onClick={() => deleteProof(proof.id)}
                        aria-label="Delete"
                        style={{
                          width: 28,
                          height: 28,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          fontSize: RAMP.body,
                          background: "transparent",
                          color: COLORS.blue,
                          border: "none",
                          cursor: "pointer",
                          flexShrink: 0,
                        }}
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            ))}
            {historyDates.length === 0 && (
              <p style={{ fontSize: RAMP.body, textAlign: "center" }}>
                No past entries yet.
              </p>
            )}
          </div>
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
