"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase";
import { getDateFields, formatDateHuman } from "@/lib/dates";
import type { FearEntry } from "@/lib/types";
import AnimatedNumber from "./AnimatedNumber";

export function FearLogCard({
  logged,
  survived,
}: {
  logged: number;
  survived: number;
}) {
  return (
    <div>
      <div className="label-pill bg-white/15 mb-3">Fear Log</div>
      <div className="flex items-baseline gap-3">
        <div>
          <AnimatedNumber value={logged} className="stat-number" />
          <p className="text-xs opacity-60 mt-1">logged</p>
        </div>
        <div>
          <AnimatedNumber value={survived} className="stat-number" />
          <p className="text-xs opacity-60 mt-1">survived</p>
        </div>
      </div>
    </div>
  );
}

export function FearLogDetail({ userId }: { userId: string }) {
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
      .order("created_at", { ascending: false })
      .limit(50)
      .then(({ data }) => {
        if (data) setFears(data);
      });
  }, [supabase, userId]);

  async function submit() {
    const text = input.trim();
    if (!text) return;
    const now = new Date();
    const fields = getDateFields(now);
    const optimistic: FearEntry = {
      id: crypto.randomUUID(),
      user_id: userId,
      text,
      ...fields,
      survived: false,
      survived_at: null,
      survived_note: null,
      created_at: now.toISOString(),
    };
    setFears((prev) => [optimistic, ...prev]);
    setInput("");

    const { error } = await supabase
      .from("fear_log")
      .insert({ user_id: userId, text, ...fields });
    if (error) setFears((prev) => prev.filter((f) => f.id !== optimistic.id));
  }

  async function markSurvived(id: string) {
    const note = survivalNote.trim();
    const now = new Date().toISOString();
    setFears((prev) =>
      prev.map((f) =>
        f.id === id
          ? { ...f, survived: true, survived_at: now, survived_note: note || null }
          : f
      )
    );
    setSurvivingId(null);
    setSurvivalNote("");

    await supabase
      .from("fear_log")
      .update({ survived: true, survived_at: now, survived_note: note || null })
      .eq("id", id);
  }

  // Fear detail uses white text on coral - inputs need special treatment
  return (
    <div>
      <div className="mb-6">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && input.trim()) submit();
          }}
          placeholder="What are you afraid of?"
          className="w-full px-4 py-3 text-sm bg-white/10 border-white/15 text-white placeholder:text-white/35"
          autoFocus
        />
        <button
          onClick={submit}
          disabled={!input.trim()}
          className="w-full mt-3 py-3 text-sm font-medium rounded-xl bg-white/15 text-white disabled:opacity-30 transition-colors hover:bg-white/20"
        >
          Log fear
        </button>
      </div>

      <div className="space-y-3">
        {fears.map((fear) => (
          <div key={fear.id} className="p-3 rounded-xl bg-white/10">
            <p className="text-sm">{fear.text}</p>
            <p className="text-xs opacity-60 mt-1">
              {formatDateHuman(fear.entry_date)}
            </p>
            {fear.survived ? (
              <div className="mt-2">
                <span className="label-pill bg-white/20 text-xs">
                  Survived
                </span>
                {fear.survived_note && (
                  <p className="text-xs opacity-70 mt-1">
                    {fear.survived_note}
                  </p>
                )}
              </div>
            ) : survivingId === fear.id ? (
              <div className="mt-2">
                <input
                  type="text"
                  value={survivalNote}
                  onChange={(e) => setSurvivalNote(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") markSurvived(fear.id);
                  }}
                  placeholder="What actually happened?"
                  className="w-full px-3 py-2 text-xs bg-white/10 border-white/15 text-white placeholder:text-white/35"
                  autoFocus
                />
                <div className="flex gap-2 mt-2">
                  <button
                    onClick={() => markSurvived(fear.id)}
                    className="label-pill bg-white/20 cursor-pointer"
                  >
                    Confirm
                  </button>
                  <button
                    onClick={() => {
                      setSurvivingId(null);
                      setSurvivalNote("");
                    }}
                    className="label-pill bg-white/10 cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <button
                onClick={() => setSurvivingId(fear.id)}
                className="mt-2 text-xs opacity-70 hover:opacity-100 transition-opacity"
              >
                I survived this
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

export default function FearLog({ userId }: { userId: string }) {
  return <FearLogDetail userId={userId} />;
}
