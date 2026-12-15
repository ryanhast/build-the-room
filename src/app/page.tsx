"use client";

import AuthGuard from "@/components/AuthGuard";
import HomeNav from "@/components/HomeNav";
import DailyBriefCard from "@/components/home/DailyBriefCard";
import WeatherCard from "@/components/home/WeatherCard";
import NextUpCard from "@/components/home/NextUpCard";
import CalendarCard from "@/components/home/CalendarCard";
import GmailCard from "@/components/home/GmailCard";
import TaskList from "@/components/TaskList";
import { createClient } from "@/lib/supabase";
import { IS_DEMO } from "@/lib/demo";
import { COLORS, TYPE } from "@/lib/type-scale";
import type { User } from "@supabase/supabase-js";

const RULE = `1px solid ${COLORS.blue}`;

// The whole app is this page: glance (weather + next up), plan (brief),
// do (task list), context (mail + calendar).
function HomeContent({ user }: { user: User }) {
  const supabase = createClient();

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

        {/* The morning read */}
        <DailyBriefCard />

        {/* The list — the working core of the page */}
        <TaskList userId={user.id} />

        {/* Gmail + Calendar — stacked on mobile, 2-col on sm+ */}
        <section
          className="grid grid-cols-1 sm:grid-cols-2"
          style={{ gap: 32, borderBottom: RULE, padding: "8px 0" }}
        >
          <GmailCard />
          <CalendarCard />
        </section>

        {/* Sign out */}
        <div style={{ paddingTop: 48, textAlign: "center" }}>
          <button
            onClick={async () => {
              if (!IS_DEMO) await supabase.auth.signOut();
              window.location.href = "/login";
            }}
            style={{
              ...TYPE.caption,
              color: COLORS.blue,
              background: "transparent",
              border: "none",
              padding: 0,
              cursor: "pointer",
            }}
          >
            {IS_DEMO ? "Exit demo" : "Sign out"}
          </button>
        </div>
      </div>
    </main>
  );
}

export default function Home() {
  return <AuthGuard>{(user) => <HomeContent user={user} />}</AuthGuard>;
}
