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

    // Compute metrics per goal in parallel
    const metricsResults = await Promise.all(
      activeGoals.map((g) => computeGoalMetrics(supabase, userId, g, period))
    );

    const metricsMap: Record<string, GoalMetrics> = {};
    activeGoals.forEach((g, i) => {
      metricsMap[g.id] = metricsResults[i];
    });
    setMetricsByGoal(metricsMap);

    // Load any cached AI syntheses for this period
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
      {/* Period selector + PDF */}
      <div className="mb-6">
        <div className="flex gap-2 flex-wrap mb-3">
          {(Object.keys(PERIOD_LABELS) as ReportPeriod[]).map((p) => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className={`label-pill cursor-pointer ${period === p ? "bg-black/15" : "bg-black/5"}`}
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

      {loading && <p className="text-[14px] opacity-45 text-center mt-8">Loading...</p>}

      {!loading && goals.length === 0 && (
        <p className="text-[14px] opacity-45 text-center mt-8">No active goals to report on.</p>
      )}

      <div className="space-y-4">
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
