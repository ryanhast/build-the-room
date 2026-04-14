"use client";

import { Document, Page, Text, View, StyleSheet } from "@react-pdf/renderer";
import type { Goal } from "@/lib/types";
import type { GoalMetrics } from "@/lib/metrics";

const styles = StyleSheet.create({
  page: {
    padding: 40,
    backgroundColor: "#ffffff",
    color: "#1a1a1a",
    fontSize: 10,
  },
  title: {
    fontSize: 24,
    fontWeight: 700,
    marginBottom: 6,
  },
  meta: {
    fontSize: 10,
    color: "#777",
    marginBottom: 24,
  },
  goalSection: {
    marginBottom: 24,
    paddingLeft: 10,
    borderLeftWidth: 4,
  },
  shortName: {
    fontSize: 8,
    textTransform: "uppercase",
    color: "#888",
    marginBottom: 2,
    letterSpacing: 1,
  },
  goalTitle: {
    fontSize: 16,
    fontWeight: 700,
    marginBottom: 2,
  },
  periodText: {
    fontSize: 9,
    color: "#777",
    marginBottom: 12,
  },
  statGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginBottom: 12,
  },
  stat: {
    width: "50%",
    paddingRight: 8,
    marginBottom: 8,
  },
  statLabel: {
    fontSize: 8,
    textTransform: "uppercase",
    color: "#888",
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  statValue: {
    fontSize: 18,
    fontWeight: 700,
  },
  reviewBox: {
    marginTop: 10,
    marginBottom: 10,
    padding: 10,
    backgroundColor: "#f5f5f5",
    borderRadius: 6,
  },
  reviewHeader: {
    fontSize: 8,
    textTransform: "uppercase",
    color: "#888",
    marginBottom: 6,
    letterSpacing: 0.5,
  },
  reviewScores: {
    flexDirection: "row",
    gap: 14,
    marginBottom: 6,
  },
  reviewText: {
    fontSize: 10,
    marginBottom: 2,
  },
  synthesisBox: {
    marginTop: 10,
    padding: 10,
    backgroundColor: "#f9f9f9",
    borderRadius: 6,
  },
  synthesisHeader: {
    fontSize: 8,
    textTransform: "uppercase",
    color: "#888",
    marginBottom: 6,
    letterSpacing: 0.5,
  },
  synthesisText: {
    fontSize: 10,
    lineHeight: 1.5,
  },
  trendRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    height: 40,
    marginBottom: 10,
    gap: 2,
  },
  trendBar: {
    flex: 1,
    minHeight: 2,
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
        <Text style={styles.title}>Build the Room</Text>
        <Text style={styles.meta}>
          {periodLabel} Report · Generated {new Date().toLocaleDateString()}
        </Text>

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
            <View key={goal.id} style={{ ...styles.goalSection, borderLeftColor: goal.color }}>
              <Text style={styles.shortName}>
                {goal.short_name || goal.title.split(" ").slice(0, 3).join(" ")}
              </Text>
              <Text style={styles.goalTitle}>{goal.title}</Text>
              <Text style={styles.periodText}>
                {m.periodStart ? `${m.periodStart} to ${m.periodEnd}` : `Through ${m.periodEnd}`}
              </Text>

              <View style={styles.statGrid}>
                {cards.includes("daily_proof") && (
                  <View style={styles.stat}>
                    <Text style={styles.statLabel}>Proofs</Text>
                    <Text style={styles.statValue}>
                      {m.proofs.count}
                      {m.proofs.target != null && <Text style={{ fontSize: 10, color: "#888" }}> / {m.proofs.target}</Text>}
                    </Text>
                  </View>
                )}
                {cards.includes("networking") && (
                  <View style={styles.stat}>
                    <Text style={styles.statLabel}>Networking Moments</Text>
                    <Text style={styles.statValue}>
                      {m.networking.completed}
                      <Text style={{ fontSize: 10, color: "#888" }}> / {m.networking.target}</Text>
                    </Text>
                  </View>
                )}
                {cards.includes("jobs") && (
                  <View style={styles.stat}>
                    <Text style={styles.statLabel}>Applications</Text>
                    <Text style={styles.statValue}>
                      {m.jobs.applied}
                      <Text style={{ fontSize: 10, color: "#888" }}> / {m.jobs.target}</Text>
                    </Text>
                  </View>
                )}
                {cards.includes("fear_log") && (
                  <View style={styles.stat}>
                    <Text style={styles.statLabel}>Fears Survived</Text>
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
                        <Text style={{ fontSize: 10, color: "#888" }}> · {m.events.avgAttendance} avg</Text>
                      )}
                    </Text>
                  </View>
                )}
              </View>

              {m.weeklyTrend.length > 1 && (
                <View style={styles.trendRow}>
                  {m.weeklyTrend.map((w) => {
                    const total = w.proofs + w.moments;
                    const h = Math.max(2, Math.round((total / maxTrend) * 40));
                    return (
                      <View
                        key={w.week}
                        style={{
                          ...styles.trendBar,
                          backgroundColor: goal.color,
                          height: h,
                          opacity: total === 0 ? 0.2 : 0.8,
                        }}
                      />
                    );
                  })}
                </View>
              )}

              {m.reviews.count > 0 && (
                <View style={styles.reviewBox}>
                  <Text style={styles.reviewHeader}>Reviews ({m.reviews.count})</Text>
                  <View style={styles.reviewScores}>
                    <Text>Energy: {m.reviews.avgEnergy ?? "-"}</Text>
                    <Text>Confidence: {m.reviews.avgConfidence ?? "-"}</Text>
                    <Text>Connection: {m.reviews.avgConnection ?? "-"}</Text>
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
                <View style={styles.synthesisBox}>
                  <Text style={styles.synthesisHeader}>AI insights</Text>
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
