import type { SupabaseClient } from "@supabase/supabase-js";
import { getISOWeekNumber, getISOWeekYear, getPeriodRange, formatDateISO } from "./dates";
import type { Goal } from "./types";
import type { ReportPeriod } from "./dates";
import { getSetting } from "./card-settings";

export interface Metrics {
  period: string;
  type: string;
  proofs: { count: number; dates: string[] };
  builds: { total: number; completed: number; rate: number };
  fears: { logged: number; survived: number; rate: number };
  reviews: {
    count: number;
    avgEnergy: number | null;
    avgConfidence: number | null;
    avgConnection: number | null;
    whatAvoided: string[];
  };
  activeBet: string | null;
  streak: number;
}

function avg(nums: (number | null)[]): number | null {
  const valid = nums.filter((n): n is number => n !== null);
  if (valid.length === 0) return null;
  return Math.round((valid.reduce((a, b) => a + b, 0) / valid.length) * 10) / 10;
}

export async function computeMetrics(
  supabase: SupabaseClient,
  userId: string,
  type: string,
  periodLabel: string
): Promise<Metrics> {
  const now = new Date();
  let dateFilter: { gte: string; lte: string };
  let weekFilter: { weekYear?: number; year?: number } | null = null;

  if (type === "weekly") {
    const weekYear = getISOWeekNumber(now);
    const year = getISOWeekYear(now);
    weekFilter = { weekYear, year };
    // For weekly we filter by week_year fields
    dateFilter = { gte: "", lte: "" }; // unused for weekly
  } else if (type === "monthly") {
    const y = now.getFullYear();
    const m = now.getMonth();
    dateFilter = {
      gte: `${y}-${String(m + 1).padStart(2, "0")}-01`,
      lte: `${y}-${String(m + 1).padStart(2, "0")}-31`,
    };
  } else if (type === "quarterly") {
    const y = now.getFullYear();
    const q = Math.floor(now.getMonth() / 3);
    const startMonth = q * 3;
    const endMonth = startMonth + 2;
    dateFilter = {
      gte: `${y}-${String(startMonth + 1).padStart(2, "0")}-01`,
      lte: `${y}-${String(endMonth + 1).padStart(2, "0")}-31`,
    };
  } else {
    dateFilter = {
      gte: `${now.getFullYear()}-01-01`,
      lte: `${now.getFullYear()}-12-31`,
    };
  }

  // Daily proofs
  let proofsQuery = supabase
    .from("daily_proofs")
    .select("entry_date")
    .eq("user_id", userId);

  if (weekFilter) {
    proofsQuery = proofsQuery
      .eq("week_year", weekFilter.weekYear)
      .eq("year", weekFilter.year);
  } else {
    proofsQuery = proofsQuery
      .gte("entry_date", dateFilter.gte)
      .lte("entry_date", dateFilter.lte);
  }

  const { data: proofData } = await proofsQuery;
  const proofDates = proofData?.map((p) => p.entry_date) || [];
  const uniqueDates = [...new Set(proofDates)];

  // Weekly builds
  let buildsQuery = supabase
    .from("weekly_builds")
    .select("completed")
    .eq("user_id", userId);

  if (weekFilter) {
    buildsQuery = buildsQuery
      .eq("week_year", weekFilter.weekYear)
      .eq("year", weekFilter.year);
  } else {
    buildsQuery = buildsQuery
      .gte("created_at", dateFilter.gte)
      .lte("created_at", dateFilter.lte + "T23:59:59");
  }

  const { data: buildData } = await buildsQuery;
  const totalBuilds = buildData?.length || 0;
  const completedBuilds = buildData?.filter((b) => b.completed).length || 0;

  // Fears
  let fearsQuery = supabase
    .from("fear_log")
    .select("survived")
    .eq("user_id", userId);

  if (weekFilter) {
    fearsQuery = fearsQuery
      .eq("week_year", weekFilter.weekYear)
      .eq("year", weekFilter.year);
  } else {
    fearsQuery = fearsQuery
      .gte("entry_date", dateFilter.gte)
      .lte("entry_date", dateFilter.lte);
  }

  const { data: fearData } = await fearsQuery;
  const fearsLogged = fearData?.length || 0;
  const fearsSurvived = fearData?.filter((f) => f.survived).length || 0;

  // Reviews
  let reviewsQuery = supabase
    .from("weekly_reviews")
    .select("energy_level, confidence_level, connection_level, what_avoided")
    .eq("user_id", userId);

  if (weekFilter) {
    reviewsQuery = reviewsQuery
      .eq("week_year", weekFilter.weekYear)
      .eq("year", weekFilter.year);
  } else {
    reviewsQuery = reviewsQuery
      .gte("created_at", dateFilter.gte)
      .lte("created_at", dateFilter.lte + "T23:59:59");
  }

  const { data: reviewData } = await reviewsQuery;
  const whatAvoided =
    reviewData
      ?.map((r) => r.what_avoided)
      .filter((w): w is string => !!w) || [];

  // Active bet
  const { data: betData } = await supabase
    .from("bets")
    .select("text")
    .eq("user_id", userId)
    .eq("active", true)
    .limit(1)
    .maybeSingle();

  // Streak (all-time)
  const { data: allProofs } = await supabase
    .from("daily_proofs")
    .select("entry_date")
    .eq("user_id", userId);

  const { computeStreak } = await import("./dates");
  const streak = computeStreak(allProofs?.map((p) => p.entry_date) || []);

  return {
    period: periodLabel,
    type,
    proofs: { count: uniqueDates.length, dates: uniqueDates },
    builds: {
      total: totalBuilds,
      completed: completedBuilds,
      rate: totalBuilds > 0 ? Math.round((completedBuilds / totalBuilds) * 100) : 0,
    },
    fears: {
      logged: fearsLogged,
      survived: fearsSurvived,
      rate: fearsLogged > 0 ? Math.round((fearsSurvived / fearsLogged) * 100) : 0,
    },
    reviews: {
      count: reviewData?.length || 0,
      avgEnergy: avg(reviewData?.map((r) => r.energy_level) || []),
      avgConfidence: avg(reviewData?.map((r) => r.confidence_level) || []),
      avgConnection: avg(reviewData?.map((r) => r.connection_level) || []),
      whatAvoided,
    },
    activeBet: betData?.text || null,
    streak,
  };
}

