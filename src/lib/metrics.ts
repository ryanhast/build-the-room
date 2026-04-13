import type { SupabaseClient } from "@supabase/supabase-js";
import { getISOWeekNumber, getISOWeekYear } from "./dates";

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
