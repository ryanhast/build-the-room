"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase";
import { getDateFields, formatDateHuman } from "@/lib/dates";
import type { FearEntry, Goal } from "@/lib/types";
import AnimatedNumber from "./AnimatedNumber";
import { CardLabel } from "./BentoCard";
import { getSetting } from "@/lib/card-settings";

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
      <CardLabel variant="fear">Fear Log</CardLabel>
      <div className="flex items-end gap-4">
        <div>
          <AnimatedNumber value={logged} className="stat-number" />
          <p className="text-[11px] opacity-60 mt-1">logged</p>
        </div>
        <div>
          <AnimatedNumber value={survived} className="stat-number" />
          <p className="text-[11px] opacity-60 mt-1">survived</p>
        </div>
      </div>
      {weeklyTarget > 0 && weekCount !== undefined && (
        <p className="text-[11px] opacity-60 mt-2">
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
      <div className="mb-6">
        <input type="text" value={input} onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && input.trim()) submit(); }}
          placeholder="What are you afraid of?"
          className="w-full px-4 py-3 text-[15px] bg-white/10 border-white/15 text-white placeholder:text-white/40 rounded-[14px]" autoFocus />
        <button onClick={submit} disabled={!input.trim()}
          className="w-full mt-3 py-3 text-[15px] font-medium rounded-[14px] bg-white/15 text-white disabled:opacity-30 transition-colors hover:bg-white/20">
          Log fear
        </button>
      </div>
      <div className="space-y-3">
        {fears.map((fear) => (
          <div key={fear.id} className="p-4 rounded-[14px] bg-white/12">
            <div className="flex items-start gap-2">
              <div className="flex-1 min-w-0">
                <p className="text-[15px]">{fear.text}</p>
                <p className="text-[11px] opacity-65 mt-1">{formatDateHuman(fear.entry_date)}</p>
              </div>
              <button onClick={() => deleteFear(fear.id)} className="w-8 h-8 flex items-center justify-center text-[16px] opacity-40 hover:opacity-80 transition-opacity flex-shrink-0 rounded-[8px] hover:bg-white/10">x</button>
            </div>
            {fear.survived ? (
              <div className="mt-2">
                <span className="label-pill bg-white/20 text-[10px]">Survived</span>
                {fear.survived_note && <p className="text-[12px] opacity-80 mt-1">{fear.survived_note}</p>}
              </div>
            ) : survivingId === fear.id ? (
              <div className="mt-2">
                <input type="text" value={survivalNote} onChange={(e) => setSurvivalNote(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter") markSurvived(fear.id); }}
                  placeholder="What actually happened?"
                  className="w-full px-3 py-2 text-[13px] bg-white/10 border-white/15 text-white placeholder:text-white/40 rounded-[10px]" autoFocus />
                <div className="flex gap-2 mt-2">
                  <button onClick={() => markSurvived(fear.id)} className="label-pill bg-white/20 cursor-pointer">Confirm</button>
                  <button onClick={() => { setSurvivingId(null); setSurvivalNote(""); }} className="label-pill bg-white/10 cursor-pointer">Cancel</button>
                </div>
              </div>
            ) : (
              <button onClick={() => setSurvivingId(fear.id)} className="mt-2 text-[12px] opacity-80 hover:opacity-100 transition-opacity">I survived this</button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

export default function FearLog({ userId, goalId }: { userId: string; goalId: string }) {
  return <FearLogDetail userId={userId} goalId={goalId} />;
}
