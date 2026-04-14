"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase";
import { formatDateHuman, type ReportPeriod } from "@/lib/dates";
import type { Goal } from "@/lib/types";
import type { GoalMetrics } from "@/lib/metrics";

interface Props {
  goal: Goal;
  metrics: GoalMetrics;
  period: ReportPeriod;
  aiSynthesis: string | null;
  onSynthesisGenerated: (text: string) => void;
}

function StatBox({
  label,
  value,
  target,
  suffix,
}: {
  label: string;
  value: string | number;
  target?: string | number | null;
  suffix?: string;
}) {
  return (
    <div className="p-3 rounded-[10px] bg-black/4">
      <p className="text-[10px] font-semibold uppercase tracking-[0.08em] opacity-45 mb-1">
        {label}
      </p>
      <div className="flex items-baseline gap-1">
        <span
          className="text-[24px] font-bold text-text"
          style={{ fontFamily: "var(--font-display)" }}
        >
          {value}
        </span>
        {target != null && <span className="text-[12px] opacity-50">/ {target}</span>}
        {suffix && <span className="text-[11px] opacity-45">{suffix}</span>}
      </div>
    </div>
  );
}

export default function GoalReportCard({
  goal,
  metrics,
  period,
  aiSynthesis,
  onSynthesisGenerated,
}: Props) {
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState("");
  const supabase = createClient();
  const cards = goal.enabled_cards || [];

  async function generateInsights() {
    setGenerating(true);
    setError("");
    try {
      const res = await fetch("/api/reports/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: period === "all" ? "yearly" : period === "quarter" ? "quarterly" : period === "month" ? "monthly" : "weekly",
          goalId: goal.id,
          period,
        }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed");
      }
      const data = await res.json();
      if (data.ai_synthesis) onSynthesisGenerated(data.ai_synthesis);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed");
    } finally {
      setGenerating(false);
    }
  }

  const maxTrend = Math.max(1, ...metrics.weeklyTrend.map((w) => w.proofs + w.moments));

  return (
    <div className="rounded-[20px] p-6 bg-[#1a1a1a] border-l-4" style={{ borderLeftColor: goal.color }}>
      <div className="mb-4">
        <p className="text-[11px] font-semibold uppercase tracking-[0.08em] opacity-40 mb-1">
          {goal.short_name || goal.title.split(" ").slice(0, 3).join(" ")}
        </p>
        <h3
          className="text-[20px] font-bold text-text leading-tight"
          style={{ fontFamily: "var(--font-display)" }}
        >
          {goal.title}
        </h3>
        <p className="text-[11px] opacity-40 mt-1">
          {metrics.periodStart
            ? `${formatDateHuman(metrics.periodStart)} — ${formatDateHuman(metrics.periodEnd)}`
            : `Through ${formatDateHuman(metrics.periodEnd)}`}
        </p>
      </div>

      {/* Stat grid */}
      <div className="grid grid-cols-2 gap-2 mb-5">
        {cards.includes("daily_proof") && (
          <StatBox label="Proofs" value={metrics.proofs.count} target={metrics.proofs.target} />
        )}
        {cards.includes("networking") && (
          <StatBox label="Moments" value={metrics.networking.completed} target={metrics.networking.target} />
        )}
        {cards.includes("jobs") && (
          <StatBox label="Applications" value={metrics.jobs.applied} target={metrics.jobs.target} />
        )}
        {cards.includes("fear_log") && (
          <StatBox label="Fears" value={`${metrics.fears.survived}/${metrics.fears.logged}`} suffix="survived" />
        )}
        {cards.includes("milestones") && (
          <StatBox label="Milestones" value={`${metrics.milestones.completed}/${metrics.milestones.total}`} />
        )}
        {cards.includes("events") && (
          <StatBox label="Events" value={metrics.events.count} target={metrics.events.avgAttendance ? `${metrics.events.avgAttendance} avg` : null} />
        )}
      </div>

      {/* Trend bars */}
      {metrics.weeklyTrend.length > 1 && (
        <div className="mb-5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.08em] opacity-40 mb-2">
            Weekly activity
          </p>
          <div className="flex items-end gap-1 h-16">
            {metrics.weeklyTrend.map((w) => {
              const total = w.proofs + w.moments;
              const h = Math.round((total / maxTrend) * 100);
              return (
                <div
                  key={w.week}
                  className="flex-1 rounded-t-[3px] min-h-[2px] transition-all duration-300"
                  style={{
                    backgroundColor: goal.color,
                    height: `${h}%`,
                    opacity: total === 0 ? 0.15 : 0.8,
                  }}
                  title={`${w.week}: ${w.proofs} proofs, ${w.moments} moments`}
                />
              );
            })}
          </div>
        </div>
      )}

      {/* Review summary */}
      {metrics.reviews.count > 0 && (
        <div className="mb-5 p-3 rounded-[10px] bg-black/4">
          <p className="text-[11px] font-semibold uppercase tracking-[0.08em] opacity-45 mb-2">
            Reviews ({metrics.reviews.count})
          </p>
          <div className="flex gap-4 mb-2">
            <div>
              <span className="text-[16px] font-bold text-text">{metrics.reviews.avgEnergy ?? "—"}</span>
              <span className="text-[10px] opacity-40 ml-1">energy</span>
            </div>
            <div>
              <span className="text-[16px] font-bold text-text">{metrics.reviews.avgConfidence ?? "—"}</span>
              <span className="text-[10px] opacity-40 ml-1">conf</span>
            </div>
            <div>
              <span className="text-[16px] font-bold text-text">{metrics.reviews.avgConnection ?? "—"}</span>
              <span className="text-[10px] opacity-40 ml-1">conn</span>
            </div>
          </div>
          {metrics.reviews.whatMoved.length > 0 && (
            <p className="text-[12px] opacity-60 mb-1">
              <span className="opacity-50">Moved:</span> {metrics.reviews.whatMoved.join(" · ")}
            </p>
          )}
          {metrics.reviews.whatAvoided.length > 0 && (
            <p className="text-[12px] opacity-60">
              <span className="opacity-50">Avoided:</span> {metrics.reviews.whatAvoided.join(" · ")}
            </p>
          )}
        </div>
      )}

      {/* AI synthesis */}
      {aiSynthesis ? (
        <div className="p-4 rounded-[10px] bg-black/4">
          <p className="text-[11px] font-semibold uppercase tracking-[0.08em] opacity-45 mb-2">
            AI insights
          </p>
          <p className="text-[13px] text-text whitespace-pre-wrap leading-relaxed">{aiSynthesis}</p>
        </div>
      ) : (
        <button
          onClick={generateInsights}
          disabled={generating}
          className="w-full py-2.5 text-[13px] rounded-[10px] bg-black/6 hover:bg-black/12 transition-colors disabled:opacity-30"
        >
          {generating ? "Generating insights..." : "Generate insights"}
        </button>
      )}
      {error && <p className="text-[11px] text-red-400 mt-2">{error}</p>}
    </div>
  );
}
