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

export function DailyProofCard({
  streak,
  todayCount,
}: {
  streak: number;
  todayCount: number;
}) {
  return (
    <div>
      <div className="label-pill bg-black/8 mb-3">Daily Proof</div>
      <AnimatedNumber value={streak} className="stat-number-lg" />
      <p className="text-sm opacity-60 mt-2">
        {streak === 0 ? "Start your streak" : "day streak"}
      </p>
      {todayCount > 0 && (
        <p className="text-xs opacity-40 mt-1">
          {todayCount} logged today
        </p>
      )}
    </div>
  );
}

export function DailyProofDetail({ userId }: { userId: string }) {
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
          setStreak(computeStreak(data.map((d) => d.entry_date)));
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

    const { error } = await supabase
      .from("daily_proofs")
      .insert({ user_id: userId, text, ...fields });
    if (error) {
      setProofs((prev) => prev.filter((p) => p.id !== optimistic.id));
      if (proofs.length === 0) setStreak((s) => s - 1);
    }
    inputRef.current?.focus();
  }

  return (
    <div>
      <div className="text-center mb-8">
        <AnimatedNumber value={streak} className="stat-number-lg" />
        <p className="text-sm opacity-60 mt-2">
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
          className="w-full px-4 py-3 text-sm"
          autoFocus
        />
        <button
          onClick={submit}
          disabled={!input.trim()}
          className="w-full mt-3 py-3 text-sm font-medium rounded-xl bg-black/10 disabled:opacity-30 transition-colors hover:bg-black/15"
        >
          Log proof
        </button>
      </div>

      <div className="space-y-3">
        {proofs.map((proof) => (
          <div key={proof.id} className="p-3 rounded-xl bg-black/5">
            <p className="text-sm">{proof.text}</p>
            <p className="text-xs opacity-40 mt-1">
              {formatTime(proof.created_at)}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

// Backwards compat default export
export default function DailyProof({ userId }: { userId: string }) {
  return <DailyProofDetail userId={userId} />;
}
