"use client";

import { useState, useEffect } from "react";
import AuthGuard from "@/components/AuthGuard";
import GoalSwiper from "@/components/GoalSwiper";
import Dashboard from "@/components/Dashboard";
import { createClient } from "@/lib/supabase";
import { seedGoalsIfNeeded } from "@/lib/seed-goals";
import type { GoalContext } from "@/lib/types";
import type { User } from "@supabase/supabase-js";

function AppContent({ user }: { user: User }) {
  const [contexts, setContexts] = useState<GoalContext[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [ready, setReady] = useState(false);
  const supabase = createClient();

  useEffect(() => {
    seedGoalsIfNeeded(supabase, user.id).then((goals) => {
      setContexts(goals);
      setReady(true);
    });
  }, [supabase, user.id]);

  if (!ready) return null;

  return (
    <div className="max-w-[720px] mx-auto pb-8">
      <GoalSwiper
        contexts={contexts}
        activeIndex={activeIndex}
        onChangeIndex={setActiveIndex}
      >
        {(context) => <Dashboard userId={user.id} context={context} />}
      </GoalSwiper>
    </div>
  );
}

export default function Home() {
  return <AuthGuard>{(user) => <AppContent user={user} />}</AuthGuard>;
}
