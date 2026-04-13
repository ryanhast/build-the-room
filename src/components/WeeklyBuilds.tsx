"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase";
import { getISOWeekNumber, getISOWeekYear, getWeekStart } from "@/lib/dates";
import type { WeeklyBuild, Bet } from "@/lib/types";

export default function WeeklyBuilds({ userId }: { userId: string }) {
  const [builds, setBuilds] = useState<(WeeklyBuild & { bets?: Bet })[]>([]);
  const [activeBets, setActiveBets] = useState<Bet[]>([]);
  const [input, setInput] = useState("");
  const [selectedBet, setSelectedBet] = useState<string>("");
  const supabase = createClient();

  const now = new Date();
  const weekYear = getISOWeekNumber(now);
  const year = getISOWeekYear(now);

  useEffect(() => {
    supabase
      .from("weekly_builds")
      .select("*, bets(*)")
      .eq("user_id", userId)
      .eq("week_year", weekYear)
      .eq("year", year)
      .order("created_at", { ascending: true })
      .then(({ data }) => {
        if (data) setBuilds(data);
      });

    supabase
      .from("bets")
      .select("*")
      .eq("user_id", userId)
      .eq("active", true)
      .then(({ data }) => {
        if (data) setActiveBets(data);
      });
  }, [supabase, userId, weekYear, year]);

  async function submit() {
    const text = input.trim();
    if (!text || builds.length >= 5) return;

    const optimistic: WeeklyBuild & { bets?: Bet } = {
      id: crypto.randomUUID(),
      user_id: userId,
      bet_id: selectedBet || null,
      text,
      completed: false,
      completed_at: null,
      week_year: weekYear,
      week_start: getWeekStart(now),
      year,
      created_at: new Date().toISOString(),
      bets: activeBets.find((b) => b.id === selectedBet),
    };

    setBuilds((prev) => [...prev, optimistic]);
    setInput("");

    const { error } = await supabase.from("weekly_builds").insert({
      user_id: userId,
      bet_id: selectedBet || null,
      text,
      week_year: weekYear,
      week_start: getWeekStart(now),
      year,
    });

    if (error) {
      setBuilds((prev) => prev.filter((b) => b.id !== optimistic.id));
    }
  }

  async function toggleComplete(build: WeeklyBuild) {
    const newCompleted = !build.completed;
    setBuilds((prev) =>
      prev.map((b) =>
        b.id === build.id
          ? {
              ...b,
              completed: newCompleted,
              completed_at: newCompleted ? new Date().toISOString() : null,
            }
          : b
      )
    );

    const { error } = await supabase
      .from("weekly_builds")
      .update({
        completed: newCompleted,
        completed_at: newCompleted ? new Date().toISOString() : null,
      })
      .eq("id", build.id);

    if (error) {
      setBuilds((prev) =>
        prev.map((b) => (b.id === build.id ? build : b))
      );
    }
  }

  const completedCount = builds.filter((b) => b.completed).length;

  return (
    <div>
      <div className="flex items-baseline justify-between mb-6">
        <h2 className="font-serif text-2xl">Week {weekYear}</h2>
        <span className="text-dim text-sm">
          {completedCount}/{builds.length} builds
        </span>
      </div>

      <div className="space-y-3 mb-8">
        {builds.map((build) => (
          <div
            key={build.id}
            className="flex items-start gap-3 border-b border-border pb-3"
          >
            <button
              onClick={() => toggleComplete(build)}
              className={`mt-0.5 w-5 h-5 flex-shrink-0 border border-border transition-colors duration-150 ${
                build.completed ? "bg-accent border-accent" : ""
              }`}
            />
            <div className="flex-1 min-w-0">
              <p
                className={`text-sm ${
                  build.completed ? "text-dim line-through" : "text-text"
                }`}
              >
                {build.text}
              </p>
              {build.bets && (
                <p className="text-xs text-dim mt-0.5">{build.bets.text}</p>
              )}
            </div>
          </div>
        ))}
      </div>

      {builds.length < 5 && (
        <div>
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && input.trim()) submit();
            }}
            placeholder="Add a build for this week"
            className="w-full px-4 py-3 text-sm"
          />
          {activeBets.length > 0 && (
            <select
              value={selectedBet}
              onChange={(e) => setSelectedBet(e.target.value)}
              className="w-full mt-2 px-4 py-2 text-sm text-dim"
            >
              <option value="">No linked bet</option>
              {activeBets.map((bet) => (
                <option key={bet.id} value={bet.id}>
                  {bet.text}
                </option>
              ))}
            </select>
          )}
          <button
            onClick={submit}
            disabled={!input.trim()}
            className="w-full mt-3 bg-accent text-bg px-4 py-3 text-sm font-medium transition-opacity duration-150 hover:opacity-80 disabled:opacity-30"
          >
            Add build
          </button>
        </div>
      )}
    </div>
  );
}
