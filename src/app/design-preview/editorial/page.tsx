import Link from "next/link";
import { Space_Grotesk } from "next/font/google";
import {
  MOCK_GOALS,
  MOCK_SYNTHESIS,
  MOCK_DATE_LABEL,
  MOCK_TASKS,
  MOCK_EVENTS,
  MOCK_OVERDUE,
  MOCK_NEXT_UP,
} from "../_mock";
import { RAMP } from "@/lib/type-scale";

const grotesk = Space_Grotesk({ subsets: ["latin"], weight: ["400", "500", "700"] });

const BLUE = "#0037FF";
const RULE = `1px solid ${BLUE}`;

function Label({ children }: { children: React.ReactNode }) {
  return (
    <p style={{ fontSize: RAMP.caption, fontWeight: 500, color: BLUE, lineHeight: 1.2, margin: 0 }}>
      {children}
    </p>
  );
}

export default function EditorialHome() {
  return (
    <main
      className={grotesk.className}
      style={{
        minHeight: "100vh",
        background: "#FFFFFF",
        color: BLUE,
        padding: "32px 24px 120px",
      }}
    >
      <div style={{ maxWidth: 880, margin: "0 auto" }}>
        {/* Masthead */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", paddingBottom: 14, borderBottom: RULE }}>
          <p style={{ fontSize: RAMP.caption, fontWeight: 500, margin: 0 }}>Build the Room · Vol. 1</p>
          <Link href="/design-preview" style={{ fontSize: RAMP.caption, color: BLUE, textDecoration: "none" }}>
            ← all previews
          </Link>
        </div>

        {/* Hero — Today */}
        <section style={{ padding: "48px 0 40px", borderBottom: RULE }}>
          <Label>Today</Label>
          <h1
            style={{
              fontSize: RAMP.hero,
              fontWeight: 700,
              lineHeight: 0.95,
              letterSpacing: "-0.02em",
              color: BLUE,
              margin: "8px 0 32px",
            }}
          >
            {MOCK_DATE_LABEL}
          </h1>
          <p style={{ fontSize: RAMP.emphasis, lineHeight: 1.3, fontWeight: 400, maxWidth: 720, margin: 0 }}>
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
                    borderBottom: i === MOCK_TASKS.length - 1 ? "none" : `1px solid ${BLUE}`,
                    alignItems: "baseline",
                  }}
                >
                  <span style={{ fontSize: RAMP.caption, fontWeight: 400, color: BLUE, fontVariantNumeric: "tabular-nums" }}>
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span style={{ fontSize: RAMP.body, lineHeight: 1.35 }}>{t.text}</span>
                  <span style={{ fontSize: RAMP.caption, fontWeight: 500, color: BLUE }}>{t.goalShortName}</span>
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
                    borderBottom: i === MOCK_OVERDUE.length - 1 ? "none" : `1px solid ${BLUE}`,
                  }}
                >
                  <span style={{ fontSize: RAMP.emphasis, fontWeight: 500 }}>{o.label}</span>
                  <span style={{ fontSize: RAMP.caption, fontVariantNumeric: "tabular-nums", color: BLUE }}>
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
                fontSize: RAMP.display,
                fontWeight: 700,
                color: BLUE,
                lineHeight: 1,
                margin: "8px 0 8px",
                letterSpacing: "-0.02em",
              }}
            >
              {MOCK_NEXT_UP.when}
            </p>
            <p style={{ fontSize: RAMP.emphasis, fontWeight: 500, margin: "0 0 4px" }}>{MOCK_NEXT_UP.title}</p>
            <p style={{ fontSize: RAMP.caption, color: BLUE, margin: 0 }}>{MOCK_NEXT_UP.detail}</p>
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
                    borderBottom: i === MOCK_EVENTS.length - 1 ? "none" : `1px solid ${BLUE}`,
                    alignItems: "baseline",
                  }}
                >
                  <span style={{ fontSize: RAMP.caption, fontVariantNumeric: "tabular-nums", fontWeight: 500 }}>{ev.time}</span>
                  <span style={{ fontSize: RAMP.body }}>{ev.title}</span>
                  <span style={{ fontSize: RAMP.caption, color: BLUE }}>{ev.account}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Goals */}
        <section style={{ padding: "40px 0" }}>
          <Label>Your goals</Label>
          <div style={{ marginTop: 12 }}>
            {MOCK_GOALS.map((g, i) => {
              const isCareer = g.shortName === "Career";
              const rowStyle: React.CSSProperties = {
                display: "grid",
                gridTemplateColumns: "1fr auto",
                alignItems: "baseline",
                padding: "24px 0",
                borderBottom: i === MOCK_GOALS.length - 1 ? "none" : `1px solid ${BLUE}`,
                color: BLUE,
                textDecoration: "none",
                cursor: isCareer ? "pointer" : "default",
              };
              const inner = (
                <>
                  <div>
                    <h3
                      style={{
                        fontSize: RAMP.display,
                        fontWeight: 700,
                        lineHeight: 0.95,
                        letterSpacing: "-0.02em",
                        color: BLUE,
                        margin: "0 0 6px",
                      }}
                    >
                      {g.shortName}
                    </h3>
                    <p style={{ fontSize: RAMP.body, margin: 0, maxWidth: 520, color: BLUE }}>{g.title}</p>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <p
                      style={{
                        fontSize: RAMP.display,
                        fontWeight: 700,
                        margin: 0,
                        fontVariantNumeric: "tabular-nums",
                        lineHeight: 1,
                      }}
                    >
                      {g.daysLeft}
                    </p>
                    <p style={{ fontSize: RAMP.caption, color: BLUE, margin: "6px 0 0" }}>days left</p>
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
          <p style={{ marginTop: 32, fontSize: RAMP.caption, color: BLUE }}>
            Tap <span style={{ textDecoration: "underline" }}>Career</span> to see a goal detail in this style →
          </p>
        </section>
      </div>
    </main>
  );
}
