import Link from "next/link";
import { Inter } from "next/font/google";
import {
  MOCK_GOALS,
  MOCK_CAREER_TASKS,
  MOCK_CAREER_MILESTONES,
  MOCK_CAREER_STATS,
} from "../../_mock";

const inter = Inter({ subsets: ["latin"], weight: ["400", "500", "700", "900"] });

export default function ChromaticCareerDetail() {
  const goal = MOCK_GOALS.find((g) => g.shortName === "Career")!;
  const BG = goal.color; // #FFE500 yellow
  const FG = "#111"; // yellow is light, use dark text

  return (
    <main
      className={inter.className}
      style={{ minHeight: "100vh", background: BG, color: FG, padding: "24px 24px 120px" }}
    >
      <div style={{ maxWidth: 880, margin: "0 auto" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", paddingBottom: 12, borderBottom: `1px solid ${FG}` }}>
          <Link href="/design-preview/chromatic" style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.15em", textTransform: "uppercase", color: FG, textDecoration: "none" }}>
            ← Home
          </Link>
          <p style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.15em", textTransform: "uppercase", opacity: 0.55, margin: 0 }}>
            Goal · Chromatic
          </p>
        </div>

        {/* Hero */}
        <section style={{ padding: "72px 0 48px", borderBottom: `1px solid ${FG}` }}>
          <p style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.15em", textTransform: "uppercase", opacity: 0.6, margin: 0 }}>
            Goal
          </p>
          <h1
            style={{
              fontSize: "clamp(88px, 18vw, 220px)",
              fontWeight: 900,
              lineHeight: 0.85,
              letterSpacing: "-0.04em",
              margin: "8px 0 32px",
              color: FG,
            }}
          >
            {goal.shortName}
          </h1>
          <p style={{ fontSize: "clamp(22px, 3vw, 28px)", lineHeight: 1.25, fontWeight: 500, margin: 0, maxWidth: 720 }}>
            {goal.title}
          </p>
        </section>

        {/* Stats row */}
        <section style={{ padding: "40px 0", borderBottom: `1px solid ${FG}`, display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 16 }}>
          {[
            { label: "Days left", value: String(goal.daysLeft) },
            { label: "Applications", value: `${MOCK_CAREER_STATS.applications}/${MOCK_CAREER_STATS.target}` },
            { label: "Day streak", value: String(MOCK_CAREER_STATS.streakDays) },
          ].map((s) => (
            <div key={s.label}>
              <p style={{ fontSize: "clamp(48px, 7vw, 72px)", fontWeight: 900, lineHeight: 1, margin: 0, fontVariantNumeric: "tabular-nums", letterSpacing: "-0.02em" }}>
                {s.value}
              </p>
              <p style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase", opacity: 0.6, margin: "4px 0 0" }}>
                {s.label}
              </p>
            </div>
          ))}
        </section>

        {/* Tasks */}
        <section style={{ padding: "40px 0", borderBottom: `1px solid ${FG}` }}>
          <p style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.15em", textTransform: "uppercase", opacity: 0.6, margin: "0 0 16px" }}>
            Open tasks
          </p>
          {MOCK_CAREER_TASKS.map((t, i) => (
            <div
              key={t.id}
              style={{
                display: "grid",
                gridTemplateColumns: "28px 1fr",
                gap: 16,
                padding: "14px 0",
                borderBottom: i === MOCK_CAREER_TASKS.length - 1 ? "none" : `1px solid rgba(0,0,0,0.15)`,
                alignItems: "baseline",
              }}
            >
              <span style={{ width: 20, height: 20, border: `2px solid ${FG}`, borderRadius: 4 }} />
              <span style={{ fontSize: 18, lineHeight: 1.3, fontWeight: 500 }}>{t.text}</span>
            </div>
          ))}
        </section>

        {/* Milestones */}
        <section style={{ padding: "40px 0" }}>
          <p style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.15em", textTransform: "uppercase", opacity: 0.6, margin: "0 0 16px" }}>
            Milestones
          </p>
          {MOCK_CAREER_MILESTONES.map((m, i) => (
            <div
              key={m.id}
              style={{
                display: "grid",
                gridTemplateColumns: "1fr auto",
                gap: 12,
                padding: "18px 0",
                borderBottom: i === MOCK_CAREER_MILESTONES.length - 1 ? "none" : `1px solid rgba(0,0,0,0.15)`,
                alignItems: "baseline",
                opacity: m.completed ? 0.4 : 1,
              }}
            >
              <span
                style={{
                  fontSize: "clamp(22px, 3vw, 30px)",
                  fontWeight: 800,
                  lineHeight: 1.1,
                  textDecoration: m.completed ? "line-through" : "none",
                }}
              >
                {m.name}
              </span>
              <span style={{ fontSize: 13, fontVariantNumeric: "tabular-nums", fontWeight: 700, opacity: 0.7 }}>
                {new Date(m.targetDate).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
              </span>
            </div>
          ))}
        </section>
      </div>
    </main>
  );
}
