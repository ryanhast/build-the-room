"use client";

import { useState, useEffect, useCallback } from "react";
import AuthGuard from "@/components/AuthGuard";
import HomeNav from "@/components/HomeNav";
import GoalCreator from "@/components/GoalCreator";
import DailyBriefCard from "@/components/home/DailyBriefCard";
import WeatherCard from "@/components/home/WeatherCard";
import NextUpCard from "@/components/home/NextUpCard";
import PinnedGoalCard from "@/components/home/PinnedGoalCard";
import ConnectAccountCard from "@/components/home/ConnectAccountCard";
import { createClient } from "@/lib/supabase";
import { seedGoalsIfNeeded } from "@/lib/seed-goals";
import type { Goal } from "@/lib/types";
import type { User } from "@supabase/supabase-js";

function HomeContent({ user }: { user: User }) {
  const [goals, setGoals] = useState<Goal[]>([]);
  const [ready, setReady] = useState(false);
  const [showCreator, setShowCreator] = useState(false);
  const supabase = createClient();

  const loadGoals = useCallback(async () => {
    const data = await seedGoalsIfNeeded(supabase, user.id);
    setGoals(data);
    setReady(true);
  }, [supabase, user.id]);

  useEffect(() => {
    loadGoals();
  }, [loadGoals]);

  function handleGoalCreated(newGoal: Goal) {
    setGoals((prev) => [...prev, newGoal]);
    setShowCreator(false);
  }

  if (!ready) return <HomeNav />;

  if (goals.length === 0) {
    return (
      <>
        <HomeNav />
        <div className="flex items-center justify-center min-h-[60vh] px-5">
          <div className="text-center">
            <h1
              className="text-[28px] font-bold text-text mb-4"
              style={{ fontFamily: "var(--font-display)" }}
            >
              Build the Room
            </h1>
            <p className="text-dim text-[15px] mb-8">Create your first goal to get started.</p>
            <button
              onClick={() => setShowCreator(true)}
              className="px-6 py-3 text-[16px] font-bold rounded-[14px]"
              style={{ backgroundColor: "#FFE500", color: "#1a1a1a" }}
            >
              Create a goal
            </button>
            <GoalCreator
              isOpen={showCreator}
              onClose={() => setShowCreator(false)}
              onCreated={handleGoalCreated}
              userId={user.id}
            />
          </div>
        </div>
      </>
    );
  }

  const pinnedGoals = goals.filter((g) => g.pinned_to_home !== false);

  return (
    <>
      <HomeNav />
      <main className="max-w-[720px] mx-auto px-4 pt-4 pb-8">
        {/* Daily Brief - full width */}
        <div className="mb-3">
          <DailyBriefCard />
        </div>

        {/* Weather + Next Up - always 2 column */}
        <div className="grid grid-cols-2 gap-3 mb-3">
          <WeatherCard />
          <NextUpCard />
        </div>

        {/* Email/Calendar placeholders */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3">
          <ConnectAccountCard service="gmail" />
          <ConnectAccountCard service="calendar" />
        </div>

        {/* Pinned goals */}
        {pinnedGoals.length > 0 && (
          <div className="mb-3">
            <p className="text-[11px] font-semibold uppercase tracking-[0.1em] opacity-40 text-text mb-2 px-1">
              Your goals
            </p>
            <div
              className={`grid gap-3 ${
                pinnedGoals.length === 1
                  ? "grid-cols-1"
                  : pinnedGoals.length === 2
                    ? "grid-cols-1 sm:grid-cols-2"
                    : "grid-cols-2 sm:grid-cols-3"
              }`}
            >
              {pinnedGoals.map((goal) => (
                <PinnedGoalCard key={goal.id} goal={goal} />
              ))}
            </div>
          </div>
        )}

        {/* Create new goal button */}
        <button
          onClick={() => setShowCreator(true)}
          className="w-full p-5 rounded-[20px] border-2 border-dashed border-white/15 bg-transparent text-dim opacity-55 hover:opacity-85 hover:border-white/25 transition-all duration-150 flex items-center justify-center gap-2"
        >
          <span className="text-[20px] font-light">+</span>
          <span className="text-[14px] font-medium">New goal</span>
        </button>

        <GoalCreator
          isOpen={showCreator}
          onClose={() => setShowCreator(false)}
          onCreated={handleGoalCreated}
          userId={user.id}
        />

        {/* Sign out */}
        <div className="pt-8 text-center">
          <button
            onClick={async () => {
              await supabase.auth.signOut();
              window.location.href = "/login";
            }}
            className="text-[12px] text-dim opacity-30 hover:opacity-60 transition-opacity"
          >
            Sign out
          </button>
        </div>
      </main>
    </>
  );
}

export default function Home() {
  return <AuthGuard>{(user) => <HomeContent user={user} />}</AuthGuard>;
}
