"use client";

import { useState, useEffect, useCallback } from "react";
import { createClient } from "@/lib/supabase";
import {
  getISOWeekNumber,
  getISOWeekYear,
  computeStreak,
  formatDateISO,
  getWeekStart,
  isSunday,
} from "@/lib/dates";
import type {
  GoalContext,
  WeeklyReview,
  JobPosting,
} from "@/lib/types";

import BentoCard from "./BentoCard";
import CardDetail from "./CardDetail";
import { DailyProofCard, DailyProofDetail } from "./DailyProof";
import { WeeklyBuildsCard, WeeklyBuildsDetail } from "./WeeklyBuilds";
import { FearLogCard, FearLogDetail } from "./FearLog";
import { CompassCard, CompassDetail } from "./Compass";
import { BetCard, BetDetail } from "./Bet";
import { ReviewCard, ReviewDetail } from "./Review";
import { JobTrackerCard, JobTrackerDetail } from "./JobTracker";
import { NetworkingCard, NetworkingDetail } from "./NetworkingTracker";
import { FollowUpsCard, FollowUpsDetail } from "./FollowUps";

interface DashboardProps {
  userId: string;
  context: GoalContext;
}

interface Metrics {
  streak: number;
  todayProofCount: number;
  buildsCompleted: number;
  buildsTotal: number;
  fearsLogged: number;
  fearsSurvived: number;
  review: WeeklyReview | null;
  jobs: JobPosting[];
  networkingThisWeek: number;
  pendingFollowUps: number;
}

