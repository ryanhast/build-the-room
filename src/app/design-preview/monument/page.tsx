import Link from "next/link";
import { Inter } from "next/font/google";
import {
  MOCK_GOALS,
  MOCK_SYNTHESIS,
  MOCK_DATE_LABEL,
  MOCK_TASKS,
  MOCK_NEXT_UP,
  MOCK_OVERDUE,
} from "../_mock";

const inter = Inter({ subsets: ["latin"], weight: ["400", "500", "700", "900"] });

const BLUE = "#0037FF";
const DIM = "rgba(255,255,255,0.45)";
const RULE = "1px solid rgba(255,255,255,0.15)";

export default function MonumentHome() {
  const openTaskCount = MOCK_TASKS.length;
  const overdueCount = MOCK_OVERDUE.length;

  return (
    <main
      className={inter.className}
      style={{ minHeight: "100vh", background: "#000", color: "#FFF", padding: "32px 24px 120px" }}
    >
      <div style={{ maxWidth: 960, margin: "0 auto" }}>
        {/* Masthead */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", paddingBottom: 16, borderBottom: RULE }}>
          <p style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.2em", textTransform: "uppercase", margin: 0 }}>
            Build the Room · Monument
          </p>
          <Link href="/design-preview" style={{ fontSize: 10, letterSpacing: "0.15em", textTransform: "uppercase", color: DIM, textDecoration: "none" }}>
            ← all
          </Link>
        </div>

        {/* Hero stats row */}
        <section style={{ padding: "64px 0 32px", borderBottom: RULE }}>
          <p style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.2em", textTransform: "uppercase", color: DIM, margin: "0 0 24px" }}>
            Today · {MOCK_DATE_LABEL}
          </p>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 24 }}>
            <div>
              <p style={{ fontSize: "clamp(72px, 12vw, 140px)", fontWeight: 900, lineHeight: 0.9, margin: 0, fontVariantNumeric: "tabular-nums", letterSpacing: "-0.03em" }}>
                {openTaskCount}
              </p>
              <p style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.15em", textTransform: "uppercase", color: DIM, margin: "8px 0 0" }}>
                Open tasks
              </p>
            </div>
            <div>
              <p style={{ fontSize: "clamp(72px, 12vw, 140px)", fontWeight: 900, lineHeight: 0.9, margin: 0, fontVariantNumeric: "tabular-nums", letterSpacing: "-0.03em", color: BLUE }}>
                {overdueCount}
              </p>
              <p style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.15em", textTransform: "uppercase", color: DIM, margin: "8px 0 0" }}>
                Overdue people
              </p>
            </div>
            <div>
              <p style={{ fontSize: "clamp(72px, 12vw, 140px)", fontWeight: 900, lineHeight: 0.9, margin: 0, fontVariantNumeric: "tabular-nums", letterSpacing: "-0.03em" }}>
                {MOCK_GOALS.length}
              </p>
              <p style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.15em", textTransform: "uppercase", color: DIM, margin: "8px 0 0" }}>
                Active goals
              </p>
            </div>
          </div>
        </section>

        {/* Synthesis */}
        <section style={{ padding: "40px 0", borderBottom: RULE }}>
          <p style={{ fontSize: "clamp(20px, 2.4vw, 26px)", lineHeight: 1.35, fontWeight: 500, margin: 0, maxWidth: 780 }}>
            {MOCK_SYNTHESIS}
          </p>
        </section>

        {/* Goals as monuments */}
        <section style={{ padding: "40px 0", borderBottom: RULE }}>
          <p style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.2em", textTransform: "uppercase", color: DIM, margin: "0 0 24px" }}>
            Countdowns
          </p>
          <div style={{ display: "flex", flexDirection: "column", gap: 0 }}>
            {MOCK_GOALS.map((g, i) => {
              const isCareer = g.shortName === "Career";
              const common: React.CSSProperties = {
                display: "grid",
                gridTemplateColumns: "1fr auto",
                alignItems: "baseline",
                gap: 24,
                padding: "24px 0",
                borderBottom: i === MOCK_GOALS.length - 1 ? "none" : RULE,
                color: "#FFF",
                textDecoration: "none",
              };
              const content = (
                <>
                  <div>
                    <p style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.15em", textTransform: "uppercase", color: DIM, margin: "0 0 6px" }}>
                      {g.shortName}
                    </p>
                    <p style={{ fontSize: 17, lineHeight: 1.3, margin: 0, maxWidth: 540 }}>{g.title}</p>
                  </div>
                  <p
                    style={{
                      fontSize: "clamp(56px, 9vw, 96px)",
                      fontWeight: 900,
                      fontVariantNumeric: "tabular-nums",
                      lineHeight: 0.9,
                      letterSpacing: "-0.03em",
                      color: isCareer ? BLUE : "#FFF",
                      margin: 0,
                    }}
                  >
                    {g.daysLeft}
                  </p>
                </>
              );
              return isCareer ? (
                <Link key={g.id} href="/design-preview/monument/career" style={{ ...common, cursor: "pointer" }}>
                  {content}
                </Link>
              ) : (
                <div key={g.id} style={common}>
                  {content}
                </div>
              );
            })}
          </div>
        </section>

        {/* Next up */}
        <section style={{ padding: "40px 0", borderBottom: RULE, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 32 }}>
          <div>
            <p style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.2em", textTransform: "uppercase", color: DIM, margin: 0 }}>
              Next up
            </p>
            <p style={{ fontSize: "clamp(40px, 6vw, 64px)", fontWeight: 900, color: BLUE, lineHeight: 1, margin: "12px 0 12px", letterSpacing: "-0.02em" }}>
              {MOCK_NEXT_UP.when}
            </p>
            <p style={{ fontSize: 18, fontWeight: 500, margin: "0 0 4px" }}>{MOCK_NEXT_UP.title}</p>
            <p style={{ fontSize: 12, color: DIM, margin: 0 }}>{MOCK_NEXT_UP.detail}</p>
          </div>
          <div>
            <p style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.2em", textTransform: "uppercase", color: DIM, margin: "0 0 12px" }}>
              Overdue
            </p>
            {MOCK_OVERDUE.map((o) => (
              <div
                key={o.label}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "baseline",
                  padding: "10px 0",
                  borderBottom: "1px solid rgba(255,255,255,0.08)",
                }}
              >
                <span style={{ fontSize: 17, fontWeight: 700 }}>{o.label}</span>
                <span style={{ fontSize: 12, color: DIM, fontVariantNumeric: "tabular-nums" }}>
                  {o.days}d late
                </span>
              </div>
            ))}
          </div>
        </section>

        <p style={{ marginTop: 32, fontSize: 11, color: DIM, textAlign: "center", letterSpacing: "0.1em", textTransform: "uppercase" }}>
          Tap Career above for the goal detail →
        </p>
      </div>
    </main>
  );
}
