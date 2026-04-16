"use client";

import { Document, Page, Text, View, StyleSheet, Font } from "@react-pdf/renderer";
import type { Goal } from "@/lib/types";
import type { GoalMetrics } from "@/lib/metrics";

// Register Space Grotesk so the PDF matches the Editorial canvas on-screen.
// TTFs are sourced from the fontsource mirror on unpkg — stable public URLs
// that don't require bundling font binaries into the app.
Font.register({
  family: "Space Grotesk",
  fonts: [
    {
      src: "https://unpkg.com/@fontsource/space-grotesk/files/space-grotesk-latin-400-normal.ttf",
      fontWeight: 400,
    },
    {
      src: "https://unpkg.com/@fontsource/space-grotesk/files/space-grotesk-latin-500-normal.ttf",
      fontWeight: 500,
    },
    {
      src: "https://unpkg.com/@fontsource/space-grotesk/files/space-grotesk-latin-700-normal.ttf",
      fontWeight: 700,
    },
  ],
});

// Editorial tokens (mirroring src/lib/type-scale.ts — @react-pdf doesn't import TS modules at PDF render time).
const BLUE = "#0037FF";
const WHITE = "#FFFFFF";
const BLUE_RULE = "#0037FF";
const BLUE_RULE_MUTED = "rgba(0, 55, 255, 0.3)";

// Perfect-fourth ramp, port of RAMP values for 72dpi PDF use.
const RAMP = {
  xs: 10,
  sm: 12,
  md: 16,
  lg: 22,
  xl: 28,
} as const;

const styles = StyleSheet.create({
  page: {
    padding: 48,
    backgroundColor: WHITE,
    color: BLUE,
    fontFamily: "Space Grotesk",
    fontSize: RAMP.sm,
  },
  masthead: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "baseline",
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: BLUE_RULE,
    marginBottom: 20,
  },
  title: {
    fontSize: RAMP.lg,
    fontWeight: 700,
    letterSpacing: -0.3,
    color: BLUE,
  },
  meta: {
    fontSize: RAMP.xs,
    fontWeight: 500,
    color: BLUE,
  },
  goalSection: {
    position: "relative",
    marginBottom: 24,
    paddingTop: 20,
    paddingBottom: 16,
    paddingLeft: 14,
    borderTopWidth: 1,
    borderTopColor: BLUE_RULE,
  },
  accent: {
    position: "absolute",
    top: 20,
    bottom: 16,
    left: 0,
    width: 2,
  },
  shortName: {
    fontSize: RAMP.xs,
    fontWeight: 500,
    color: BLUE,
    marginBottom: 4,
  },
  goalTitle: {
    fontSize: RAMP.md,
    fontWeight: 700,
    color: BLUE,
    marginBottom: 4,
    letterSpacing: -0.2,
  },
  periodText: {
    fontSize: RAMP.xs,
    color: BLUE,
    opacity: 0.55,
    marginBottom: 14,
  },
  statRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginBottom: 14,
    borderTopWidth: 1,
    borderTopColor: BLUE_RULE_MUTED,
    borderBottomWidth: 1,
    borderBottomColor: BLUE_RULE_MUTED,
  },
  stat: {
    width: "50%",
    paddingTop: 10,
    paddingBottom: 10,
    paddingRight: 12,
  },
  statLabel: {
    fontSize: RAMP.xs,
    fontWeight: 500,
    color: BLUE,
    marginBottom: 4,
  },
  statValue: {
    fontSize: RAMP.lg,
    fontWeight: 700,
    color: BLUE,
    letterSpacing: -0.3,
  },
  statTarget: {
    fontSize: RAMP.xs,
    fontWeight: 400,
    color: BLUE,
    opacity: 0.55,
  },
  statSuffix: {
    fontSize: RAMP.xs,
    color: BLUE,
    opacity: 0.5,
    marginTop: 3,
  },
  trendWrap: {
    marginBottom: 14,
  },
  trendLabel: {
    fontSize: RAMP.xs,
    fontWeight: 500,
    color: BLUE,
    marginBottom: 6,
  },
  trendRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    height: 40,
    gap: 2,
  },
  trendBar: {
    flex: 1,
    minHeight: 1.5,
    backgroundColor: BLUE,
  },
  box: {
    marginTop: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: BLUE_RULE_MUTED,
  },
  boxLabel: {
    fontSize: RAMP.xs,
    fontWeight: 500,
    color: BLUE,
    marginBottom: 6,
  },
  reviewScores: {
    flexDirection: "row",
    gap: 18,
    marginBottom: 8,
  },
  reviewScore: {
    fontSize: RAMP.sm,
    fontWeight: 700,
    color: BLUE,
  },
  reviewScoreLabel: {
    fontSize: RAMP.xs,
    color: BLUE,
    opacity: 0.55,
  },
  reviewText: {
    fontSize: RAMP.xs,
    color: BLUE,
    marginBottom: 3,
    lineHeight: 1.4,
  },
  synthesisText: {
    fontSize: RAMP.xs,
    color: BLUE,
    lineHeight: 1.5,
  },
});