// ---- Per-goal live metrics (used by Reports page) ----

export interface GoalMetrics {
  goalId: string;
  period: ReportPeriod;
  periodStart: string | null;
  periodEnd: string;
  weeksInPeriod: number;
  proofs: { count: number; target: number | null; dates: string[] };
  jobs: { total: number; applied: number; interviewing: number; offer: number; target: number };
  networking: { completed: number; target: number; planned: number };
  fears: { logged: number; survived: number; target: number | null };
  milestones: { total: number; completed: number };
  events: { count: number; avgAttendance: number | null; avgOrganic: number | null; attendanceTarget: number; organicTarget: number };
  reviews: {
    count: number;
    avgEnergy: number | null;
    avgConfidence: number | null;
    avgConnection: number | null;
    whatMoved: string[];
    whatAvoided: string[];
  };
  weeklyTrend: { week: string; proofs: number; moments: number }[];
}

function weeksBetween(startISO: string, endISO: string): number {
  const s = new Date(startISO + "T00:00:00").getTime();
  const e = new Date(endISO + "T00:00:00").getTime();
  return Math.max(1, Math.ceil((e - s) / (7 * 86400000)));
}

export async function computeGoalMetrics(
  supabase: SupabaseClient,
  userId: string,
  goal: Goal,
  period: ReportPeriod
): Promise<GoalMetrics> {
  const { start, end } = getPeriodRange(period);
  const goalId = goal.id;
  const cards = goal.enabled_cards || [];

  // Build scope clauses
  const applyRange = (q: any, col: string) => {
    if (start) q = q.gte(col, start);
    return q.lte(col, end);
  };

  // Fetch all in parallel (skip queries for cards not enabled)
  const [
    proofsRes,
    jobsRes,
    momentsRes,
    momentsPlannedRes,
    fearsRes,
    milestonesRes,
    eventsRes,
    reviewsRes,
  ] = await Promise.all([
    cards.includes("daily_proof")
      ? applyRange(
          supabase.from("daily_proofs").select("entry_date").eq("user_id", userId).eq("goal_id", goalId),
          "entry_date"
        )
      : Promise.resolve({ data: [] as any[] }),
    cards.includes("jobs")
      ? supabase.from("jobs").select("status").eq("user_id", userId).eq("goal_id", goalId)
      : Promise.resolve({ data: [] as any[] }),
    cards.includes("networking")
      ? applyRange(
          supabase
            .from("networking_moments")
            .select("completed_date, planned_date")
            .eq("user_id", userId)
            .eq("goal_id", goalId)
            .eq("completed", true),
          "completed_date"
        )
      : Promise.resolve({ data: [] as any[] }),
    cards.includes("networking")
      ? supabase
          .from("networking_moments")
          .select("id")
          .eq("user_id", userId)
          .eq("goal_id", goalId)
          .eq("completed", false)
          .gte("planned_date", formatDateISO(new Date()))
      : Promise.resolve({ data: [] as any[] }),
    cards.includes("fear_log")
      ? applyRange(
          supabase.from("fear_log").select("survived").eq("user_id", userId).eq("goal_id", goalId),
          "entry_date"
        )
      : Promise.resolve({ data: [] as any[] }),
    cards.includes("milestones")
      ? supabase.from("milestones").select("completed").eq("user_id", userId).eq("goal_id", goalId)
      : Promise.resolve({ data: [] as any[] }),
    cards.includes("events")
      ? applyRange(
          supabase.from("events").select("attendance, organic_percentage").eq("user_id", userId).eq("goal_id", goalId),
          "event_date"
        )
      : Promise.resolve({ data: [] as any[] }),
    applyRange(
      supabase
        .from("weekly_reviews")
        .select("energy_level, confidence_level, connection_level, what_moved, what_avoided")
        .eq("user_id", userId)
        .eq("goal_id", goalId),
      "created_at"
    ),
  ]);

  const proofDates = ((proofsRes.data as any[]) || []).map((r) => r.entry_date);
  const uniqueProofDates = [...new Set(proofDates)];

  const jobs = (jobsRes.data as any[]) || [];
  const jobStatusCount = (s: string) => jobs.filter((j) => j.status === s).length;

  const moments = (momentsRes.data as any[]) || [];
  const plannedFuture = (momentsPlannedRes.data as any[]) || [];

  const fears = (fearsRes.data as any[]) || [];
  const milestones = (milestonesRes.data as any[]) || [];
  const events = (eventsRes.data as any[]) || [];
  const reviews = (reviewsRes.data as any[]) || [];

  const weeksInPeriod = start ? weeksBetween(start, end) : 1;
  const proofWeeklyTarget = getSetting<number>(goal, "daily_proof", "weekly_target", 7);
  const jobsTarget = getSetting<number>(goal, "jobs", "target", 15);
  const networkingWeekly = getSetting<number>(goal, "networking", "weekly_target", 3);
  const fearsWeekly = getSetting<number>(goal, "fear_log", "weekly_target", 0);
  const attendanceTarget = getSetting<number>(goal, "events", "attendance_target", 25);
  const organicTarget = getSetting<number>(goal, "events", "organic_target", 40);

  // Weekly trend buckets
  const trendMap: Record<string, { proofs: number; moments: number }> = {};
  for (const d of uniqueProofDates) {
    const dt = new Date(d + "T00:00:00");
    const key = `${getISOWeekYear(dt)}-W${getISOWeekNumber(dt)}`;
    trendMap[key] = trendMap[key] || { proofs: 0, moments: 0 };
    trendMap[key].proofs++;
  }
  for (const m of moments) {
    if (!m.completed_date) continue;
    const dt = new Date(m.completed_date + "T00:00:00");
    const key = `${getISOWeekYear(dt)}-W${getISOWeekNumber(dt)}`;
    trendMap[key] = trendMap[key] || { proofs: 0, moments: 0 };
    trendMap[key].moments++;
  }
  const weeklyTrend = Object.entries(trendMap)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([week, v]) => ({ week, ...v }));

  const attendances = events.map((e) => e.attendance).filter((n): n is number => n !== null);
  const organics = events.map((e) => e.organic_percentage).filter((n): n is number => n !== null);
  const avgAttend = attendances.length > 0 ? Math.round(attendances.reduce((a, b) => a + b, 0) / attendances.length) : null;
  const avgOrganic = organics.length > 0 ? Math.round(organics.reduce((a, b) => a + b, 0) / organics.length) : null;

  return {
    goalId,
    period,
    periodStart: start,
    periodEnd: end,
    weeksInPeriod,
    proofs: {
      count: uniqueProofDates.length,
      target: period === "all" ? null : proofWeeklyTarget * weeksInPeriod,
      dates: uniqueProofDates,
    },
    jobs: {
      total: jobs.length,
      applied: jobStatusCount("applied"),
      interviewing: jobStatusCount("interviewing"),
      offer: jobStatusCount("offer"),
      target: jobsTarget,
    },
    networking: {
      completed: moments.length,
      target: period === "all" ? networkingWeekly : networkingWeekly * weeksInPeriod,
      planned: plannedFuture.length,
    },
    fears: {
      logged: fears.length,
      survived: fears.filter((f) => f.survived).length,
      target: period === "all" || fearsWeekly === 0 ? null : fearsWeekly * weeksInPeriod,
    },
    milestones: {
      total: milestones.length,
      completed: milestones.filter((m) => m.completed).length,
    },
    events: {
      count: events.length,
      avgAttendance: avgAttend,
      avgOrganic: avgOrganic,
      attendanceTarget,
      organicTarget,
    },
    reviews: {
      count: reviews.length,
      avgEnergy: avg(reviews.map((r) => r.energy_level)),
      avgConfidence: avg(reviews.map((r) => r.confidence_level)),
      avgConnection: avg(reviews.map((r) => r.connection_level)),
      whatMoved: reviews.map((r) => r.what_moved).filter((s): s is string => !!s),
      whatAvoided: reviews.map((r) => r.what_avoided).filter((s): s is string => !!s),
    },
    weeklyTrend,
  };
}
