"use client";

import { useState, useEffect, useCallback } from "react";
import { createClient } from "@/lib/supabase";
import {
  getISOWeekNumber,
  getISOWeekYear,
  computeStreak,
  formatDateISO,
  getWeekRange,
  isSunday,
} from "@/lib/dates";
import { mergeSettings, hasSettings } from "@/lib/card-settings";
import { COLORS, RAMP } from "@/lib/type-scale";
import type { Goal, WeeklyReview, Job, Contact, Event, Milestone, NetworkingMoment, CardModule, CustomCard, CustomCardEntry } from "@/lib/types";

import EditorialCard from "./editorial/EditorialCard";
import EditorialDetail from "./editorial/EditorialDetail";
import CardSettingsPopover from "./CardSettingsPopover";
import Reports from "./Reports";
import { GoalCardSummary, GoalCardDetail } from "./GoalCard";
import { DailyProofCard, DailyProofDetail } from "./DailyProof";
import { TasksCard, TasksDetail } from "./Tasks";
import { FearLogCard, FearLogDetail } from "./FearLog";
import { ReviewCard, ReviewDetail } from "./Review";
import { JobTrackerCard, JobTrackerDetail } from "./JobTracker";
import { NetworkingCard, NetworkingDetail } from "./NetworkingTracker";
import { EventsCard, EventsDetail } from "./EventsTracker";
import { MilestoneCard, MilestoneDetail } from "./MilestoneTracker";
import CustomCardCreator from "./CustomCardCreator";
import { CustomCardSummary, CustomCardDetail } from "./CustomCardView";

interface DashboardProps {
  userId: string;
  goal: Goal;
  onGoalUpdated?: (goal: Goal) => void;
  onGoalArchived?: () => void;
}

interface Metrics {
  streak: number;
  todayProofCount: number;
  weekProofCount: number;
  pendingTasks: number;
  completedTasksToday: number;
  fearsLogged: number;
  fearsSurvived: number;
  weekFearsCount: number;
  review: WeeklyReview | null;
  jobs: Job[];
  contacts: Contact[];
  moments: NetworkingMoment[];
  events: Event[];
  milestones: Milestone[];
}

