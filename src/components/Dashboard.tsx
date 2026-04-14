"use client";

import { useState, useEffect, useCallback } from "react";
import { createClient } from "@/lib/supabase";
import {
  getISOWeekNumber,
  getISOWeekYear,
  computeStreak,
  formatDateISO,
  isSunday,
} from "@/lib/dates";
import type { Goal, WeeklyReview, Job, Contact, Event, Milestone, Task, CardModule } from "@/lib/types";

import BentoCard from "./BentoCard";
import CardDetail from "./CardDetail";
import Reports from "./Reports";
import { GoalCardSummary, GoalCardDetail } from "./GoalCard";
import { DailyProofCard, DailyProofDetail } from "./DailyProof";
import { TasksCard, TasksDetail } from "./Tasks";
import { FearLogCard, FearLogDetail } from "./FearLog";
import { ReviewCard, ReviewDetail } from "./Review";
import { JobTrackerCard, JobTrackerDetail } from "./JobTracker";
import { ContactTrackerCard, ContactTrackerDetail } from "./ContactTracker";
import { EventsCard, EventsDetail } from "./EventsTracker";
import { MilestoneCard, MilestoneDetail } from "./MilestoneTracker";

interface DashboardProps {
  userId: string;
  goal: Goal;
  onGoalUpdated?: (goal: Goal) => void;
  onGoalArchived?: () => void;
}

interface Metrics {
  streak: number;
  todayProofCount: number;
  pendingTasks: number;
  completedTasksToday: number;
  fearsLogged: number;
  fearsSurvived: number;
  review: WeeklyReview | null;
  jobs: Job[];
  contacts: Contact[];
  pendingFollowUps: number;
  events: Event[];
  milestones: Milestone[];
}

