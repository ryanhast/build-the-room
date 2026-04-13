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

export default function DailyProof({ userId }: { userId: string }) {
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
      .eq("entry_date", today)
      .order("created_at", { ascending: false })
      .then(({ data }) => {
        if (data) setProofs(data);
      });

    supabase
      .from("daily_proofs")
      .select("entry_date")
      .eq("user_id", userId)
      .then(({ data }) => {
        if (data) {
          const dates = data.map((d) => d.entry_date);
          setStreak(computeStreak(dates));
        }
      });
  }, [supabase, userId, today]);

  async function submit() {
    const text = input.trim();
    if (!text) return;

    const now = new Date();
    const fields = getDateFields(now);
    const optimistic: DailyProofType = {
      id: crypto.randomUUID(),
      user_id: userId,
      text,
      ...fields,
      created_at: now.toISOString(),
    };

    setProofs((prev) => [optimistic, ...prev]);
    setInput("");
    if (proofs.length === 0) setStreak((s) => s + 1);

    const { error } = await supabase.from("daily_proofs").insert({
      user_id: userId,
      text,
      ...fields,
    });

    if (error) {
      setProofs((prev) => prev.filter((p) => p.id !== optimistic.id));
      if (proofs.length === 0) setStreak((s) => s - 1);
    }

    inputRef.current?.focus();
  }

  return (
    <div>
      <div className="text-center mb-8">
        <div className="font-serif text-6xl text-text">{streak}</div>
        <div className="text-dim text-sm mt-1">
          {streak === 0 ? "Start your streak" : "day streak"}
        </div>
      </div>

      <div className="mb-8">
        <input
          ref={inputRef}
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && input.trim()) submit();
          }}
          placeholder="What did you do today?"
          className="w-full px-4 py-3 text-sm"
          autoFocus
        />
        <button
          onClick={submit}
          disabled={!input.trim()}
          className="w-full mt-3 bg-accent text-bg px-4 py-3 text-sm font-medium transition-opacity duration-150 hover:opacity-80 disabled:opacity-30"
        >
          Log proof
        </button>
      </div>

      <div className="space-y-4">
        {proofs.map((proof) => (
          <div key={proof.id} className="border-b border-border pb-3">
            <p className="text-sm text-text">{proof.text}</p>
            <p className="text-xs text-dim mt-1">
              {formatTime(proof.created_at)}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
