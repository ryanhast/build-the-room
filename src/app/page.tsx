"use client";

import { useState, useEffect, useCallback } from "react";
import AuthGuard from "@/components/AuthGuard";
import GoalSwiper from "@/components/GoalSwiper";
import GoalCreator from "@/components/GoalCreator";
import Dashboard from "@/components/Dashboard";
import { createClient } from "@/lib/supabase";
import { seedGoalsIfNeeded } from "@/lib/seed-goals";
import type { Goal } from "@/lib/types";
import type { User } from "@supabase/supabase-js";

function AppContent({ user }: { user: User }) {
  const [goals, setGoals] = useState<Goal[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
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
    setActiveIndex(goals.length); // switch to the new goal
  }

  function handleGoalUpdated(updated: Goal) {
    setGoals((prev) => prev.map((g) => (g.id === updated.id ? updated : g)));
  }

  function handleGoalArchived() {
    setGoals((prev) => prev.filter((g) => g.id !== goals[activeIndex]?.id));
    setActiveIndex(0);
  }

  if (!ready) return null;

  if (goals.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-screen px-5">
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
    );
  }

  return (
    <div className="max-w-[720px] mx-auto pb-8">
      <GoalSwiper
        goals={goals}
        activeIndex={activeIndex}
        onChangeIndex={setActiveIndex}
        onAddGoal={() => setShowCreator(true)}
      >
        {(goal) => (
          <Dashboard
            userId={user.id}
            goal={goal}
            onGoalUpdated={handleGoalUpdated}
            onGoalArchived={handleGoalArchived}
          />
        )}
      </GoalSwiper>
      <GoalCreator
        isOpen={showCreator}
        onClose={() => setShowCreator(false)}
        onCreated={handleGoalCreated}
        userId={user.id}
      />
      <div className="px-5 pb-8 text-center">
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
    </div>
  );
}

export default function Home() {
  return <AuthGuard>{(user) => <AppContent user={user} />}</AuthGuard>;
}
