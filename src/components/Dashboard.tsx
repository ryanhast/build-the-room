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
import type { Goal, WeeklyReview, Job, Contact, Event, Milestone, NetworkingMoment, CardModule, CustomCard, CustomCardEntry } from "@/lib/types";

import BentoCard from "./BentoCard";
import CardDetail from "./CardDetail";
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

  const specialCards = (["jobs", "events", "milestones"] as CardModule[]).filter((c) => has(c));
  const row3Cards = (["fear_log", "networking", "tasks"] as CardModule[]).filter((c) => has(c));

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

    // Fetch custom cards + their entries in parallel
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
    // updated here is already the full merged CardSettings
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

  type DetailConfig = { title: string; variant: "bet" | "daily" | "weekly" | "fear" | "review" | "job" | "network" | "followup" | "metrics" };
  const detailConfigs: Record<string, DetailConfig> = {
    goal: { title: "Goal", variant: "bet" },
    daily: { title: "Daily Proof", variant: "daily" },
    fear: { title: "Fear Log", variant: "fear" },
    review: { title: "Weekly Review", variant: "review" },
    jobs: { title: "Job Tracker", variant: "job" },
    network: { title: "Network", variant: "network" },
    reports: { title: "Reports", variant: "metrics" }, // will use override bg
    tasks: { title: "Tasks", variant: "weekly" },
    events: { title: "Events", variant: "job" },
    milestones: { title: "Milestones", variant: "job" },
  };

  const config = expandedCard && !expandedCard.startsWith("custom:") ? detailConfigs[expandedCard] : null;
  const expandedCustomCard = expandedCard?.startsWith("custom:")
    ? customCards.find((c) => c.id === expandedCard.slice(7)) || null
    : null;
  const row3Cols = row3Cards.length === 0 ? "" : row3Cards.length === 1 ? "grid-cols-1" : row3Cards.length === 2 ? "grid-cols-1 sm:grid-cols-2" : "grid-cols-1 sm:grid-cols-3";

  // Helper to wire gear icon click
  const gearHandler = (cardId: CardModule) =>
    hasSettings(cardId) ? () => setSettingsCard(cardId) : undefined;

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

        {/* Row 2: Daily Proof + Special cards */}
        {(has("daily_proof") || specialCards.length > 0) && (() => {
          const row2Count = (has("daily_proof") ? 1 : 0) + specialCards.length;
          // If odd number of cards, the last one spans both columns to avoid an orphan
          const lastFullWidth = row2Count > 1 && row2Count % 2 === 1;
          const lastIdx = row2Count - 1;
          const spanClass = (i: number) => (lastFullWidth && i === lastIdx ? "sm:col-span-2" : "");

          let i = 0;
          return (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3">
              {has("daily_proof") && (() => {
                const myIdx = i++;
                return (
                  <BentoCard key="daily" variant="daily" index={1} onClick={() => setExpandedCard("daily")} onSettings={gearHandler("daily_proof")} className={spanClass(myIdx)}>
                    <DailyProofCard streak={metrics.streak} todayCount={metrics.todayProofCount} weekCount={metrics.weekProofCount} goal={goal} />
                  </BentoCard>
                );
              })()}
              {specialCards.map((card) => {
                const myIdx = i++;
                const sc = spanClass(myIdx);
                if (card === "jobs") {
                  return (
                    <BentoCard key="jobs" variant="job" index={2 + myIdx} onClick={() => setExpandedCard("jobs")} onSettings={gearHandler("jobs")} className={sc}>
                      <JobTrackerCard jobs={metrics.jobs} goal={goal} />
                    </BentoCard>
                  );
                }
                if (card === "events") {
                  return (
                    <BentoCard key="events" variant="job" index={2 + myIdx} onClick={() => setExpandedCard("events")} onSettings={gearHandler("events")} className={sc}>
                      <EventsCard events={metrics.events} />
                    </BentoCard>
                  );
                }
                if (card === "milestones") {
                  return (
                    <BentoCard key="milestones" variant="job" index={2 + myIdx} onClick={() => setExpandedCard("milestones")} className={sc}>
                      <MilestoneCard milestones={metrics.milestones} />
                    </BentoCard>
                  );
                }
                return null;
              })}
            </div>
          );
        })()}

        {/* Row 3: Fear Log, Networking, Tasks (dynamic) */}
        {row3Cards.length > 0 && (
          <div className={`grid ${row3Cols} gap-3 mb-3`}>
            {has("fear_log") && (
              <BentoCard variant="fear" index={3} onClick={() => setExpandedCard("fear")} onSettings={gearHandler("fear_log")}>
                <FearLogCard logged={metrics.fearsLogged} survived={metrics.fearsSurvived} weekCount={metrics.weekFearsCount} goal={goal} />
              </BentoCard>
            )}
            {has("networking") && (
              <BentoCard variant="network" index={4} onClick={() => setExpandedCard("network")} onSettings={gearHandler("networking")}>
                <NetworkingCard moments={metrics.moments} contacts={metrics.contacts} goal={goal} />
              </BentoCard>
            )}
            {has("tasks") && (
              <BentoCard variant="weekly" index={5} onClick={() => setExpandedCard("tasks")}>
                <TasksCard pendingCount={metrics.pendingTasks} completedToday={metrics.completedTasksToday} />
              </BentoCard>
            )}
          </div>
        )}

        {/* Custom cards row */}
        {customCards.length > 0 && (() => {
          const count = customCards.length;
          const lastFullWidth = count > 1 && count % 2 === 1;
          return (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3">
              {customCards.map((card, i) => (
                <BentoCard
                  key={card.id}
                  variant="metrics"
                  index={7 + i}
                  onClick={() => setExpandedCard(`custom:${card.id}`)}
                  overrideBg={card.color}
                  className={lastFullWidth && i === count - 1 ? "sm:col-span-2" : ""}
                >
                  <CustomCardSummary card={card} entries={customEntries[card.id] || []} />
                </BentoCard>
              ))}
            </div>
          );
        })()}

        {/* Create custom card: dashed-border card matching grid style */}
        <button
          onClick={() => {
            setEditingCustomCard(null);
            setCreatorOpen(true);
          }}
          className="w-full mb-3 p-6 rounded-[22px] border-2 border-dashed border-white/15 bg-transparent text-dim opacity-55 hover:opacity-85 hover:border-white/25 transition-all duration-150 flex items-center justify-center gap-2"
        >
          <span className="text-[20px] font-light">+</span>
          <span className="text-[14px] font-medium">Create custom card</span>
        </button>

        {/* Row 4: Review - always full width */}
        <BentoCard variant="review" index={6} onClick={() => setExpandedCard("review")} muted={reviewMuted}>
          <ReviewCard review={metrics.review} />
        </BentoCard>

        {/* Reports: proper button as a grid card */}
        <button
          onClick={() => setExpandedCard("reports")}
          className="w-full mt-3 p-5 rounded-[22px] bg-white/6 hover:bg-white/10 transition-colors text-text flex items-center justify-between"
        >
          <div className="text-left">
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] opacity-50">
              Reports
            </p>
            <p className="text-[15px] font-medium mt-0.5">
              View live metrics across goals
            </p>
          </div>
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="opacity-50">
            <polyline points="6 3 13 9 6 15" />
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
        onSaved={(saved) => {
          setCreatorOpen(false);
          setEditingCustomCard(null);
          fetchData();
        }}
        userId={userId}
        goalId={goal.id}
        existingCard={editingCustomCard}
      />

      {/* Expanded card detail overlay (predefined) */}
      {config && (
        <CardDetail
          isOpen={!!expandedCard}
          onClose={handleClose}
          title={config.title}
          variant={config.variant}
          overrideBg={expandedCard === "reports" ? "#000000" : undefined}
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
        </CardDetail>
      )}

      {/* Expanded custom card detail */}
      {expandedCustomCard && (
        <CardDetail
          isOpen={!!expandedCard}
          onClose={handleClose}
          title={expandedCustomCard.name}
          variant="metrics"
          overrideBg={expandedCustomCard.color}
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
        </CardDetail>
      )}
    </>
  );
}
