"use client";

import { useState, useEffect, useCallback } from "react";
import AuthGuard from "@/components/AuthGuard";
import TabNav, { type TabId } from "@/components/TabNav";
import DailyProof from "@/components/DailyProof";
import WeeklyBuilds from "@/components/WeeklyBuilds";
import FearLog from "@/components/FearLog";
import Compass from "@/components/Compass";
import Bet from "@/components/Bet";
import Review from "@/components/Review";
import Reports from "@/components/Reports";
import { createClient } from "@/lib/supabase";
import { isSunday, getISOWeekNumber, getISOWeekYear } from "@/lib/dates";
import type { User } from "@supabase/supabase-js";

function getInitialTab(): TabId {
  if (typeof window !== "undefined") {
    const hash = window.location.hash.replace("#", "") as TabId;
    const valid: TabId[] = [
      "compass",
      "bet",
      "weekly",
      "daily",
      "fear",
      "review",
      "reports",
    ];
    if (valid.includes(hash)) return hash;
  }
  return "daily";
}

function AppContent({ user }: { user: User }) {
  const [activeTab, setActiveTab] = useState<TabId>(getInitialTab);
  const [showReviewDot, setShowReviewDot] = useState(false);
  const supabase = createClient();

  const changeTab = useCallback((tab: TabId) => {
    setActiveTab(tab);
    window.location.hash = tab;
  }, []);

  useEffect(() => {
    if (!isSunday(new Date())) return;
    const now = new Date();
    const weekYear = getISOWeekNumber(now);
    const year = getISOWeekYear(now);

    supabase
      .from("weekly_reviews")
      .select("id")
      .eq("user_id", user.id)
      .eq("week_year", weekYear)
      .eq("year", year)
      .maybeSingle()
      .then(({ data }) => {
        if (!data) setShowReviewDot(true);
      });
  }, [supabase, user.id]);

  return (
    <>
      <main className="max-w-[640px] mx-auto px-4 pt-6 pb-24">
        {activeTab === "daily" && <DailyProof userId={user.id} />}
        {activeTab === "weekly" && <WeeklyBuilds userId={user.id} />}
        {activeTab === "fear" && <FearLog userId={user.id} />}
        {activeTab === "compass" && <Compass userId={user.id} />}
        {activeTab === "bet" && <Bet userId={user.id} />}
        {activeTab === "review" && (
          <Review
            userId={user.id}
            onSaved={() => setShowReviewDot(false)}
          />
        )}
        {activeTab === "reports" && <Reports userId={user.id} />}
      </main>
      <TabNav
        active={activeTab}
        onChange={changeTab}
        showReviewDot={showReviewDot}
      />
    </>
  );
}

export default function Home() {
  return <AuthGuard>{(user) => <AppContent user={user} />}</AuthGuard>;
}
