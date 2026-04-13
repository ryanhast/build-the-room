"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase";
import { getDateFields, formatDateHuman } from "@/lib/dates";
import type { FearEntry } from "@/lib/types";

export default function FearLog({ userId }: { userId: string }) {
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

    const { error } = await supabase.from("fear_log").insert({
      user_id: userId,
      text,
      ...fields,
    });

    if (error) {
      setFears((prev) => prev.filter((f) => f.id !== optimistic.id));
    }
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

    const { error } = await supabase
      .from("fear_log")
      .update({
        survived: true,
        survived_at: now,
        survived_note: note || null,
      })
      .eq("id", id);

    if (error) {
      setFears((prev) =>
        prev.map((f) =>
          f.id === id
            ? { ...f, survived: false, survived_at: null, survived_note: null }
            : f
        )
      );
    }
  }

  return (
    <div>
      <h2 className="font-serif text-2xl mb-6">Fear Log</h2>

      <div className="mb-8">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && input.trim()) submit();
          }}
          placeholder="What are you afraid of?"
          className="w-full px-4 py-3 text-sm"
          autoFocus
        />
        <button
          onClick={submit}
          disabled={!input.trim()}
          className="w-full mt-3 bg-accent text-bg px-4 py-3 text-sm font-medium transition-opacity duration-150 hover:opacity-80 disabled:opacity-30"
        >
          Log fear
        </button>
      </div>

      <div className="space-y-4">
        {fears.map((fear) => (
          <div key={fear.id} className="border-b border-border pb-3">
            <p className="text-sm text-text">{fear.text}</p>
            <p className="text-xs text-dim mt-1">
              {formatDateHuman(fear.entry_date)}
            </p>

            {fear.survived ? (
              <div className="mt-2">
                <span className="text-xs text-accent font-medium">
                  Survived
                </span>
                {fear.survived_note && (
                  <p className="text-xs text-dim mt-0.5">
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
                  placeholder="What actually happened? (optional)"
                  className="w-full px-3 py-2 text-xs"
                  autoFocus
                />
                <div className="flex gap-2 mt-2">
                  <button
                    onClick={() => markSurvived(fear.id)}
                    className="bg-accent text-bg px-3 py-1.5 text-xs font-medium transition-opacity duration-150 hover:opacity-80"
                  >
                    Confirm
                  </button>
                  <button
                    onClick={() => {
                      setSurvivingId(null);
                      setSurvivalNote("");
                    }}
                    className="text-dim text-xs px-3 py-1.5 transition-colors duration-150 hover:text-text"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <button
                onClick={() => setSurvivingId(fear.id)}
                className="mt-2 text-xs text-dim transition-colors duration-150 hover:text-accent"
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