export default function ReportPDF({
  goals,
  metricsByGoal,
  synthesesByGoal,
  periodLabel,
}: {
  goals: Goal[];
  metricsByGoal: Record<string, GoalMetrics>;
  synthesesByGoal: Record<string, string>;
  periodLabel: string;
}) {
  return (
    <Document>
      <Page size="LETTER" style={styles.page}>
        <View style={styles.masthead}>
          <Text style={styles.title}>Build the Room</Text>
          <Text style={styles.meta}>
            {periodLabel} · {new Date().toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}
          </Text>
        </View>

        {goals.map((goal) => {
          const m = metricsByGoal[goal.id];
          if (!m) return null;
          const cards = goal.enabled_cards || [];
          const maxTrend = Math.max(
            1,
            ...m.weeklyTrend.map((w) => w.proofs + w.moments)
          );
          const synthesis = synthesesByGoal[goal.id];

          return (
            <View key={goal.id} style={styles.goalSection}>
              {/* 2px goal color rule along the left edge */}
              <View style={{ ...styles.accent, backgroundColor: goal.color }} />

              <Text style={styles.shortName}>
                {goal.short_name || goal.title.split(" ").slice(0, 3).join(" ")}
              </Text>
              <Text style={styles.goalTitle}>{goal.title}</Text>
              <Text style={styles.periodText}>
                {m.periodStart ? `${m.periodStart} to ${m.periodEnd}` : `Through ${m.periodEnd}`}
              </Text>

              <View style={styles.statRow}>
                {cards.includes("daily_proof") && (
                  <View style={styles.stat}>
                    <Text style={styles.statLabel}>Proofs</Text>
                    <Text style={styles.statValue}>
                      {m.proofs.count}
                      {m.proofs.target != null && <Text style={styles.statTarget}> / {m.proofs.target}</Text>}
                    </Text>
                  </View>
                )}
                {cards.includes("networking") && (
                  <View style={styles.stat}>
                    <Text style={styles.statLabel}>Networking moments</Text>
                    <Text style={styles.statValue}>
                      {m.networking.completed}
                      <Text style={styles.statTarget}> / {m.networking.target}</Text>
                    </Text>
                  </View>
                )}
                {cards.includes("jobs") && (
                  <View style={styles.stat}>
                    <Text style={styles.statLabel}>Applications</Text>
                    <Text style={styles.statValue}>
                      {m.jobs.applied}
                      <Text style={styles.statTarget}> / {m.jobs.target}</Text>
                    </Text>
                  </View>
                )}
                {cards.includes("fear_log") && (
                  <View style={styles.stat}>
                    <Text style={styles.statLabel}>Fears survived</Text>
                    <Text style={styles.statValue}>
                      {m.fears.survived} / {m.fears.logged}
                    </Text>
                  </View>
                )}
                {cards.includes("milestones") && (
                  <View style={styles.stat}>
                    <Text style={styles.statLabel}>Milestones</Text>
                    <Text style={styles.statValue}>
                      {m.milestones.completed} / {m.milestones.total}
                    </Text>
                  </View>
                )}
                {cards.includes("events") && (
                  <View style={styles.stat}>
                    <Text style={styles.statLabel}>Events</Text>
                    <Text style={styles.statValue}>
                      {m.events.count}
                      {m.events.avgAttendance != null && (
                        <Text style={styles.statTarget}> · {m.events.avgAttendance} avg</Text>
                      )}
                    </Text>
                  </View>
                )}
              </View>

              {m.weeklyTrend.length > 1 && (
                <View style={styles.trendWrap}>
                  <Text style={styles.trendLabel}>Weekly activity</Text>
                  <View style={styles.trendRow}>
                    {m.weeklyTrend.map((w) => {
                      const total = w.proofs + w.moments;
                      const h = Math.max(1.5, Math.round((total / maxTrend) * 40));
                      return (
                        <View
                          key={w.week}
                          style={{
                            ...styles.trendBar,
                            height: h,
                            opacity: total === 0 ? 0.15 : 0.85,
                          }}
                        />
                      );
                    })}
                  </View>
                </View>
              )}

              {m.reviews.count > 0 && (
                <View style={styles.box}>
                  <Text style={styles.boxLabel}>Reviews ({m.reviews.count})</Text>
                  <View style={styles.reviewScores}>
                    <View>
                      <Text style={styles.reviewScore}>{m.reviews.avgEnergy ?? "-"}</Text>
                      <Text style={styles.reviewScoreLabel}>energy</Text>
                    </View>
                    <View>
                      <Text style={styles.reviewScore}>{m.reviews.avgConfidence ?? "-"}</Text>
                      <Text style={styles.reviewScoreLabel}>confidence</Text>
                    </View>
                    <View>
                      <Text style={styles.reviewScore}>{m.reviews.avgConnection ?? "-"}</Text>
                      <Text style={styles.reviewScoreLabel}>connection</Text>
                    </View>
                  </View>
                  {m.reviews.whatMoved.length > 0 && (
                    <Text style={styles.reviewText}>
                      Moved: {m.reviews.whatMoved.join(" · ")}
                    </Text>
                  )}
                  {m.reviews.whatAvoided.length > 0 && (
                    <Text style={styles.reviewText}>
                      Avoided: {m.reviews.whatAvoided.join(" · ")}
                    </Text>
                  )}
                </View>
              )}

              {synthesis && (
                <View style={styles.box}>
                  <Text style={styles.boxLabel}>AI insights</Text>
                  <Text style={styles.synthesisText}>{synthesis}</Text>
                </View>
              )}
            </View>
          );
        })}
      </Page>
    </Document>
  );
}
