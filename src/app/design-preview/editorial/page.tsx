import Link from "next/link";
import { Inter } from "next/font/google";
import {
  MOCK_GOALS,
  MOCK_SYNTHESIS,
  MOCK_DATE_LABEL,
  MOCK_TASKS,
  MOCK_EVENTS,
  MOCK_OVERDUE,
  MOCK_NEXT_UP,
} from "../_mock";

const inter = Inter({ subsets: ["latin"], weight: ["400", "500", "700", "900"] });

const BLUE = "#0037FF";
const RULE = "1px solid #111";

function Label({ children }: { children: React.ReactNode }) {
  return (
    <p
      style={{
        fontSize: 10,
        fontWeight: 700,
        letterSpacing: "0.15em",
        textTransform: "uppercase",
        color: "#111",
        opacity: 0.6,
        margin: 0,
      }}
    >
      {children}
    </p>
  );
}

export default function EditorialHome() {
  return (
    <main
      className={inter.className}
      style={{
        minHeight: "100vh",
        background: "#FFFFFF",
        color: "#111",
        padding: "32px 24px 120px",
      }}
    >
      <div style={{ maxWidth: 880, margin: "0 auto" }}>
        {/* Masthead */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", paddingBottom: 16, borderBottom: RULE }}>
          <p style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.15em", textTransform: "uppercase", margin: 0 }}>
            Build the Room · Vol. 1
          </p>
          <Link href="/design-preview" style={{ fontSize: 11, fontWeight: 500, color: "#111", opacity: 0.5, textDecoration: "none" }}>
            ← all previews
          </Link>
        </div>

        {/* Hero — Today */}
        <section style={{ padding: "48px 0 40px", borderBottom: RULE }}>
          <Label>Today</Label>
          <h1
            style={{
              fontSize: "clamp(56px, 11vw, 120px)",
              fontWeight: 900,
              lineHeight: 0.9,
              letterSpacing: "-0.03em",
              color: BLUE,
              margin: "12px 0 32px",
            }}
          >
            {MOCK_DATE_LABEL}
          </h1>
          <p
            style={{
              fontSize: "clamp(22px, 3vw, 28px)",
              lineHeight: 1.3,
              fontWeight: 500,
              maxWidth: 720,
              margin: 0,
            }}
          >
            {MOCK_SYNTHESIS}
          </p>
        </section>

        {/* Tasks */}
        <section style={{ padding: "40px 0", borderBottom: RULE }}>
          <div style={{ display: "grid", gridTemplateColumns: "160px 1fr", gap: 32 }}>
            <Label>Open tasks</Label>
            <ol style={{ listStyle: "none", padding: 0, margin: 0 }}>
              {MOCK_TASKS.map((t, i) => (
                <li
                  key={t.id}
                  style={{
                    display: "grid",
                    gridTemplateColumns: "32px 1fr auto",
                    gap: 16,
                    padding: "14px 0",
                    borderBottom: i === MOCK_TASKS.length - 1 ? "none" : "1px solid rgba(0,0,0,0.1)",
                    alignItems: "baseline",
                  }}
                >
                  <span style={{ fontSize: 13, fontWeight: 500, opacity: 0.4, fontVariantNumeric: "tabular-nums" }}>
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span style={{ fontSize: 17, lineHeight: 1.3 }}>{t.text}</span>
                  <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase", color: BLUE }}>
                    {t.goalShortName}
                  </span>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Overdue */}
        <section style={{ padding: "40px 0", borderBottom: RULE }}>
          <div style={{ display: "grid", gridTemplateColumns: "160px 1fr", gap: 32 }}>
            <Label>Overdue</Label>
            <div>
              {MOCK_OVERDUE.map((o, i) => (
                <div
                  key={o.label}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    padding: "12px 0",
                    borderBottom: i === MOCK_OVERDUE.length - 1 ? "none" : "1px solid rgba(0,0,0,0.1)",
                  }}
                >
                  <span style={{ fontSize: 22, fontWeight: 700 }}>{o.label}</span>
                  <span style={{ fontSize: 13, fontVariantNumeric: "tabular-nums", opacity: 0.55 }}>
                    {o.days} days late
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Next up + Calendar */}
        <section style={{ padding: "40px 0", borderBottom: RULE, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 48 }}>
          <div>
            <Label>Next up</Label>
            <p
              style={{
                fontSize: "clamp(36px, 5vw, 56px)",
                fontWeight: 900,
                color: BLUE,
                lineHeight: 1,
                margin: "12px 0 8px",
                letterSpacing: "-0.02em",
              }}
            >
              {MOCK_NEXT_UP.when}
            </p>
            <p style={{ fontSize: 18, fontWeight: 500, margin: "0 0 4px" }}>{MOCK_NEXT_UP.title}</p>
            <p style={{ fontSize: 13, opacity: 0.55, margin: 0 }}>{MOCK_NEXT_UP.detail}</p>
          </div>
          <div>
            <Label>On your calendar</Label>
            <div style={{ marginTop: 12 }}>
              {MOCK_EVENTS.map((ev, i) => (
                <div
                  key={i}
                  style={{
                    display: "grid",
                    gridTemplateColumns: "80px 1fr auto",
                    gap: 12,
                    padding: "10px 0",
                    borderBottom: i === MOCK_EVENTS.length - 1 ? "none" : "1px solid rgba(0,0,0,0.1)",
                    alignItems: "baseline",
                  }}
                >
                  <span style={{ fontSize: 13, fontVariantNumeric: "tabular-nums", fontWeight: 700 }}>{ev.time}</span>
                  <span style={{ fontSize: 15 }}>{ev.title}</span>
                  <span style={{ fontSize: 10, letterSpacing: "0.1em", textTransform: "uppercase", opacity: 0.4 }}>
                    {ev.account}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Goals */}
        <section style={{ padding: "40px 0" }}>
          <Label>Your goals</Label>
          <div style={{ marginTop: 16 }}>
            {MOCK_GOALS.map((g, i) => {
              const isCareer = g.shortName === "Career";
              const rowStyle: React.CSSProperties = {
                display: "grid",
                gridTemplateColumns: "1fr auto",
                alignItems: "baseline",
                padding: "24px 0",
                borderBottom: i === MOCK_GOALS.length - 1 ? "none" : "1px solid rgba(0,0,0,0.1)",
                color: "#111",
                textDecoration: "none",
                cursor: isCareer ? "pointer" : "default",
              };
              const inner = (
                <>
                  <div>
                    <h3
                      style={{
                        fontSize: "clamp(36px, 6vw, 56px)",
                        fontWeight: 900,
                        lineHeight: 0.95,
                        letterSpacing: "-0.02em",
                        color: BLUE,
                        margin: "0 0 6px",
                      }}
                    >
                      {g.shortName}
                    </h3>
                    <p style={{ fontSize: 14, margin: 0, maxWidth: 520, opacity: 0.75 }}>{g.title}</p>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <p style={{ fontSize: "clamp(24px, 3vw, 32px)", fontWeight: 900, margin: 0, fontVariantNumeric: "tabular-nums" }}>
                      {g.daysLeft}
                    </p>
                    <p style={{ fontSize: 10, letterSpacing: "0.1em", textTransform: "uppercase", opacity: 0.55, margin: 0 }}>
                      days left
                    </p>
                  </div>
                </>
              );
              return isCareer ? (
                <Link key={g.id} href="/design-preview/editorial/career" style={rowStyle}>
                  {inner}
                </Link>
              ) : (
                <div key={g.id} style={rowStyle}>
                  {inner}
                </div>
              );
            })}
          </div>
          <p style={{ marginTop: 32, fontSize: 13, opacity: 0.5 }}>
            Tap <strong style={{ color: BLUE }}>Career</strong> to see a goal detail in this style →
          </p>
        </section>
      </div>
    </main>
  );
}
