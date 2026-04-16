"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase";
import { getDateFields, formatDateHuman } from "@/lib/dates";
import { COLORS, RAMP } from "@/lib/type-scale";
import EditorialLabel from "./editorial/EditorialLabel";
import type { FearEntry, Goal } from "@/lib/types";
import AnimatedNumber from "./AnimatedNumber";
import { getSetting } from "@/lib/card-settings";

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

export function FearLogCard({
  logged,
  survived,
  weekCount,
  goal,
}: {
  logged: number;
  survived: number;
  weekCount?: number;
  goal?: Goal;
}) {
  const weeklyTarget = goal ? getSetting<number>(goal, "fear_log", "weekly_target", 0) : 0;
  return (
    <div>
      <EditorialLabel>Fear Log</EditorialLabel>
      <div style={{ display: "flex", alignItems: "flex-end", gap: 24, marginTop: 8 }}>
        <div>
          <AnimatedNumber value={logged} className="" style={summaryStat} />
          <p style={{ fontSize: RAMP.xs, color: COLORS.blue, opacity: 0.6, margin: "6px 0 0" }}>
            logged
          </p>
        </div>
        <div>
          <AnimatedNumber value={survived} className="" style={summaryStat} />
          <p style={{ fontSize: RAMP.xs, color: COLORS.blue, opacity: 0.6, margin: "6px 0 0" }}>
            survived
          </p>
        </div>
      </div>
      {weeklyTarget > 0 && weekCount !== undefined && (
        <p style={{ fontSize: RAMP.xs, color: COLORS.blue, opacity: 0.55, margin: "10px 0 0", fontVariantNumeric: "tabular-nums" }}>
          {weekCount}/{weeklyTarget} this week
        </p>
      )}
    </div>
  );
}

export function FearLogDetail({ userId, goalId }: { userId: string; goalId: string }) {
  const [fears, setFears] = useState<FearEntry[]>([]);
  const [input, setInput] = useState("");
  const [survivingId, setSurvivingId] = useState<string | null>(null);
  const [survivalNote, setSurvivalNote] = useState("");
  const supabase = createClient();

  useEffect(() => {
    supabase
      .from("fear_log")
      .select("*")
      .eq("user_id", userId)
      .eq("goal_id", goalId)
      .order("created_at", { ascending: false })
      .limit(50)
      .then(({ data }: any) => { if (data) setFears(data); });
  }, [supabase, userId, goalId]);

  async function submit() {
    const text = input.trim();
    if (!text) return;
    const now = new Date();
    const { entry_date, week_year, month, quarter, year } = getDateFields(now);
    const optimistic: FearEntry = {
      id: crypto.randomUUID(), user_id: userId, goal_id: goalId, text,
      entry_date, week_year, month, quarter, year,
      survived: false, survived_at: null, survived_note: null,
      created_at: now.toISOString(),
    };
    setFears((prev) => [optimistic, ...prev]);
    setInput("");
    const { error } = await supabase.from("fear_log").insert({
      user_id: userId, goal_id: goalId, text, entry_date, week_year, month, quarter, year,
    });
    if (error) setFears((prev) => prev.filter((f) => f.id !== optimistic.id));
  }

  async function markSurvived(id: string) {
    const note = survivalNote.trim();
    const now = new Date().toISOString();
    setFears((prev) => prev.map((f) => f.id === id ? { ...f, survived: true, survived_at: now, survived_note: note || null } : f));
    setSurvivingId(null); setSurvivalNote("");
    await supabase.from("fear_log").update({ survived: true, survived_at: now, survived_note: note || null }).eq("id", id);
  }

  async function deleteFear(id: string) {
    setFears((prev) => prev.filter((f) => f.id !== id));
    await supabase.from("fear_log").delete().eq("id", id);
  }

  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && input.trim()) submit(); }}
          placeholder="What are you afraid of?"
          style={inputStyle}
          autoFocus
        />
        <button
          onClick={submit}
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
          Log fear
        </button>
      </div>

      <div>
        {fears.map((fear, i) => (
          <div
            key={fear.id}
            style={{
              padding: "16px 0",
              borderBottom: i === fears.length - 1 ? "none" : `1px solid ${COLORS.blue}`,
            }}
          >
            <div style={{ display: "flex", alignItems: "flex-start", gap: 8 }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <p style={{ fontSize: RAMP.sm, margin: 0, lineHeight: 1.4 }}>{fear.text}</p>
                <p style={{ fontSize: RAMP.xs, opacity: 0.55, margin: "4px 0 0", fontVariantNumeric: "tabular-nums" }}>
                  {formatDateHuman(fear.entry_date)}
                </p>
              </div>
              <button
                onClick={() => deleteFear(fear.id)}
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
                  opacity: 0.35,
                  flexShrink: 0,
                }}
                className="hover:opacity-100 transition-opacity"
              >
                ×
              </button>
            </div>
            {fear.survived ? (
              <div style={{ marginTop: 10 }}>
                <span
                  style={{
                    display: "inline-block",
                    padding: "4px 10px",
                    border: `1px solid ${COLORS.blue}`,
                    background: COLORS.blue,
                    color: COLORS.bg,
                    fontSize: RAMP.xs,
                    fontWeight: 500,
                  }}
                >
                  Survived
                </span>
                {fear.survived_note && (
                  <p style={{ fontSize: RAMP.xs, opacity: 0.85, margin: "8px 0 0", lineHeight: 1.4 }}>
                    {fear.survived_note}
                  </p>
                )}
              </div>
            ) : survivingId === fear.id ? (
              <div style={{ marginTop: 10 }}>
                <input
                  type="text"
                  value={survivalNote}
                  onChange={(e) => setSurvivalNote(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter") markSurvived(fear.id); }}
                  placeholder="What actually happened?"
                  style={inputStyle}
                  autoFocus
                />
                <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
                  <button
                    onClick={() => markSurvived(fear.id)}
                    style={{
                      padding: "6px 14px",
                      fontSize: RAMP.xs,
                      fontWeight: 700,
                      background: COLORS.blue,
                      color: COLORS.bg,
                      border: "none",
                      cursor: "pointer",
                    }}
                  >
                    Confirm
                  </button>
                  <button
                    onClick={() => { setSurvivingId(null); setSurvivalNote(""); }}
                    style={{
                      padding: "6px 14px",
                      fontSize: RAMP.xs,
                      fontWeight: 500,
                      background: "transparent",
                      color: COLORS.blue,
                      border: `1px solid ${COLORS.blue}`,
                      cursor: "pointer",
                    }}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <button
                onClick={() => setSurvivingId(fear.id)}
                style={{
                  marginTop: 8,
                  fontSize: RAMP.xs,
                  color: COLORS.blue,
                  opacity: 0.75,
                  background: "transparent",
                  border: "none",
                  padding: 0,
                  cursor: "pointer",
                  textDecoration: "underline",
                }}
                className="hover:opacity-100 transition-opacity"
              >
                I survived this
              </button>
            )}
          </div>
        ))}
        {fears.length === 0 && (
          <p style={{ fontSize: RAMP.sm, opacity: 0.45, textAlign: "center", marginTop: 16 }}>
            No fears logged yet.
          </p>
        )}
      </div>
    </div>
  );
}

export default function FearLog({ userId, goalId }: { userId: string; goalId: string }) {
  return <FearLogDetail userId={userId} goalId={goalId} />;
}