export default function Dashboard({ userId, context }: DashboardProps) {
  const [metrics, setMetrics] = useState<Metrics>({
    streak: 0,
    todayProofCount: 0,
    buildsCompleted: 0,
    buildsTotal: 0,
    fearsLogged: 0,
    fearsSurvived: 0,
    review: null,
    jobs: [],
    networkingThisWeek: 0,
    pendingFollowUps: 0,
  });
  const [expandedCard, setExpandedCard] = useState<string | null>(null);
  const supabase = createClient();

  const now = new Date();
  const weekYear = getISOWeekNumber(now);
  const year = getISOWeekYear(now);
  const today = formatDateISO(now);
  const weekStart = getWeekStart(now);

  const fetchData = useCallback(async () => {
    const [
      proofsRes,
      allProofsRes,
      buildsRes,
      fearsRes,
      reviewRes,
      jobsRes,
      networkRes,
      followUpsRes,
    ] = await Promise.all([
      supabase
        .from("daily_proofs")
        .select("entry_date")
        .eq("user_id", userId)
        .eq("entry_date", today),
      supabase.from("daily_proofs").select("entry_date").eq("user_id", userId),
      supabase
        .from("weekly_builds")
        .select("completed")
        .eq("user_id", userId)
        .eq("week_year", weekYear)
        .eq("year", year),
      supabase
        .from("fear_log")
        .select("survived")
        .eq("user_id", userId),
      supabase
        .from("weekly_reviews")
        .select("*")
        .eq("user_id", userId)
        .eq("week_year", weekYear)
        .eq("year", year)
        .maybeSingle(),
      context.slug === "career"
        ? supabase
            .from("job_postings")
            .select("*")
            .eq("user_id", userId)
            .eq("goal_id", context.id)
            .order("created_at", { ascending: false })
        : Promise.resolve({ data: [] }),
      context.slug === "career"
        ? supabase
            .from("networking_events")
            .select("id")
            .eq("user_id", userId)
            .gte("date", weekStart)
        : Promise.resolve({ data: [] }),
      context.slug === "career"
        ? supabase
            .from("follow_ups")
            .select("id")
            .eq("user_id", userId)
            .eq("contacted", false)
        : Promise.resolve({ data: [] }),
    ]);

    const allDates = allProofsRes.data?.map((p) => p.entry_date) || [];

    setMetrics({
      streak: computeStreak(allDates),
      todayProofCount: proofsRes.data?.length || 0,
      buildsCompleted: buildsRes.data?.filter((b) => b.completed).length || 0,
      buildsTotal: buildsRes.data?.length || 0,
      fearsLogged: fearsRes.data?.length || 0,
      fearsSurvived: fearsRes.data?.filter((f) => f.survived).length || 0,
      review: reviewRes.data || null,
      jobs: (jobsRes.data as JobPosting[]) || [],
      networkingThisWeek: networkRes.data?.length || 0,
      pendingFollowUps: followUpsRes.data?.length || 0,
    });
  }, [supabase, userId, context, weekYear, year, today, weekStart]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  function handleClose() {
    setExpandedCard(null);
    fetchData();
  }

  const isCareer = context.slug === "career";
  const sunday = isSunday(now);
  const reviewMuted = !sunday && !metrics.review;

  const detailConfigs: Record<
    string,
    { title: string; variant: Parameters<typeof CardDetail>[0]["variant"] }
  > = {
    daily: { title: "Daily Proof", variant: "daily" },
    weekly: { title: "Weekly Builds", variant: "weekly" },
    fear: { title: "Fear Log", variant: "fear" },
    compass: { title: "North Star", variant: "compass" },
    bet: { title: "90-Day Bet", variant: "bet" },
    review: { title: "Weekly Review", variant: "review" },
    job: { title: "Job Tracker", variant: "job" },
    network: { title: "Networking", variant: "network" },
    followup: { title: "Follow Ups", variant: "followup" },
  };

  const config = expandedCard ? detailConfigs[expandedCard] : null;

  return (
    <>
      {/* Main bento grid */}
      <div className="px-4 pb-8">
        {/* Row 1: Daily Proof + 90-Day Bet (bet is taller) */}
        <div className="grid grid-cols-2 gap-3 mb-3">
          <BentoCard
            variant="daily"
            index={0}
            onClick={() => setExpandedCard("daily")}
          >
            <DailyProofCard
              streak={metrics.streak}
              todayCount={metrics.todayProofCount}
            />
          </BentoCard>

          <BentoCard
            variant="bet"
            index={1}
            onClick={() => setExpandedCard("bet")}
            className="min-h-[200px]"
          >
            <BetCard context={context} />
          </BentoCard>
        </div>

        {/* Row 2: Builds + Jobs/Compass */}
        <div className="grid grid-cols-2 gap-3 mb-3">
          <BentoCard
            variant="weekly"
            index={2}
            onClick={() => setExpandedCard("weekly")}
          >
            <WeeklyBuildsCard
              completed={metrics.buildsCompleted}
              total={metrics.buildsTotal}
            />
          </BentoCard>

          {isCareer ? (
            <BentoCard
              variant="job"
              index={3}
              onClick={() => setExpandedCard("job")}
            >
              <JobTrackerCard jobs={metrics.jobs} />
            </BentoCard>
          ) : (
            <BentoCard
              variant="compass"
              index={3}
              onClick={() => setExpandedCard("compass")}
            >
              <CompassCard context={context} />
            </BentoCard>
          )}
        </div>

        {/* Row 3: Three compact cards (Fear, Networking, Follow Ups) or (Fear, Compass, empty) */}
        {isCareer ? (
          <div className="grid grid-cols-3 gap-3 mb-3">
            <BentoCard
              variant="fear"
              index={4}
              onClick={() => setExpandedCard("fear")}
            >
              <FearLogCard
                logged={metrics.fearsLogged}
                survived={metrics.fearsSurvived}
              />
            </BentoCard>

            <BentoCard
              variant="network"
              index={5}
              onClick={() => setExpandedCard("network")}
            >
              <NetworkingCard count={metrics.networkingThisWeek} />
            </BentoCard>

            <BentoCard
              variant="followup"
              index={6}
              onClick={() => setExpandedCard("followup")}
            >
              <FollowUpsCard pendingCount={metrics.pendingFollowUps} />
            </BentoCard>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 mb-3">
            <BentoCard
              variant="fear"
              index={4}
              onClick={() => setExpandedCard("fear")}
            >
              <FearLogCard
                logged={metrics.fearsLogged}
                survived={metrics.fearsSurvived}
              />
            </BentoCard>

            <BentoCard
              variant="compass"
              index={5}
              onClick={() => setExpandedCard("compass")}
            >
              <CompassCard context={context} />
            </BentoCard>
          </div>
        )}

        {/* Row 4: Review - full width */}
        <BentoCard
          variant="review"
          index={isCareer ? 7 : 6}
          onClick={() => setExpandedCard("review")}
          muted={reviewMuted}
        >
          <ReviewCard review={metrics.review} />
        </BentoCard>
      </div>

      {/* Expanded card detail overlay */}
      {config && (
        <CardDetail
          isOpen={!!expandedCard}
          onClose={handleClose}
          title={config.title}
          variant={config.variant}
        >
          {expandedCard === "daily" && <DailyProofDetail userId={userId} />}
          {expandedCard === "weekly" && <WeeklyBuildsDetail userId={userId} />}
          {expandedCard === "fear" && <FearLogDetail userId={userId} />}
          {expandedCard === "compass" && <CompassDetail userId={userId} />}
          {expandedCard === "bet" && <BetDetail userId={userId} />}
          {expandedCard === "review" && <ReviewDetail userId={userId} />}
          {expandedCard === "job" && (
            <JobTrackerDetail userId={userId} goalId={context.id} />
          )}
          {expandedCard === "network" && (
            <NetworkingDetail userId={userId} />
          )}
          {expandedCard === "followup" && (
            <FollowUpsDetail userId={userId} />
          )}
        </CardDetail>
      )}
    </>
  );
}
