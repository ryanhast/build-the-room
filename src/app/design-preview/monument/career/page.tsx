import Link from "next/link";
import { Inter } from "next/font/google";
import {
  MOCK_GOALS,
  MOCK_CAREER_TASKS,
  MOCK_CAREER_MILESTONES,
  MOCK_CAREER_STATS,
} from "../../_mock";

const inter = Inter({ subsets: ["latin"], weight: ["400", "500", "700", "900"] });

const BLUE = "#0037FF";
const DIM = "rgba(255,255,255,0.45)";
const RULE = "1px solid rgba(255,255,255,0.15)";

export default function MonumentCareerDetail() {
  const goal = MOCK_GOALS.find((g) => g.shortName === "Career")!;

  return (
    <main
      className={inter.className}
      style={{ minHeight: "100vh", background: "#000", color: "#FFF", padding: "32px 24px 120px" }}
    >
      <div style={{ maxWidth: 960, margin: "0 auto" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", paddingBottom: 16, borderBottom: RULE }}>
          <Link href="/design-preview/monument" style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.2em", textTransform: "uppercase", color: "#FFF", textDecoration: "none" }}>
            ← Home
          </Link>
          <p style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.2em", textTransform: "uppercase", color: DIM, margin: 0 }}>
            Goal · Monument
          </p>
        </div>

        {/* Giant countdown */}
        <section style={{ padding: "72px 0 48px", borderBottom: RULE, textAlign: "center" }}>
          <p style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.2em", textTransform: "uppercase", color: DIM, margin: "0 0 16px" }}>
            Days remaining to
          </p>
          <p
            style={{
              fontSize: "clamp(72px, 10vw, 120px)",
              fontWeight: 900,
              color: "#FFF",
              letterSpacing: "-0.02em",
              margin: "0 0 32px",
              lineHeight: 1,
            }}
          >
            {goal.shortName}
          </p>
          <p
            style={{
              fontSize: "clamp(160px, 28vw, 320px)",
              fontWeight: 900,
              color: BLUE,
              lineHeight: 0.85,
              letterSpacing: "-0.05em",
              fontVariantNumeric: "tabular-nums",
              margin: 0,
            }}
          >
            {goal.daysLeft}
          </p>
          <p style={{ fontSize: 15, color: DIM, margin: "24px auto 0", maxWidth: 520 }}>
            {goal.title}
          </p>
        </section>

        {/* Stats row */}
        <section style={{ padding: "48px 0", borderBottom: RULE, display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 24 }}>
          <div>
            <p style={{ fontSize: "clamp(56px, 8vw, 88px)", fontWeight: 900, lineHeight: 1, margin: 0, fontVariantNumeric: "tabular-nums", letterSpacing: "-0.03em" }}>
              {MOCK_CAREER_STATS.applications}
              <span style={{ fontSize: "0.45em", color: DIM, fontWeight: 500 }}>/{MOCK_CAREER_STATS.target}</span>
            </p>
            <p style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.15em", textTransform: "uppercase", color: DIM, margin: "8px 0 0" }}>
              Applications
            </p>
          </div>
          <div>
            <p style={{ fontSize: "clamp(56px, 8vw, 88px)", fontWeight: 900, lineHeight: 1, margin: 0, fontVariantNumeric: "tabular-nums", letterSpacing: "-0.03em" }}>
              {MOCK_CAREER_STATS.networkingThisWeek}
              <span style={{ fontSize: "0.45em", color: DIM, fontWeight: 500 }}>/{MOCK_CAREER_STATS.networkingTarget}</span>
            </p>
            <p style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.15em", textTransform: "uppercase", color: DIM, margin: "8px 0 0" }}>
              Moments this week
            </p>
          </div>
          <div>
            <p style={{ fontSize: "clamp(56px, 8vw, 88px)", fontWeight: 900, lineHeight: 1, margin: 0, fontVariantNumeric: "tabular-nums", letterSpacing: "-0.03em" }}>
              {MOCK_CAREER_STATS.streakDays}
            </p>
            <p style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.15em", textTransform: "uppercase", color: DIM, margin: "8px 0 0" }}>
              Day streak
            </p>
          </div>
        </section>

        {/* Tasks */}
        <section style={{ padding: "40px 0", borderBottom: RULE }}>
          <p style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.2em", textTransform: "uppercase", color: DIM, margin: "0 0 16px" }}>
            Tasks
          </p>
          {MOCK_CAREER_TASKS.map((t, i) => (
            <div
              key={t.id}
              style={{
                display: "grid",
                gridTemplateColumns: "24px 1fr",
                gap: 14,
                padding: "14px 0",
                borderBottom: i === MOCK_CAREER_TASKS.length - 1 ? "none" : "1px solid rgba(255,255,255,0.08)",
                alignItems: "baseline",
              }}
            >
              <span style={{ width: 16, height: 16, border: "2px solid rgba(255,255,255,0.4)", borderRadius: 3 }} />
              <span style={{ fontSize: 17, lineHeight: 1.3 }}>{t.text}</span>
            </div>
          ))}
        </section>

        {/* Milestones */}
        <section style={{ padding: "40px 0" }}>
          <p style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.2em", textTransform: "uppercase", color: DIM, margin: "0 0 16px" }}>
            Milestones
          </p>
          {MOCK_CAREER_MILESTONES.map((m, i) => {
            const days = Math.ceil((new Date(m.targetDate).getTime() - Date.now()) / 86400000);
            return (
              <div
                key={m.id}
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr auto",
                  gap: 16,
                  padding: "20px 0",
                  borderBottom: i === MOCK_CAREER_MILESTONES.length - 1 ? "none" : "1px solid rgba(255,255,255,0.08)",
                  alignItems: "baseline",
                  opacity: m.completed ? 0.3 : 1,
                }}
              >
                <span style={{ fontSize: 20, fontWeight: 700, textDecoration: m.completed ? "line-through" : "none" }}>
                  {m.name}
                </span>
                <span
                  style={{
                    fontSize: "clamp(28px, 4vw, 40px)",
                    fontWeight: 900,
                    fontVariantNumeric: "tabular-nums",
                    lineHeight: 1,
                    letterSpacing: "-0.02em",
                    color: m.completed ? DIM : BLUE,
                  }}
                >
                  {m.completed ? "✓" : days > 0 ? days : 0}
                  {!m.completed && (
                    <span style={{ fontSize: "0.35em", color: DIM, fontWeight: 500, marginLeft: 6 }}>d</span>
                  )}
                </span>
              </div>
            );
          })}
        </section>
      </div>
    </main>
  );
}
