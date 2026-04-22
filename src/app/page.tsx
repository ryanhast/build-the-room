"use client";

import { useState, useEffect, useCallback } from "react";
import { Reorder } from "framer-motion";
import AuthGuard from "@/components/AuthGuard";
import HomeNav from "@/components/HomeNav";
import GoalCreator from "@/components/GoalCreator";
import DailyBriefCard from "@/components/home/DailyBriefCard";
import WeatherCard from "@/components/home/WeatherCard";
import NextUpCard from "@/components/home/NextUpCard";
import PinnedGoalCard from "@/components/home/PinnedGoalCard";
import UnpinnedGoalRow from "@/components/home/UnpinnedGoalRow";
import InboxCard from "@/components/home/InboxCard";
import CalendarCard from "@/components/home/CalendarCard";
import GmailCard from "@/components/home/GmailCard";
import EditorialLabel from "@/components/editorial/EditorialLabel";
import { createClient } from "@/lib/supabase";
import { seedGoalsIfNeeded } from "@/lib/seed-goals";
import { persistGoalOrder } from "@/lib/reorder-goals";
import { COLORS, RAMP, CLAMP } from "@/lib/type-scale";
import type { Goal } from "@/lib/types";
import type { User } from "@supabase/supabase-js";

const RULE = `1px solid ${COLORS.blue}`;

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

  if (!ready) {
    return (
      <main className="editorial-canvas min-h-screen">
        <HomeNav />
      </main>
    );
  }

  if (goals.length === 0) {
    return (
      <main className="editorial-canvas min-h-screen">
        <HomeNav />
        <div className="max-w-[880px] mx-auto px-6 pb-16" style={{ paddingTop: 80 }}>
          <h1
            style={{
              fontSize: "clamp(51px, 10vw, 90px)",
              fontWeight: 700,
              letterSpacing: "-0.03em",
              lineHeight: 0.95,
              color: COLORS.blue,
              margin: 0,
            }}
          >
            Build the Room.
          </h1>
          <p style={{ fontSize: RAMP.lg, color: COLORS.blue, margin: "24px 0 40px", maxWidth: 640, lineHeight: 1.3 }}>
            Create your first goal to get started.
          </p>
          <button
            onClick={() => setShowCreator(true)}
            style={{
              padding: "14px 20px",
              fontSize: RAMP.md,
              fontWeight: 500,
              background: COLORS.blue,
              color: COLORS.bg,
              border: "none",
              cursor: "pointer",
            }}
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
      </main>
    );
  }

  const pinnedGoals = goals.filter((g) => g.pinned_to_home !== false);
  const unpinnedGoals = goals.filter((g) => g.pinned_to_home === false);

  function handlePinnedReorder(newPinned: Goal[]) {
    const newAll = [...newPinned, ...unpinnedGoals];
    setGoals(newAll);
    persistGoalOrder(
      supabase,
      newAll.map((g) => g.id)
    );
  }

  function handleUnpinnedReorder(newUnpinned: Goal[]) {
    const newAll = [...pinnedGoals, ...newUnpinned];
    setGoals(newAll);
    persistGoalOrder(
      supabase,
      newAll.map((g) => g.id)
    );
  }

  return (
    <main className="editorial-canvas min-h-screen">
      <HomeNav />
      <div className="max-w-[880px] mx-auto px-6 pb-16">
        {/* Weather + Next Up — top of home, always 2 column */}
        <section
          className="grid grid-cols-2"
          style={{ gap: 32, borderBottom: RULE, padding: "24px 0 16px" }}
        >
          <WeatherCard />
          <NextUpCard />
        </section>

        {/* Daily Brief — hero section directly under the Weather row */}
        <DailyBriefCard />

        {/* Inbox — pinned above all goals. Unassigned tasks live here. */}
        <section style={{ paddingTop: 32, borderBottom: RULE }}>
          <InboxCard userId={user.id} />
        </section>

        {/* Pinned goals — editorial row list, tap-through to each goal. */}
        {pinnedGoals.length > 0 && (
          <section style={{ paddingTop: 32, borderBottom: RULE }}>
            <EditorialLabel>Your goals</EditorialLabel>
            <Reorder.Group
              axis="y"
              values={pinnedGoals}
              onReorder={handlePinnedReorder}
              style={{ listStyle: "none", padding: 0, margin: "8px 0 0" }}
            >
              {pinnedGoals.map((goal) => (
                <PinnedGoalCard key={goal.id} goal={goal} />
              ))}
            </Reorder.Group>
            {/* + New goal — same row treatment as pinned goals, just the plus */}
            <button
              onClick={() => setShowCreator(true)}
              aria-label="New goal"
              style={{
                width: "100%",
                padding: "20px 0",
                background: "transparent",
                border: "none",
                color: COLORS.blue,
                cursor: "pointer",
                textAlign: "left",
              }}
            >
              <h3
                style={{
                  fontSize: CLAMP.goalRow,
                  fontWeight: 700,
                  lineHeight: 0.95,
                  letterSpacing: "-0.02em",
                  color: COLORS.blue,
                  margin: 0,
                }}
              >
                +
              </h3>
            </button>
          </section>
        )}

        {/* Unpinned goals — compact row list, no countdown */}
        {unpinnedGoals.length > 0 && (
          <section style={{ paddingTop: 28, paddingBottom: 28, borderBottom: RULE }}>
            <EditorialLabel>More goals</EditorialLabel>
            <Reorder.Group
              axis="y"
              values={unpinnedGoals}
              onReorder={handleUnpinnedReorder}
              style={{ listStyle: "none", padding: 0, margin: "8px 0 0" }}
            >
              {unpinnedGoals.map((goal, i) => (
                <UnpinnedGoalRow
                  key={goal.id}
                  goal={goal}
                  showDivider={i !== unpinnedGoals.length - 1}
                />
              ))}
            </Reorder.Group>
          </section>
        )}

        {/* Standalone New goal — only when there's no pinned-goals section */}
        {pinnedGoals.length === 0 && (
          <section style={{ paddingTop: 32 }}>
            <button
              onClick={() => setShowCreator(true)}
              style={{
                fontSize: RAMP.md,
                fontWeight: 500,
                padding: "14px 20px",
                background: COLORS.blue,
                color: COLORS.bg,
                border: "none",
                cursor: "pointer",
              }}
            >
              + New goal
            </button>
          </section>
        )}

        {/* Gmail + Calendar — stacked on mobile, 2-col on sm+ */}
        <section
          className="grid grid-cols-1 sm:grid-cols-2"
          style={{ gap: 32, borderBottom: RULE, padding: "8px 0" }}
        >
          <GmailCard />
          <CalendarCard />
        </section>

        <GoalCreator
          isOpen={showCreator}
          onClose={() => setShowCreator(false)}
          onCreated={handleGoalCreated}
          userId={user.id}
        />

        {/* Sign out */}
        <div style={{ paddingTop: 48, textAlign: "center" }}>
          <button
            onClick={async () => {
              await supabase.auth.signOut();
              window.location.href = "/login";
            }}
            style={{
              fontSize: RAMP.xs,
              color: COLORS.blue,
              background: "transparent",
              border: "none",
              padding: 0,
              cursor: "pointer",
            }}
          >
            Sign out
          </button>
        </div>
      </div>
    </main>
  );
}

export default function Home() {
  return <AuthGuard>{(user) => <HomeContent user={user} />}</AuthGuard>;
}
