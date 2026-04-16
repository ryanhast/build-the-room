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
const RULE = "1px solid #111";

export default function EditorialCareerDetail() {
  const goal = MOCK_GOALS.find((g) => g.shortName === "Career")!;

  return (
    <main
      className={inter.className}
      style={{ minHeight: "100vh", background: "#FFFFFF", color: "#111", padding: "32px 24px 120px" }}
    >
      <div style={{ maxWidth: 880, margin: "0 auto" }}>
        {/* Masthead */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", paddingBottom: 16, borderBottom: RULE }}>
          <Link href="/design-preview/editorial" style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.15em", textTransform: "uppercase", color: "#111", textDecoration: "none" }}>
            ← Home
          </Link>
          <p style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.15em", textTransform: "uppercase", opacity: 0.5, margin: 0 }}>
            Goal · Editorial
          </p>
        </div>

        {/* Hero */}
        <section style={{ padding: "56px 0 40px", borderBottom: RULE }}>
          <p style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.15em", textTransform: "uppercase", opacity: 0.55, margin: 0 }}>
            Goal name:
          </p>
          <h1
            style={{
              fontSize: "clamp(72px, 14vw, 160px)",
              fontWeight: 900,
              lineHeight: 0.85,
              letterSpacing: "-0.04em",
              color: BLUE,
              margin: "8px 0 32px",
            }}
          >
            {goal.shortName}
          </h1>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 48, maxWidth: 640 }}>
            <div>
              <p style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase", opacity: 0.55, margin: "0 0 4px" }}>
                Full title
              </p>
              <p style={{ fontSize: 18, lineHeight: 1.3, margin: 0 }}>{goal.title}</p>
            </div>
            <div>
              <p style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase", opacity: 0.55, margin: "0 0 4px" }}>
                Deadline
              </p>
              <p style={{ fontSize: 18, fontVariantNumeric: "tabular-nums", margin: 0 }}>
                {new Date(goal.deadline).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}
              </p>
            </div>
          </div>
        </section>

        {/* Stats */}
        <section style={{ padding: "40px 0", borderBottom: RULE, display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 24 }}>
          <div>
            <p style={{ fontSize: "clamp(56px, 8vw, 80px)", fontWeight: 900, color: BLUE, lineHeight: 1, margin: 0, fontVariantNumeric: "tabular-nums", letterSpacing: "-0.02em" }}>
              {goal.daysLeft}
            </p>
            <p style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase", opacity: 0.55, margin: "4px 0 0" }}>
              Days left
            </p>
          </div>
          <div>
            <p style={{ fontSize: "clamp(56px, 8vw, 80px)", fontWeight: 900, color: BLUE, lineHeight: 1, margin: 0, fontVariantNumeric: "tabular-nums", letterSpacing: "-0.02em" }}>
              {MOCK_CAREER_STATS.applications}
              <span style={{ fontSize: "0.45em", opacity: 0.5, fontWeight: 500 }}>/{MOCK_CAREER_STATS.target}</span>
            </p>
            <p style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase", opacity: 0.55, margin: "4px 0 0" }}>
              Applications
            </p>
          </div>
          <div>
            <p style={{ fontSize: "clamp(56px, 8vw, 80px)", fontWeight: 900, color: BLUE, lineHeight: 1, margin: 0, fontVariantNumeric: "tabular-nums", letterSpacing: "-0.02em" }}>
              {MOCK_CAREER_STATS.streakDays}
            </p>
            <p style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase", opacity: 0.55, margin: "4px 0 0" }}>
              Day streak
            </p>
          </div>
        </section>

        {/* Tasks */}
        <section style={{ padding: "40px 0", borderBottom: RULE }}>
          <div style={{ display: "grid", gridTemplateColumns: "160px 1fr", gap: 32 }}>
            <p style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.15em", textTransform: "uppercase", opacity: 0.55, margin: 0 }}>
              Open tasks
            </p>
            <ol style={{ listStyle: "none", padding: 0, margin: 0 }}>
              {MOCK_CAREER_TASKS.map((t, i) => (
                <li
                  key={t.id}
                  style={{
                    display: "grid",
                    gridTemplateColumns: "28px 1fr",
                    gap: 12,
                    padding: "14px 0",
                    borderBottom: i === MOCK_CAREER_TASKS.length - 1 ? "none" : "1px solid rgba(0,0,0,0.1)",
                    alignItems: "baseline",
                  }}
                >
                  <span
                    aria-hidden
                    style={{ display: "inline-block", width: 18, height: 18, border: `2px solid ${BLUE}`, borderRadius: 3 }}
                  />
                  <span style={{ fontSize: 17, lineHeight: 1.3 }}>{t.text}</span>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Milestones */}
        <section style={{ padding: "40px 0" }}>
          <div style={{ display: "grid", gridTemplateColumns: "160px 1fr", gap: 32 }}>
            <p style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.15em", textTransform: "uppercase", opacity: 0.55, margin: 0 }}>
              Milestones
            </p>
            <div>
              {MOCK_CAREER_MILESTONES.map((m, i) => (
                <div
                  key={m.id}
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr auto",
                    gap: 12,
                    padding: "16px 0",
                    borderBottom: i === MOCK_CAREER_MILESTONES.length - 1 ? "none" : "1px solid rgba(0,0,0,0.1)",
                    alignItems: "baseline",
                    opacity: m.completed ? 0.4 : 1,
                  }}
                >
                  <span
                    style={{
                      fontSize: 22,
                      fontWeight: 700,
                      textDecoration: m.completed ? "line-through" : "none",
                    }}
                  >
                    {m.name}
                  </span>
                  <span style={{ fontSize: 12, fontVariantNumeric: "tabular-nums", letterSpacing: "0.02em", opacity: 0.65 }}>
                    {new Date(m.targetDate).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
