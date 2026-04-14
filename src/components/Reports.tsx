"use client";

import { useState, useEffect, useCallback } from "react";
import { createClient } from "@/lib/supabase";
import { computeGoalMetrics, type GoalMetrics } from "@/lib/metrics";
import { getPeriodLabel, type ReportPeriod } from "@/lib/dates";
import type { Goal } from "@/lib/types";
import GoalReportCard from "./GoalReportCard";
import ExportPDFButton from "./ExportPDFButton";

const PERIOD_LABELS: Record<ReportPeriod, string> = {
  week: "This Week",
  month: "This Month",
  quarter: "This Quarter",
  all: "All Time",
};

export default function Reports({ userId }: { userId: string }) {
  const [period, setPeriod] = useState<ReportPeriod>("week");
  const [goals, setGoals] = useState<Goal[]>([]);
  const [metricsByGoal, setMetricsByGoal] = useState<Record<string, GoalMetrics>>({});
  const [synthesesByGoal, setSynthesesByGoal] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const supabase = createClient();

  const loadReports = useCallback(async () => {
    setLoading(true);
    const { data: goalsData } = await supabase
      .from("goals")
      .select("*")
      .eq("user_id", userId)
      .eq("active", true)
      .order("sort_order");

    const activeGoals = (goalsData as Goal[]) || [];
    setGoals(activeGoals);

    const metricsResults = await Promise.all(
      activeGoals.map((g) => computeGoalMetrics(supabase, userId, g, period))
    );

    const metricsMap: Record<string, GoalMetrics> = {};
    activeGoals.forEach((g, i) => {
      metricsMap[g.id] = metricsResults[i];
    });
    setMetricsByGoal(metricsMap);

    const periodLabel = getPeriodLabel(period);
    const { data: cachedReports } = await supabase
      .from("reports")
      .select("*")
      .eq("user_id", userId)
      .eq("period_label", periodLabel);

    const syntheses: Record<string, string> = {};
    for (const report of (cachedReports as any[]) || []) {
      const goalId = (report.content as any)?.goalId;
      if (goalId && report.ai_synthesis) {
        syntheses[goalId] = report.ai_synthesis;
      }
    }
    setSynthesesByGoal(syntheses);
    setLoading(false);
  }, [supabase, userId, period]);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  return (
    <div className="pb-8">
      {/* Period selector + PDF button in same row */}
      <div className="flex items-center justify-between gap-3 flex-wrap mb-5">
        <div className="flex gap-1.5 flex-wrap">
          {(Object.keys(PERIOD_LABELS) as ReportPeriod[]).map((p) => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className={`px-3 py-1.5 text-[12px] font-medium rounded-full transition-colors ${
                period === p
                  ? "bg-white text-[#1a1a1a]"
                  : "bg-white/8 text-text opacity-65 hover:opacity-100"
              }`}
            >
              {PERIOD_LABELS[p]}
            </button>
          ))}
        </div>
        <ExportPDFButton
          goals={goals}
          metricsByGoal={metricsByGoal}
          synthesesByGoal={synthesesByGoal}
          period={period}
          periodLabel={getPeriodLabel(period)}
        />
      </div>

      {loading && (
        <p className="text-[14px] opacity-45 text-center mt-8 text-text">
          Loading...
        </p>
      )}

      {!loading && goals.length === 0 && (
        <p className="text-[14px] opacity-45 text-center mt-8 text-text">
          No active goals to report on.
        </p>
      )}

      <div className="space-y-3">
        {goals.map((goal) => {
          const m = metricsByGoal[goal.id];
          if (!m) return null;
          return (
            <GoalReportCard
              key={goal.id}
              goal={goal}
              metrics={m}
              period={period}
              aiSynthesis={synthesesByGoal[goal.id] || null}
              onSynthesisGenerated={(text) =>
                setSynthesesByGoal((prev) => ({ ...prev, [goal.id]: text }))
              }
            />
          );
        })}
      </div>
    </div>
  );
}