export default function Dashboard({ userId, goal, onGoalUpdated, onGoalArchived }: DashboardProps) {
  const [metrics, setMetrics] = useState<Metrics>({
    streak: 0, todayProofCount: 0, pendingTasks: 0, completedTasksToday: 0,
    fearsLogged: 0, fearsSurvived: 0,
    review: null, jobs: [], contacts: [], pendingFollowUps: 0, events: [], milestones: [],
  });
  const [expandedCard, setExpandedCard] = useState<string | null>(null);
  const supabase = createClient();

  const now = new Date();
  const weekYear = getISOWeekNumber(now);
  const year = getISOWeekYear(now);
  const today = formatDateISO(now);

  const cards = goal.enabled_cards || [];
  const has = (c: CardModule) => cards.includes(c);

  // Determine which "special" card goes in row 2 right column
  const specialCard: CardModule | null = has("jobs") ? "jobs" : has("events") ? "events" : has("milestones") ? "milestones" : null;

  // Row 3 cards (the smaller ones) - networking now includes follow_ups
  const row3Cards = (["fear_log", "networking", "tasks"] as CardModule[]).filter((c) => has(c));

  const fetchData = useCallback(async () => {
    const queries: Promise<any>[] = [
      has("daily_proof") ? supabase.from("daily_proofs").select("entry_date").eq("user_id", userId).eq("goal_id", goal.id).eq("entry_date", today) : Promise.resolve({ data: [] }),
      has("daily_proof") ? supabase.from("daily_proofs").select("entry_date").eq("user_id", userId).eq("goal_id", goal.id) : Promise.resolve({ data: [] }),
      has("fear_log") ? supabase.from("fear_log").select("survived").eq("user_id", userId).eq("goal_id", goal.id) : Promise.resolve({ data: [] }),
      supabase.from("weekly_reviews").select("*").eq("user_id", userId).eq("goal_id", goal.id).eq("week_year", weekYear).eq("year", year).maybeSingle(),
      has("jobs") ? supabase.from("jobs").select("*").eq("user_id", userId).eq("goal_id", goal.id).order("created_at", { ascending: false }) : Promise.resolve({ data: [] }),
      has("networking") ? supabase.from("contacts").select("*").eq("user_id", userId).or(`goal_id.eq.${goal.id},goal_id.is.null`).order("next_reach_out", { ascending: true, nullsFirst: false }) : Promise.resolve({ data: [] }),
      (has("networking") || has("follow_ups")) ? supabase.from("follow_ups").select("id").eq("user_id", userId).eq("goal_id", goal.id).eq("completed", false) : Promise.resolve({ data: [] }),
      has("events") ? supabase.from("events").select("*").eq("user_id", userId).eq("goal_id", goal.id).order("event_date", { ascending: false }) : Promise.resolve({ data: [] }),
      has("milestones") ? supabase.from("milestones").select("*").eq("user_id", userId).eq("goal_id", goal.id).order("sort_order") : Promise.resolve({ data: [] }),
      has("tasks") ? supabase.from("tasks").select("*").eq("user_id", userId).eq("goal_id", goal.id).eq("completed", false) : Promise.resolve({ data: [] }),
      has("tasks") ? supabase.from("tasks").select("id").eq("user_id", userId).eq("goal_id", goal.id).eq("completed", true).gte("completed_at", today + "T00:00:00") : Promise.resolve({ data: [] }),
    ];

    const [proofsRes, allProofsRes, fearsRes, reviewRes, jobsRes, contactsRes, followUpsRes, eventsRes, milestonesRes, pendingTasksRes, completedTasksTodayRes] = await Promise.all(queries);

    const allDates = allProofsRes.data?.map((p: any) => p.entry_date) || [];
    const fears: any[] = fearsRes.data || [];

    setMetrics({
      streak: computeStreak(allDates),
      todayProofCount: proofsRes.data?.length || 0,
      pendingTasks: pendingTasksRes.data?.length || 0,
      completedTasksToday: completedTasksTodayRes.data?.length || 0,
      fearsLogged: fears.length,
      fearsSurvived: fears.filter((f: any) => f.survived).length,
      review: reviewRes.data || null,
      jobs: (jobsRes.data as Job[]) || [],
      contacts: (contactsRes.data as Contact[]) || [],
      pendingFollowUps: followUpsRes.data?.length || 0,
      events: (eventsRes.data as Event[]) || [],
      milestones: (milestonesRes.data as Milestone[]) || [],
    });
  }, [supabase, userId, goal.id, goal.enabled_cards, weekYear, year, today]);

  useEffect(() => { fetchData(); }, [fetchData]);

  function handleClose() { setExpandedCard(null); fetchData(); }

  const sunday = isSunday(now);
  const reviewMuted = !sunday && !metrics.review;

  type DetailConfig = { title: string; variant: "bet" | "daily" | "weekly" | "fear" | "review" | "job" | "network" | "followup" };
  const detailConfigs: Record<string, DetailConfig> = {
    goal: { title: "Goal", variant: "bet" },
    daily: { title: "Daily Proof", variant: "daily" },
    fear: { title: "Fear Log", variant: "fear" },
    review: { title: "Weekly Review", variant: "review" },
    jobs: { title: "Job Tracker", variant: "job" },
    contacts: { title: "Network", variant: "network" },
    reports: { title: "Reports", variant: "review" },
    tasks: { title: "Tasks", variant: "weekly" },
    events: { title: "Events", variant: "job" },
    milestones: { title: "Milestones", variant: "job" },
  };

  const config = expandedCard ? detailConfigs[expandedCard] : null;

  // Dynamic grid column count for row 3 (responsive: stack on mobile)
  const row3Cols = row3Cards.length === 0 ? "" : row3Cards.length === 1 ? "grid-cols-1" : row3Cards.length === 2 ? "grid-cols-1 sm:grid-cols-2" : "grid-cols-1 sm:grid-cols-3";

  return (
    <>
      <div className="px-4 pb-8">
        {/* Row 1: Goal Card - full width */}
        <div className="mb-3">
          <BentoCard variant="bet" index={0} onClick={() => setExpandedCard("goal")}
            className="!rounded-[22px]" style-override={goal.color}>
            <GoalCardSummary goal={goal} />
          </BentoCard>
        </div>

        {/* Row 2: Daily Proof + Special card */}
        {(has("daily_proof") || specialCard) && (
          <div className={`grid ${has("daily_proof") && specialCard ? "grid-cols-1 sm:grid-cols-2" : "grid-cols-1"} gap-3 mb-3`}>
            {has("daily_proof") && (
              <BentoCard variant="daily" index={1} onClick={() => setExpandedCard("daily")}>
                <DailyProofCard streak={metrics.streak} todayCount={metrics.todayProofCount} />
              </BentoCard>
            )}
            {specialCard === "jobs" && (
              <BentoCard variant="job" index={2} onClick={() => setExpandedCard("jobs")}>
                <JobTrackerCard jobs={metrics.jobs} />
              </BentoCard>
            )}
            {specialCard === "events" && (
              <BentoCard variant="job" index={2} onClick={() => setExpandedCard("events")}>
                <EventsCard events={metrics.events} />
              </BentoCard>
            )}
            {specialCard === "milestones" && (
              <BentoCard variant="job" index={2} onClick={() => setExpandedCard("milestones")}>
                <MilestoneCard milestones={metrics.milestones} />
              </BentoCard>
            )}
          </div>
        )}

        {/* Row 3: Fear Log, Networking, Follow Ups (dynamic) */}
        {row3Cards.length > 0 && (
          <div className={`grid ${row3Cols} gap-3 mb-3`}>
            {has("fear_log") && (
              <BentoCard variant="fear" index={3} onClick={() => setExpandedCard("fear")}>
                <FearLogCard logged={metrics.fearsLogged} survived={metrics.fearsSurvived} />
              </BentoCard>
            )}
            {has("networking") && (
              <BentoCard variant="network" index={4} onClick={() => setExpandedCard("contacts")}>
                <ContactTrackerCard contacts={metrics.contacts} pendingFollowUps={metrics.pendingFollowUps} />
              </BentoCard>
            )}
            {has("tasks") && (
              <BentoCard variant="weekly" index={5} onClick={() => setExpandedCard("tasks")}>
                <TasksCard pendingCount={metrics.pendingTasks} completedToday={metrics.completedTasksToday} />
              </BentoCard>
            )}
          </div>
        )}

        {/* Row 4: Review - always full width */}
        <BentoCard variant="review" index={6} onClick={() => setExpandedCard("review")} muted={reviewMuted}>
          <ReviewCard review={metrics.review} />
        </BentoCard>

        {/* Reports link */}
        <button
          onClick={() => setExpandedCard("reports")}
          className="w-full mt-3 py-3 text-[13px] text-dim opacity-40 hover:opacity-60 transition-opacity text-center"
        >
          View AI Reports
        </button>
      </div>

      {/* Expanded card detail overlay */}
      {config && (
        <CardDetail isOpen={!!expandedCard} onClose={handleClose} title={config.title} variant={config.variant}>
          {expandedCard === "goal" && <GoalCardDetail userId={userId} goal={goal} onGoalUpdated={onGoalUpdated} onArchive={onGoalArchived} />}
          {expandedCard === "daily" && <DailyProofDetail userId={userId} goalId={goal.id} />}
          {expandedCard === "fear" && <FearLogDetail userId={userId} goalId={goal.id} />}
          {expandedCard === "review" && <ReviewDetail userId={userId} goalId={goal.id} />}
          {expandedCard === "jobs" && <JobTrackerDetail userId={userId} goalId={goal.id} />}
          {expandedCard === "contacts" && <ContactTrackerDetail userId={userId} goalId={goal.id} />}
          {expandedCard === "tasks" && <TasksDetail userId={userId} goalId={goal.id} />}
          {expandedCard === "events" && <EventsDetail userId={userId} goalId={goal.id} />}
          {expandedCard === "milestones" && <MilestoneDetail userId={userId} goalId={goal.id} />}
          {expandedCard === "reports" && <Reports userId={userId} />}
        </CardDetail>
      )}
    </>
  );
}
