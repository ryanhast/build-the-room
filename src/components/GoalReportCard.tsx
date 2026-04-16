"use client";

import { useState } from "react";
import { formatDateHuman, type ReportPeriod } from "@/lib/dates";
import { COLORS, RAMP } from "@/lib/type-scale";
import EditorialLabel from "./editorial/EditorialLabel";
import type { Goal } from "@/lib/types";
import type { GoalMetrics } from "@/lib/metrics";

interface Props {
  goal: Goal;
  metrics: GoalMetrics;
  period: ReportPeriod;
  aiSynthesis: string | null;
  onSynthesisGenerated: (text: string) => void;
}

function StatCell({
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
    <div style={{ padding: "12px 0" }}>
      <p
        style={{
          fontSize: RAMP.xs,
          fontWeight: 500,
          color: COLORS.blue,
          margin: "0 0 6px",
        }}
      >
        {label}
      </p>
      <div style={{ display: "flex", alignItems: "baseline", gap: 6 }}>
        <span
          style={{
            fontSize: RAMP.xl,
            fontWeight: 700,
            lineHeight: 1,
            letterSpacing: "-0.02em",
            fontVariantNumeric: "tabular-nums",
          }}
        >
          {value}
        </span>
        {target != null && (
          <span style={{ fontSize: RAMP.xs, opacity: 0.55, fontVariantNumeric: "tabular-nums" }}>
            / {target}
          </span>
        )}
      </div>
      {suffix && (
        <p style={{ fontSize: RAMP.xs, opacity: 0.5, margin: "4px 0 0" }}>{suffix}</p>
      )}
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
    <div
      style={{
        position: "relative",
        padding: "24px 0 24px 20px",
        borderTop: `1px solid ${COLORS.blue}`,
      }}
    >
      {/* 2px goal color rule on the left, inset from the edge */}
      <span
        aria-hidden
        style={{
          position: "absolute",
          top: 24,
          bottom: 24,
          left: 0,
          width: 2,
          backgroundColor: goal.color,
        }}
      />

      {/* Header */}
      <div style={{ marginBottom: 20 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 6 }}>
          <EditorialLabel>
            {goal.short_name || goal.title.split(" ").slice(0, 3).join(" ")}
          </EditorialLabel>
        </div>
        <h3
          style={{
            fontSize: RAMP.md,
            fontWeight: 700,
            lineHeight: 1.2,
            letterSpacing: "-0.01em",
            color: COLORS.blue,
            margin: "0 0 6px",
          }}
        >
          {goal.title}
        </h3>
        <p style={{ fontSize: RAMP.xs, opacity: 0.5, margin: 0, fontVariantNumeric: "tabular-nums" }}>
          {metrics.periodStart
            ? `${formatDateHuman(metrics.periodStart)} — ${formatDateHuman(metrics.periodEnd)}`
            : `Through ${formatDateHuman(metrics.periodEnd)}`}
        </p>
      </div>

      {/* Stat grid — only enabled cards */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(2, 1fr)",
          columnGap: 16,
          rowGap: 0,
          marginBottom: 20,
          borderTop: `1px solid rgba(0,55,255,0.25)`,
          borderBottom: `1px solid rgba(0,55,255,0.25)`,
        }}
      >
        {cards.includes("daily_proof") && (
          <StatCell
            label="Proofs"
            value={metrics.proofs.count}
            target={metrics.proofs.target}
            suffix={period !== "all" ? "logged" : undefined}
          />
        )}
        {cards.includes("networking") && (
          <StatCell
            label="Networking"
            value={metrics.networking.completed}
            target={metrics.networking.target}
            suffix="moments"
          />
        )}
        {cards.includes("jobs") && (
          <StatCell
            label="Applications"
            value={metrics.jobs.applied}
            target={metrics.jobs.target}
            suffix="submitted"
          />
        )}
        {cards.includes("fear_log") && (
          <StatCell
            label="Fears"
            value={`${metrics.fears.survived}/${metrics.fears.logged}`}
            suffix="survived"
          />
        )}
        {cards.includes("milestones") && (
          <StatCell
            label="Milestones"
            value={`${metrics.milestones.completed}/${metrics.milestones.total}`}
            suffix="complete"
          />
        )}
        {cards.includes("events") && (
          <StatCell
            label="Events"
            value={metrics.events.count}
            suffix={metrics.events.avgAttendance != null ? `${metrics.events.avgAttendance} avg` : "hosted"}
          />
        )}
      </div>

      {/* Trend bars — blue fill, not goal color. Plan: goal color only as the 2px left rule. */}
      {metrics.weeklyTrend.length > 1 && (
        <div style={{ marginBottom: 20 }}>
          <EditorialLabel>Weekly activity</EditorialLabel>
          <div
            style={{
              display: "flex",
              alignItems: "flex-end",
              gap: 3,
              height: 64,
              marginTop: 10,
            }}
          >
            {metrics.weeklyTrend.map((w) => {
              const total = w.proofs + w.moments;
              const h = Math.round((total / maxTrend) * 100);
              return (
                <div
                  key={w.week}
                  style={{
                    flex: 1,
                    minHeight: 2,
                    height: `${h}%`,
                    backgroundColor: COLORS.blue,
                    opacity: total === 0 ? 0.15 : 0.85,
                    transition: "height 300ms",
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
        <div
          style={{
            marginBottom: 20,
            padding: "14px 16px",
            border: `1px solid rgba(0,55,255,0.3)`,
          }}
        >
          <EditorialLabel>Reviews ({metrics.reviews.count})</EditorialLabel>
          <div style={{ display: "flex", gap: 24, margin: "10px 0" }}>
            <div>
              <span style={{ fontSize: RAMP.md, fontWeight: 700, fontVariantNumeric: "tabular-nums" }}>
                {metrics.reviews.avgEnergy ?? "—"}
              </span>
              <span style={{ fontSize: RAMP.xs, opacity: 0.5, marginLeft: 4 }}>energy</span>
            </div>
            <div>
              <span style={{ fontSize: RAMP.md, fontWeight: 700, fontVariantNumeric: "tabular-nums" }}>
                {metrics.reviews.avgConfidence ?? "—"}
              </span>
              <span style={{ fontSize: RAMP.xs, opacity: 0.5, marginLeft: 4 }}>conf</span>
            </div>
            <div>
              <span style={{ fontSize: RAMP.md, fontWeight: 700, fontVariantNumeric: "tabular-nums" }}>
                {metrics.reviews.avgConnection ?? "—"}
              </span>
              <span style={{ fontSize: RAMP.xs, opacity: 0.5, marginLeft: 4 }}>conn</span>
            </div>
          </div>
          {metrics.reviews.whatMoved.length > 0 && (
            <p style={{ fontSize: RAMP.xs, opacity: 0.75, margin: "0 0 4px", lineHeight: 1.4 }}>
              <span style={{ opacity: 0.6 }}>Moved:</span> {metrics.reviews.whatMoved.join(" · ")}
            </p>
          )}
          {metrics.reviews.whatAvoided.length > 0 && (
            <p style={{ fontSize: RAMP.xs, opacity: 0.75, margin: 0, lineHeight: 1.4 }}>
              <span style={{ opacity: 0.6 }}>Avoided:</span> {metrics.reviews.whatAvoided.join(" · ")}
            </p>
          )}
        </div>
      )}

      {/* AI synthesis */}
      {aiSynthesis ? (
        <div
          style={{
            padding: "14px 16px",
            border: `1px solid rgba(0,55,255,0.3)`,
          }}
        >
          <EditorialLabel>AI insights</EditorialLabel>
          <p
            style={{
              fontSize: RAMP.xs,
              whiteSpace: "pre-wrap",
              lineHeight: 1.5,
              margin: "8px 0 0",
            }}
          >
            {aiSynthesis}
          </p>
        </div>
      ) : (
        <button
          onClick={generateInsights}
          disabled={generating}
          style={{
            width: "100%",
            padding: "10px 16px",
            fontSize: RAMP.xs,
            fontWeight: 500,
            background: "transparent",
            color: COLORS.blue,
            border: `1px solid ${COLORS.blue}`,
            cursor: generating ? "not-allowed" : "pointer",
            opacity: generating ? 0.4 : 1,
          }}
        >
          {generating ? "Generating insights..." : "Generate insights"}
        </button>
      )}
      {error && (
        <p style={{ fontSize: RAMP.xs, opacity: 0.75, marginTop: 8 }}>
          {error}
        </p>
      )}
    </div>
  );
}