export default function Dashboard({ userId, goal, onGoalUpdated, onGoalArchived }: DashboardProps) {
  const [metrics, setMetrics] = useState<Metrics>({
    streak: 0, todayProofCount: 0, weekProofCount: 0,
    pendingTasks: 0, completedTasksToday: 0,
    fearsLogged: 0, fearsSurvived: 0, weekFearsCount: 0,
    review: null, jobs: [], contacts: [], moments: [],
    events: [], milestones: [],
  });
  const [expandedCard, setExpandedCard] = useState<string | null>(null);
  const [settingsCard, setSettingsCard] = useState<CardModule | null>(null);
  const [customCards, setCustomCards] = useState<CustomCard[]>([]);
  const [customEntries, setCustomEntries] = useState<Record<string, CustomCardEntry[]>>({});
  const [creatorOpen, setCreatorOpen] = useState(false);
  const [editingCustomCard, setEditingCustomCard] = useState<CustomCard | null>(null);
  const supabase = createClient();

  const now = new Date();
  const weekYear = getISOWeekNumber(now);
  const year = getISOWeekYear(now);
  const today = formatDateISO(now);
  const { start: weekStart, end: weekEnd } = getWeekRange(now);

  const cards = goal.enabled_cards || [];
  const has = (c: CardModule) => cards.includes(c);

  const fetchData = useCallback(async () => {
    const queries: Promise<any>[] = [
      has("daily_proof") ? supabase.from("daily_proofs").select("entry_date").eq("user_id", userId).eq("goal_id", goal.id).eq("entry_date", today) : Promise.resolve({ data: [] }),
      has("daily_proof") ? supabase.from("daily_proofs").select("entry_date").eq("user_id", userId).eq("goal_id", goal.id) : Promise.resolve({ data: [] }),
      has("daily_proof") ? supabase.from("daily_proofs").select("entry_date").eq("user_id", userId).eq("goal_id", goal.id).gte("entry_date", weekStart).lte("entry_date", weekEnd) : Promise.resolve({ data: [] }),
      has("fear_log") ? supabase.from("fear_log").select("survived, entry_date").eq("user_id", userId).eq("goal_id", goal.id) : Promise.resolve({ data: [] }),
      supabase.from("weekly_reviews").select("*").eq("user_id", userId).eq("goal_id", goal.id).eq("week_year", weekYear).eq("year", year).maybeSingle(),
      has("jobs") ? supabase.from("jobs").select("*").eq("user_id", userId).eq("goal_id", goal.id).order("applied_date", { ascending: false, nullsFirst: false }).order("created_at", { ascending: false }) : Promise.resolve({ data: [] }),
      has("networking") ? supabase.from("contacts").select("*").eq("user_id", userId).or(`goal_id.eq.${goal.id},goal_id.is.null`).order("next_reach_out", { ascending: true, nullsFirst: false }) : Promise.resolve({ data: [] }),
      has("networking") ? supabase.from("networking_moments").select("*").eq("user_id", userId).eq("goal_id", goal.id).order("completed_date", { ascending: false, nullsFirst: true }) : Promise.resolve({ data: [] }),
      has("events") ? supabase.from("events").select("*").eq("user_id", userId).eq("goal_id", goal.id).order("event_date", { ascending: false }) : Promise.resolve({ data: [] }),
      has("milestones") ? supabase.from("milestones").select("*").eq("user_id", userId).eq("goal_id", goal.id).order("sort_order") : Promise.resolve({ data: [] }),
      has("tasks") ? supabase.from("tasks").select("*").eq("user_id", userId).eq("goal_id", goal.id).eq("completed", false) : Promise.resolve({ data: [] }),
      has("tasks") ? supabase.from("tasks").select("id").eq("user_id", userId).eq("goal_id", goal.id).eq("completed", true).gte("completed_at", today + "T00:00:00") : Promise.resolve({ data: [] }),
    ];

    const [proofsRes, allProofsRes, weekProofsRes, fearsRes, reviewRes, jobsRes, contactsRes, momentsRes, eventsRes, milestonesRes, pendingTasksRes, completedTasksTodayRes] = await Promise.all(queries);

    const { data: customCardsData } = await supabase
      .from("custom_cards")
      .select("*")
      .eq("user_id", userId)
      .eq("goal_id", goal.id)
      .order("sort_order")
      .order("created_at");

    const cards = (customCardsData as CustomCard[]) || [];
    setCustomCards(cards);

    if (cards.length > 0) {
      const { data: entriesData } = await supabase
        .from("custom_card_entries")
        .select("*")
        .eq("user_id", userId)
        .in("custom_card_id", cards.map((c) => c.id))
        .order("created_at", { ascending: false });
      const entriesByCard: Record<string, CustomCardEntry[]> = {};
      for (const e of (entriesData as CustomCardEntry[]) || []) {
        entriesByCard[e.custom_card_id] = entriesByCard[e.custom_card_id] || [];
        entriesByCard[e.custom_card_id].push(e);
      }
      setCustomEntries(entriesByCard);
    } else {
      setCustomEntries({});
    }

    const allDates = allProofsRes.data?.map((p: any) => p.entry_date) || [];
    const weekProofDates = weekProofsRes.data?.map((p: any) => p.entry_date) || [];
    const fears: any[] = fearsRes.data || [];
    const weekFears = fears.filter((f: any) => f.entry_date >= weekStart && f.entry_date <= weekEnd);

    setMetrics({
      streak: computeStreak(allDates),
      todayProofCount: proofsRes.data?.length || 0,
      weekProofCount: new Set(weekProofDates).size,
      pendingTasks: pendingTasksRes.data?.length || 0,
      completedTasksToday: completedTasksTodayRes.data?.length || 0,
      fearsLogged: fears.length,
      fearsSurvived: fears.filter((f: any) => f.survived).length,
      weekFearsCount: weekFears.length,
      review: reviewRes.data || null,
      jobs: (jobsRes.data as Job[]) || [],
      contacts: (contactsRes.data as Contact[]) || [],
      moments: (momentsRes.data as NetworkingMoment[]) || [],
      events: (eventsRes.data as Event[]) || [],
      milestones: (milestonesRes.data as Milestone[]) || [],
    });
  }, [supabase, userId, goal.id, goal.enabled_cards, weekYear, year, today, weekStart, weekEnd]);

  useEffect(() => { fetchData(); }, [fetchData]);

  function handleClose() { setExpandedCard(null); fetchData(); }

  async function handleSaveSettings(cardId: CardModule, updated: Parameters<typeof mergeSettings>[0]) {
    const { data, error } = await supabase
      .from("goals")
      .update({ card_settings: updated })
      .eq("id", goal.id)
      .select()
      .single();
    if (!error && data) {
      onGoalUpdated?.(data as Goal);
    }
    setSettingsCard(null);
  }

  const sunday = isSunday(now);
  const reviewMuted = !sunday && !metrics.review;

  const detailTitles: Record<string, string> = {
    goal: "Goal",
    daily: "Daily Proof",
    fear: "Fear Log",
    review: "Weekly Review",
    jobs: "Job Tracker",
    network: "Network",
    reports: "Reports",
    tasks: "Tasks",
    events: "Events",
    milestones: "Milestones",
  };

  const expandedCustomCard = expandedCard?.startsWith("custom:")
    ? customCards.find((c) => c.id === expandedCard.slice(7)) || null
    : null;

  const gearHandler = (cardId: CardModule) =>
    hasSettings(cardId) ? () => setSettingsCard(cardId) : undefined;

  // Stacked order: Goal → Daily Proof → Jobs → Events → Milestones →
  // Fear Log → Networking → Tasks → Custom cards → + Create → Review → Reports
  let idx = 0;
  const cardsList: React.ReactNode[] = [];

  cardsList.push(
    <EditorialCard
      key="goal"
      index={idx++}
      onClick={() => setExpandedCard("goal")}
      accentColor={goal.color}
    >
      <GoalCardSummary goal={goal} />
    </EditorialCard>
  );

  if (has("daily_proof")) {
    cardsList.push(
      <EditorialCard key="daily" index={idx++} topRule onClick={() => setExpandedCard("daily")} onSettings={gearHandler("daily_proof")}>
        <DailyProofCard streak={metrics.streak} todayCount={metrics.todayProofCount} weekCount={metrics.weekProofCount} goal={goal} />
      </EditorialCard>
    );
  }
  if (has("jobs")) {
    cardsList.push(
      <EditorialCard key="jobs" index={idx++} topRule onClick={() => setExpandedCard("jobs")} onSettings={gearHandler("jobs")}>
        <JobTrackerCard jobs={metrics.jobs} goal={goal} />
      </EditorialCard>
    );
  }
  if (has("events")) {
    cardsList.push(
      <EditorialCard key="events" index={idx++} topRule onClick={() => setExpandedCard("events")} onSettings={gearHandler("events")}>
        <EventsCard events={metrics.events} />
      </EditorialCard>
    );
  }
  if (has("milestones")) {
    cardsList.push(
      <EditorialCard key="milestones" index={idx++} topRule onClick={() => setExpandedCard("milestones")}>
        <MilestoneCard milestones={metrics.milestones} />
      </EditorialCard>
    );
  }
  if (has("fear_log")) {
    cardsList.push(
      <EditorialCard key="fear" index={idx++} topRule onClick={() => setExpandedCard("fear")} onSettings={gearHandler("fear_log")}>
        <FearLogCard logged={metrics.fearsLogged} survived={metrics.fearsSurvived} weekCount={metrics.weekFearsCount} goal={goal} />
      </EditorialCard>
    );
  }
  if (has("networking")) {
    cardsList.push(
      <EditorialCard key="network" index={idx++} topRule onClick={() => setExpandedCard("network")} onSettings={gearHandler("networking")}>
        <NetworkingCard moments={metrics.moments} contacts={metrics.contacts} goal={goal} />
      </EditorialCard>
    );
  }
  if (has("tasks")) {
    cardsList.push(
      <EditorialCard key="tasks" index={idx++} topRule onClick={() => setExpandedCard("tasks")}>
        <TasksCard pendingCount={metrics.pendingTasks} completedToday={metrics.completedTasksToday} />
      </EditorialCard>
    );
  }

  for (const card of customCards) {
    cardsList.push(
      <EditorialCard
        key={`custom:${card.id}`}
        index={idx++}
        topRule
        onClick={() => setExpandedCard(`custom:${card.id}`)}
        accentColor={card.color}
      >
        <CustomCardSummary card={card} entries={customEntries[card.id] || []} />
      </EditorialCard>
    );
  }

  return (
    <>
      <div className="px-6">
        {cardsList}

        {/* Create custom card — dashed blue rule row */}
        <button
          onClick={() => {
            setEditingCustomCard(null);
            setCreatorOpen(true);
          }}
          style={{
            width: "100%",
            padding: "28px 4px",
            borderTop: `1px solid ${COLORS.blue}`,
            background: "transparent",
            color: COLORS.blue,
            cursor: "pointer",
            textAlign: "left",
            display: "flex",
            alignItems: "center",
            gap: 12,
            opacity: 0.6,
          }}
          className="hover:opacity-100 transition-opacity"
        >
          <span style={{ fontSize: RAMP.md, fontWeight: 400, lineHeight: 1 }}>+</span>
          <span style={{ fontSize: RAMP.sm, fontWeight: 500 }}>Create custom card</span>
        </button>

        {/* Weekly Review */}
        <EditorialCard
          key="review"
          index={idx++}
          topRule
          onClick={() => setExpandedCard("review")}
          muted={reviewMuted}
        >
          <ReviewCard review={metrics.review} />
        </EditorialCard>

        {/* Reports — simple row, no settings */}
        <button
          onClick={() => setExpandedCard("reports")}
          style={{
            width: "100%",
            padding: "28px 4px",
            borderTop: `1px solid ${COLORS.blue}`,
            background: "transparent",
            color: COLORS.blue,
            cursor: "pointer",
            textAlign: "left",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
          className="hover:opacity-70 transition-opacity"
        >
          <div>
            <p style={{ fontSize: RAMP.xs, fontWeight: 500, margin: 0 }}>Reports</p>
            <p style={{ fontSize: RAMP.md, fontWeight: 500, margin: "6px 0 0" }}>
              View live metrics across goals
            </p>
          </div>
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="5 2 10 7 5 12" />
          </svg>
        </button>
      </div>

      {/* Settings popover */}
      <CardSettingsPopover
        isOpen={!!settingsCard}
        cardId={settingsCard}
        goal={goal}
        onClose={() => setSettingsCard(null)}
        onSave={(updated) => handleSaveSettings(settingsCard as CardModule, updated)}
      />

      {/* Custom card creator */}
      <CustomCardCreator
        isOpen={creatorOpen}
        onClose={() => setCreatorOpen(false)}
        onSaved={() => {
          setCreatorOpen(false);
          setEditingCustomCard(null);
          fetchData();
        }}
        userId={userId}
        goalId={goal.id}
        existingCard={editingCustomCard}
      />

      {/* Expanded card detail overlay (predefined) */}
      {expandedCard && !expandedCard.startsWith("custom:") && detailTitles[expandedCard] && (
        <EditorialDetail
          isOpen={!!expandedCard}
          onClose={handleClose}
          title={detailTitles[expandedCard]}
          accentColor={expandedCard === "goal" ? goal.color : undefined}
        >
          {expandedCard === "goal" && <GoalCardDetail userId={userId} goal={goal} onGoalUpdated={onGoalUpdated} onArchive={onGoalArchived} />}
          {expandedCard === "daily" && <DailyProofDetail userId={userId} goalId={goal.id} />}
          {expandedCard === "fear" && <FearLogDetail userId={userId} goalId={goal.id} />}
          {expandedCard === "review" && <ReviewDetail userId={userId} goalId={goal.id} />}
          {expandedCard === "jobs" && <JobTrackerDetail userId={userId} goalId={goal.id} />}
          {expandedCard === "network" && <NetworkingDetail userId={userId} goal={goal} />}
          {expandedCard === "tasks" && <TasksDetail userId={userId} goalId={goal.id} />}
          {expandedCard === "events" && <EventsDetail userId={userId} goalId={goal.id} />}
          {expandedCard === "milestones" && <MilestoneDetail userId={userId} goalId={goal.id} />}
          {expandedCard === "reports" && <Reports userId={userId} />}
        </EditorialDetail>
      )}

      {/* Expanded custom card detail */}
      {expandedCustomCard && (
        <EditorialDetail
          isOpen={!!expandedCard}
          onClose={handleClose}
          title={expandedCustomCard.name}
          accentColor={expandedCustomCard.color}
        >
          <CustomCardDetail
            card={expandedCustomCard}
            userId={userId}
            goalId={goal.id}
            onEdit={() => {
              setEditingCustomCard(expandedCustomCard);
              setExpandedCard(null);
              setCreatorOpen(true);
            }}
            onDelete={() => {
              setExpandedCard(null);
              fetchData();
            }}
          />
        </EditorialDetail>
      )}
    </>
  );
}
