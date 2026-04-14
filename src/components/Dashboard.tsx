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
  Contact,
  DonkeyEvent,
  Milestone,
} from "@/lib/types";

import BentoCard from "./BentoCard";
import CardDetail from "./CardDetail";
import { GoalCardSummary, GoalCardDetail } from "./GoalCard";
import { DailyProofCard, DailyProofDetail } from "./DailyProof";
import { FearLogCard, FearLogDetail } from "./FearLog";
import { ReviewCard, ReviewDetail } from "./Review";
import { JobTrackerCard, JobTrackerDetail } from "./JobTracker";
import { ContactTrackerCard, ContactTrackerDetail } from "./ContactTracker";
import { FollowUpsCard, FollowUpsDetail } from "./FollowUps";
import { EventsCard, EventsDetail } from "./EventsTracker";
import { MilestoneCard, MilestoneDetail } from "./MilestoneTracker";

interface DashboardProps {
  userId: string;
  context: GoalContext;
}

interface Metrics {
  streak: number;
  todayProofCount: number;
  fearsLogged: number;
  fearsSurvived: number;
  review: WeeklyReview | null;
  jobs: JobPosting[];
  contacts: Contact[];
  pendingFollowUps: number;
  events: DonkeyEvent[];
  milestones: Milestone[];
}

