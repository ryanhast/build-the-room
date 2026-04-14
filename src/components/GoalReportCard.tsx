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

type TintVariant = "mint" | "olive" | "coral" | "lavender" | "yellow" | "blue" | "peach" | "pink" | "neutral";

const TINT_BG: Record<TintVariant, string> = {
  mint: "rgba(197, 232, 213, 0.12)",
  olive: "rgba(200, 200, 75, 0.12)",
  coral: "rgba(232, 93, 58, 0.15)",
  lavender: "rgba(212, 197, 226, 0.12)",
  yellow: "rgba(255, 229, 0, 0.12)",
  blue: "rgba(184, 212, 232, 0.12)",
  peach: "rgba(255, 214, 165, 0.12)",
  pink: "rgba(232, 197, 216, 0.12)",
  neutral: "rgba(255, 255, 255, 0.05)",
};

const TINT_ACCENT: Record<TintVariant, string> = {
  mint: "#C5E8D5",
  olive: "#C8C84B",
  coral: "#E85D3A",
  lavender: "#D4C5E2",
  yellow: "#FFE500",
  blue: "#B8D4E8",
  peach: "#FFD6A5",
  pink: "#E8C5D8",
  neutral: "rgba(255,255,255,0.55)",
};

function StatCell({
  label,
  value,
  target,
  suffix,
  tint = "neutral",
}: {
  label: string;
  value: string | number;
  target?: string | number | null;
  suffix?: string;
  tint?: TintVariant;
}) {
  return (
    <div
      className="p-3 rounded-[12px]"
      style={{ backgroundColor: TINT_BG[tint] }}
    >
      <p
        className="text-[10px] font-semibold uppercase tracking-[0.08em] mb-1.5"
        style={{ color: TINT_ACCENT[tint] }}
      >
        {label}
      </p>
      <div className="flex items-baseline gap-1">
        <span
          className="text-[28px] font-bold text-text leading-none"
          style={{ fontFamily: "var(--font-display)" }}
        >
          {value}
        </span>
        {target != null && <span className="text-[12px] opacity-50">/ {target}</span>}
      </div>
      {suffix && <p className="text-[11px] opacity-45 mt-1">{suffix}</p>}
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
    <div className="rounded-[20px] p-5 bg-[#1a1a1a] border-l-4" style={{ borderLeftColor: goal.color }}>
      {/* Header */}
      <div className="mb-5">
        <p className="text-[11px] font-semibold uppercase tracking-[0.08em] opacity-40 mb-1 text-text">
          {goal.short_name || goal.title.split(" ").slice(0, 3).join(" ")}
        </p>
        <h3
          className="text-[20px] font-bold text-text leading-tight"
          style={{ fontFamily: "var(--font-display)" }}
        >
          {goal.title}
        </h3>
        <p className="text-[11px] opacity-40 text-text mt-1">
          {metrics.periodStart
            ? `${formatDateHuman(metrics.periodStart)} — ${formatDateHuman(metrics.periodEnd)}`
            : `Through ${formatDateHuman(metrics.periodEnd)}`}
        </p>
      </div>

      {/* Stat grid - only enabled cards */}
      <div className="grid grid-cols-2 gap-2 mb-5">
        {cards.includes("daily_proof") && (
          <StatCell
            label="Proofs"
            value={metrics.proofs.count}
            target={metrics.proofs.target}
            suffix={period !== "all" ? "logged" : undefined}
            tint="mint"
          />
        )}
        {cards.includes("networking") && (
          <StatCell
            label="Networking"
            value={metrics.networking.completed}
            target={metrics.networking.target}
            suffix="moments"
            tint="peach"
          />
        )}
        {cards.includes("jobs") && (
          <StatCell
            label="Applications"
            value={metrics.jobs.applied}
            target={metrics.jobs.target}
            suffix="submitted"
            tint="blue"
          />
        )}
        {cards.includes("fear_log") && (
          <StatCell
            label="Fears"
            value={`${metrics.fears.survived}/${metrics.fears.logged}`}
            suffix="survived"
            tint="coral"
          />
        )}
        {cards.includes("milestones") && (
          <StatCell
            label="Milestones"
            value={`${metrics.milestones.completed}/${metrics.milestones.total}`}
            suffix="complete"
            tint="blue"
          />
        )}
        {cards.includes("events") && (
          <StatCell
            label="Events"
            value={metrics.events.count}
            suffix={metrics.events.avgAttendance != null ? `${metrics.events.avgAttendance} avg` : "hosted"}
            tint="blue"
          />
        )}
      </div>

      {/* Trend bars */}
      {metrics.weeklyTrend.length > 1 && (
        <div className="mb-5">
          <p className="text-[10px] font-semibold uppercase tracking-[0.08em] opacity-40 mb-2 text-text">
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
        <div className="mb-5 p-4 rounded-[12px] bg-white/5">
          <p className="text-[10px] font-semibold uppercase tracking-[0.08em] opacity-45 mb-2 text-text">
            Reviews ({metrics.reviews.count})
          </p>
          <div className="flex gap-4 mb-3">
            <div>
              <span className="text-[18px] font-bold text-text">{metrics.reviews.avgEnergy ?? "—"}</span>
              <span className="text-[10px] opacity-40 ml-1 text-text">energy</span>
            </div>
            <div>
              <span className="text-[18px] font-bold text-text">{metrics.reviews.avgConfidence ?? "—"}</span>
              <span className="text-[10px] opacity-40 ml-1 text-text">conf</span>
            </div>
            <div>
              <span className="text-[18px] font-bold text-text">{metrics.reviews.avgConnection ?? "—"}</span>
              <span className="text-[10px] opacity-40 ml-1 text-text">conn</span>
            </div>
          </div>
          {metrics.reviews.whatMoved.length > 0 && (
            <p className="text-[12px] opacity-70 mb-1 text-text">
              <span className="opacity-60">Moved:</span> {metrics.reviews.whatMoved.join(" · ")}
            </p>
          )}
          {metrics.reviews.whatAvoided.length > 0 && (
            <p className="text-[12px] opacity-70 text-text">
              <span className="opacity-60">Avoided:</span> {metrics.reviews.whatAvoided.join(" · ")}
            </p>
          )}
        </div>
      )}

      {/* AI synthesis */}
      {aiSynthesis ? (
        <div className="p-4 rounded-[12px] bg-white/5">
          <p className="text-[10px] font-semibold uppercase tracking-[0.08em] opacity-45 mb-2 text-text">
            AI insights
          </p>
          <p className="text-[13px] text-text whitespace-pre-wrap leading-relaxed">{aiSynthesis}</p>
        </div>
      ) : (
        <button
          onClick={generateInsights}
          disabled={generating}
          className="w-full py-2.5 text-[13px] rounded-[12px] bg-white/5 hover:bg-white/10 transition-colors disabled:opacity-30 text-text"
        >
          {generating ? "Generating insights..." : "Generate insights"}
        </button>
      )}
      {error && <p className="text-[11px] text-red-400 mt-2">{error}</p>}
    </div>
  );
}
