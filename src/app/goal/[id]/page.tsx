"use client";

import { useState, useEffect, useCallback, use } from "react";
import { useRouter } from "next/navigation";
import AuthGuard from "@/components/AuthGuard";
import GoalSwiper from "@/components/GoalSwiper";
import GoalCreator from "@/components/GoalCreator";
import Dashboard from "@/components/Dashboard";
import HomeNav from "@/components/HomeNav";
import { createClient } from "@/lib/supabase";
import { seedGoalsIfNeeded } from "@/lib/seed-goals";
import type { Goal } from "@/lib/types";
import type { User } from "@supabase/supabase-js";

function GoalPageContent({ user, goalId }: { user: User; goalId: string }) {
  const [goals, setGoals] = useState<Goal[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [ready, setReady] = useState(false);
  const [showCreator, setShowCreator] = useState(false);
  const router = useRouter();
  const supabase = createClient();

  const loadGoals = useCallback(async () => {
    const data = await seedGoalsIfNeeded(supabase, user.id);
    setGoals(data);
    // Jump to the goalId from URL
    const idx = data.findIndex((g) => g.id === goalId);
    if (idx >= 0) setActiveIndex(idx);
    setReady(true);
  }, [supabase, user.id, goalId]);

  useEffect(() => {
    loadGoals();
  }, [loadGoals]);

  // Keep URL in sync when user swipes between goals
  function handleChangeIndex(i: number) {
    setActiveIndex(i);
    const goal = goals[i];
    if (goal) {
      window.history.replaceState(null, "", `/goal/${goal.id}`);
    }
  }

  function handleGoalCreated(newGoal: Goal) {
    setGoals((prev) => [...prev, newGoal]);
    const newIdx = goals.length;
    setActiveIndex(newIdx);
    window.history.replaceState(null, "", `/goal/${newGoal.id}`);
  }

  function handleGoalUpdated(updated: Goal) {
    setGoals((prev) => prev.map((g) => (g.id === updated.id ? updated : g)));
  }

  function handleGoalArchived() {
    setGoals((prev) => prev.filter((g) => g.id !== goals[activeIndex]?.id));
    router.push("/");
  }

  if (!ready) return null;

  if (goals.length === 0) {
    router.replace("/");
    return null;
  }

  return (
    <main className="editorial-canvas min-h-screen">
      <HomeNav />
      <div className="max-w-[880px] mx-auto pb-16">
        <GoalSwiper
          goals={goals}
          activeIndex={activeIndex}
          onChangeIndex={handleChangeIndex}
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
        <div className="px-6 pt-8 pb-8 text-center">
          <button
            onClick={async () => {
              await supabase.auth.signOut();
              window.location.href = "/login";
            }}
            style={{
              fontSize: 12,
              color: "#0037FF",
              opacity: 0.4,
              background: "transparent",
              border: "none",
              cursor: "pointer",
            }}
            className="hover:opacity-80 transition-opacity"
          >
            Sign out
          </button>
        </div>
      </div>
    </main>
  );
}

export default function GoalPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return <AuthGuard>{(user) => <GoalPageContent user={user} goalId={id} />}</AuthGuard>;
}
