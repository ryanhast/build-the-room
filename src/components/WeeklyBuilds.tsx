"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { createClient } from "@/lib/supabase";
import { getISOWeekNumber, getISOWeekYear, getWeekStart } from "@/lib/dates";
import type { WeeklyBuild, Bet } from "@/lib/types";
import AnimatedNumber from "./AnimatedNumber";
import { CardLabel } from "./BentoCard";

export function WeeklyBuildsCard({
  completed,
  total,
}: {
  completed: number;
  total: number;
}) {
  return (
    <div>
      <CardLabel variant="weekly">Builds</CardLabel>
      <div className="flex items-baseline">
        <AnimatedNumber value={completed} className="stat-number" />
        <span className="stat-secondary ml-0.5">/{total || 5}</span>
      </div>
      <p className="card-subtitle">this week</p>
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
      .then(({ data }: any) => {
        if (data) setBuilds(data);
      });

    supabase
      .from("bets")
      .select("*")
      .eq("user_id", userId)
      .eq("active", true)
      .then(({ data }: any) => {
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
      <p className="card-label" style={{ color: "#5C5C1A" }}>
        Week {weekYear} / {builds.filter((b) => b.completed).length} of{" "}
        {builds.length} complete
      </p>

      <div className="space-y-2 mb-6">
        {builds.map((build) => (
          <motion.div
            key={build.id}
            animate={build.completed ? { scale: [1, 1.03, 1] } : {}}
            transition={{ duration: 0.2, type: "spring" }}
            className={`flex items-start gap-3 p-4 rounded-[14px] transition-all duration-150 ${
              build.completed ? "bg-black/3 opacity-55" : "bg-black/5"
            }`}
          >
            <button
              onClick={() => toggleComplete(build)}
              className={`mt-0.5 w-5 h-5 flex-shrink-0 rounded-[4px] border-2 transition-all duration-200 ${
                build.completed
                  ? "bg-[#1a1a1a] border-[#1a1a1a] scale-110"
                  : "border-black/20"
              }`}
            />
            <div className="flex-1 min-w-0">
              <p className={`text-[15px] ${build.completed ? "line-through opacity-60" : ""}`}>
                {build.text}
              </p>
              {build.bets && (
                <p className="text-[12px] opacity-35 mt-0.5">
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
            className="w-full px-4 py-3 text-[15px]"
          />
          {activeBets.length > 0 && (
            <select
              value={selectedBet}
              onChange={(e) => setSelectedBet(e.target.value)}
              className="w-full mt-2 px-4 py-2 text-[13px]"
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
            className="w-full mt-3 py-3 text-[15px] font-medium rounded-[14px] bg-black/10 disabled:opacity-30 transition-colors hover:bg-black/15"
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
