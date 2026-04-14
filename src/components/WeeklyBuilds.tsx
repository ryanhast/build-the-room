"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { createClient } from "@/lib/supabase";
import { getISOWeekNumber, getISOWeekYear, getWeekStart } from "@/lib/dates";
import type { WeeklyBuild, Bet } from "@/lib/types";
import AnimatedNumber from "./AnimatedNumber";

export function WeeklyBuildsCard({
  completed,
  total,
}: {
  completed: number;
  total: number;
}) {
  return (
    <div>
      <div className="label-pill bg-black/8 mb-3">Builds</div>
      <div className="flex items-baseline gap-1">
        <AnimatedNumber value={completed} className="stat-number" />
        <span className="text-lg opacity-50">/{total}</span>
      </div>
      <p className="text-xs opacity-50 mt-1">this week</p>
    </div>
  );
}

export function WeeklyBuildsDetail({ userId }: { userId: string }) {
  const [builds, setBuilds] = useState<(WeeklyBuild & { bets?: Bet })[]>([]);
  const [activeBets, setActiveBets] = useState<Bet[]>([]);
  const [input, setInput] = useState("");
  const [selectedBet, setSelectedBet] = useState("");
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
    if (error) setBuilds((prev) => prev.filter((b) => b.id !== optimistic.id));
  }

  async function toggleComplete(build: WeeklyBuild) {
    const newCompleted = !build.completed;
    setBuilds((prev) =>
      prev.map((b) =>
        b.id === build.id
          ? { ...b, completed: newCompleted, completed_at: newCompleted ? new Date().toISOString() : null }
          : b
      )
    );
    await supabase
      .from("weekly_builds")
      .update({
        completed: newCompleted,
        completed_at: newCompleted ? new Date().toISOString() : null,
      })
      .eq("id", build.id);
  }

  return (
    <div>
      <p className="text-xs opacity-50 mb-4">
        Week {weekYear} / {builds.filter((b) => b.completed).length} of{" "}
        {builds.length} complete
      </p>

      <div className="space-y-2 mb-6">
        {builds.map((build) => (
          <motion.div
            key={build.id}
            animate={build.completed ? { scale: [1, 1.02, 1] } : {}}
            transition={{ duration: 0.2 }}
            className={`flex items-start gap-3 p-3 rounded-xl transition-colors duration-150 ${
              build.completed ? "bg-black/3 opacity-60" : "bg-black/5"
            }`}
          >
            <button
              onClick={() => toggleComplete(build)}
              className={`mt-0.5 w-5 h-5 flex-shrink-0 rounded-sm border-2 transition-all duration-150 ${
                build.completed
                  ? "bg-[#1a1a1a] border-[#1a1a1a]"
                  : "border-black/20"
              }`}
            />
            <div className="flex-1 min-w-0">
              <p className={`text-sm ${build.completed ? "line-through" : ""}`}>
                {build.text}
              </p>
              {build.bets && (
                <p className="text-xs opacity-40 mt-0.5">
                  {build.bets.text}
                </p>
              )}
            </div>
          </motion.div>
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
              className="w-full mt-2 px-4 py-2 text-sm"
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
            className="w-full mt-3 py-3 text-sm font-medium rounded-xl bg-black/10 disabled:opacity-30 transition-colors hover:bg-black/15"
          >
            Add build
          </button>
        </div>
      )}
    </div>
  );
}

export default function WeeklyBuilds({ userId }: { userId: string }) {
  return <WeeklyBuildsDetail userId={userId} />;
}