export default function Dashboard({ userId, context }: DashboardProps) {
  const [metrics, setMetrics] = useState<Metrics>({
    streak: 0,
    todayProofCount: 0,
    fearsLogged: 0,
    fearsSurvived: 0,
    review: null,
    jobs: [],
    contacts: [],
    pendingFollowUps: 0,
    events: [],
    milestones: [],
  });
  const [expandedCard, setExpandedCard] = useState<string | null>(null);
  const supabase = createClient();

  const now = new Date();
  const weekYear = getISOWeekNumber(now);
  const year = getISOWeekYear(now);
  const today = formatDateISO(now);

  const isCareer = context.slug === "career";
  const isDonkey = context.slug === "donkey";
  const isCasa = context.slug === "casa-brulosa";

  const fetchData = useCallback(async () => {
    const [
      proofsRes,
      allProofsRes,
      fearsRes,
      reviewRes,
      jobsRes,
      contactsRes,
      followUpsRes,
      eventsRes,
      milestonesRes,
    ] = await Promise.all([
      supabase
        .from("daily_proofs")
        .select("entry_date")
        .eq("user_id", userId)
        .eq("entry_date", today),
      supabase.from("daily_proofs").select("entry_date").eq("user_id", userId),
      supabase.from("fear_log").select("survived").eq("user_id", userId),
      supabase
        .from("weekly_reviews")
        .select("*")
        .eq("user_id", userId)
        .eq("week_year", weekYear)
        .eq("year", year)
        .maybeSingle(),
      isCareer
        ? supabase
            .from("job_postings")
            .select("*")
            .eq("user_id", userId)
            .eq("goal_id", context.id)
            .order("created_at", { ascending: false })
        : Promise.resolve({ data: [] }),
      supabase
        .from("contacts")
        .select("*")
        .eq("user_id", userId)
        .order("next_reach_out", { ascending: true, nullsFirst: false }),
      supabase
        .from("follow_ups")
        .select("id")
        .eq("user_id", userId)
        .eq("contacted", false),
      isDonkey
        ? supabase
            .from("donkey_events")
            .select("*")
            .eq("user_id", userId)
            .eq("goal_id", context.id)
            .order("event_date", { ascending: false })
        : Promise.resolve({ data: [] }),
      isCasa
        ? supabase
            .from("milestones")
            .select("*")
            .eq("user_id", userId)
            .eq("goal_id", context.id)
            .order("sort_order")
        : Promise.resolve({ data: [] }),
    ]);

    const allDates = allProofsRes.data?.map((p: any) => p.entry_date) || [];
    const fears: any[] = fearsRes.data || [];

    setMetrics({
      streak: computeStreak(allDates),
      todayProofCount: proofsRes.data?.length || 0,
      fearsLogged: fears.length,
      fearsSurvived: fears.filter((f: any) => f.survived).length,
      review: reviewRes.data || null,
      jobs: (jobsRes.data as JobPosting[]) || [],
      contacts: (contactsRes.data as Contact[]) || [],
      pendingFollowUps: followUpsRes.data?.length || 0,
      events: (eventsRes.data as DonkeyEvent[]) || [],
      milestones: (milestonesRes.data as Milestone[]) || [],
    });
  }, [supabase, userId, context, weekYear, year, today, isCareer, isDonkey, isCasa]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  function handleClose() {
    setExpandedCard(null);
    fetchData();
  }

  const sunday = isSunday(now);
  const reviewMuted = !sunday && !metrics.review;

  const detailConfigs: Record<
    string,
    { title: string; variant: Parameters<typeof CardDetail>[0]["variant"] }
  > = {
    goal: { title: "Goal", variant: "bet" },
    daily: { title: "Daily Proof", variant: "daily" },
    fear: { title: "Fear Log", variant: "fear" },
    review: { title: "Weekly Review", variant: "review" },
    job: { title: "Job Tracker", variant: "job" },
    contacts: { title: "Contacts", variant: "network" },
    followup: { title: "Follow Ups", variant: "followup" },
    events: { title: "Events", variant: "job" },
    milestones: { title: "Milestones", variant: "job" },
  };

  const config = expandedCard ? detailConfigs[expandedCard] : null;

  return (
    <>
      <div className="px-4 pb-8">
        {/* Row 1: Goal Card - full width */}
        <div className="mb-3">
          <BentoCard
            variant="bet"
            index={0}
            onClick={() => setExpandedCard("goal")}
          >
            <GoalCardSummary context={context} />
          </BentoCard>
        </div>

        {/* Row 2: Daily Proof + Context-specific card */}
        <div className="grid grid-cols-2 gap-3 mb-3">
          <BentoCard
            variant="daily"
            index={1}
            onClick={() => setExpandedCard("daily")}
          >
            <DailyProofCard
              streak={metrics.streak}
              todayCount={metrics.todayProofCount}
            />
          </BentoCard>

          {isCareer && (
            <BentoCard
              variant="job"
              index={2}
              onClick={() => setExpandedCard("job")}
            >
              <JobTrackerCard jobs={metrics.jobs} />
            </BentoCard>
          )}
          {isDonkey && (
            <BentoCard
              variant="job"
              index={2}
              onClick={() => setExpandedCard("events")}
            >
              <EventsCard events={metrics.events} />
            </BentoCard>
          )}
          {isCasa && (
            <BentoCard
              variant="job"
              index={2}
              onClick={() => setExpandedCard("milestones")}
            >
              <MilestoneCard milestones={metrics.milestones} />
            </BentoCard>
          )}
        </div>

        {/* Row 3: Fear Log + Contacts + Follow Ups */}
        <div className="grid grid-cols-3 gap-3 mb-3">
          <BentoCard
            variant="fear"
            index={3}
            onClick={() => setExpandedCard("fear")}
          >
            <FearLogCard
              logged={metrics.fearsLogged}
              survived={metrics.fearsSurvived}
            />
          </BentoCard>

          <BentoCard
            variant="network"
            index={4}
            onClick={() => setExpandedCard("contacts")}
          >
            <ContactTrackerCard contacts={metrics.contacts} />
          </BentoCard>

          <BentoCard
            variant="followup"
            index={5}
            onClick={() => setExpandedCard("followup")}
          >
            <FollowUpsCard pendingCount={metrics.pendingFollowUps} />
          </BentoCard>
        </div>

        {/* Row 4: Review - full width */}
        <BentoCard
          variant="review"
          index={6}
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
          {expandedCard === "goal" && (
            <GoalCardDetail userId={userId} context={context} />
          )}
          {expandedCard === "daily" && <DailyProofDetail userId={userId} />}
          {expandedCard === "fear" && <FearLogDetail userId={userId} />}
          {expandedCard === "review" && <ReviewDetail userId={userId} />}
          {expandedCard === "job" && (
            <JobTrackerDetail userId={userId} goalId={context.id} />
          )}
          {expandedCard === "contacts" && (
            <ContactTrackerDetail userId={userId} />
          )}
          {expandedCard === "followup" && (
            <FollowUpsDetail userId={userId} />
          )}
          {expandedCard === "events" && (
            <EventsDetail userId={userId} goalId={context.id} />
          )}
          {expandedCard === "milestones" && (
            <MilestoneDetail userId={userId} goalId={context.id} />
          )}
        </CardDetail>
      )}
    </>
  );
}
