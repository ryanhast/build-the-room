import Link from "next/link";
import { Inter } from "next/font/google";
import {
  MOCK_GOALS,
  MOCK_SYNTHESIS,
  MOCK_DATE_LABEL,
  MOCK_NEXT_UP,
  MOCK_TASKS,
} from "../_mock";

const inter = Inter({ subsets: ["latin"], weight: ["400", "500", "700", "900"] });

// For each goal color, pick a readable contrasting text color.
function textOn(bg: string): string {
  const h = bg.replace("#", "");
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return lum > 0.6 ? "#111" : "#FFFFFF";
}

export default function ChromaticHome() {
  return (
    <main
      className={inter.className}
      style={{ minHeight: "100vh", background: "#F5F5F3", color: "#111", padding: "24px 20px 120px" }}
    >
      <div style={{ maxWidth: 920, margin: "0 auto" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 24 }}>
          <p style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.15em", textTransform: "uppercase", margin: 0 }}>
            Build the Room · Chromatic
          </p>
          <Link href="/design-preview" style={{ fontSize: 11, opacity: 0.5, color: "#111", textDecoration: "none" }}>
            ← all previews
          </Link>
        </div>

        {/* Goal tiles */}
        <section style={{ marginBottom: 32 }}>
          <p style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.15em", textTransform: "uppercase", opacity: 0.5, margin: "0 0 12px" }}>
            Your goals
          </p>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 12 }}>
            {MOCK_GOALS.map((g) => {
              const isCareer = g.shortName === "Career";
              const fg = textOn(g.color);
              const inner = (
                <>
                  <p style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.15em", textTransform: "uppercase", opacity: 0.55, margin: 0 }}>
                    {g.shortName}
                  </p>
                  <p
                    style={{
                      fontSize: "clamp(22px, 2.8vw, 30px)",
                      fontWeight: 800,
                      lineHeight: 1.05,
                      letterSpacing: "-0.01em",
                      margin: "12px 0 32px",
                      overflowWrap: "break-word",
                      hyphens: "auto",
                    }}
                    lang="en"
                  >
                    {g.title}
                  </p>
                  <div style={{ display: "flex", alignItems: "baseline", gap: 8, marginTop: "auto" }}>
                    <span style={{ fontSize: 56, fontWeight: 900, fontVariantNumeric: "tabular-nums", lineHeight: 1, letterSpacing: "-0.02em" }}>
                      {g.daysLeft}
                    </span>
                    <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase", opacity: 0.7 }}>
                      days left
                    </span>
                  </div>
                </>
              );
              const style: React.CSSProperties = {
                background: g.color,
                color: fg,
                borderRadius: 20,
                padding: "24px 22px",
                minHeight: 260,
                display: "flex",
                flexDirection: "column",
                textDecoration: "none",
                cursor: isCareer ? "pointer" : "default",
              };
              return isCareer ? (
                <Link key={g.id} href="/design-preview/chromatic/career" style={style}>
                  {inner}
                </Link>
              ) : (
                <div key={g.id} style={style}>
                  {inner}
                </div>
              );
            })}
          </div>
        </section>

        {/* Daily Brief — neutral card so it pops against the colored tiles */}
        <section
          style={{
            background: "#FFFFFF",
            borderRadius: 20,
            padding: "32px 28px",
            marginBottom: 16,
          }}
        >
          <p style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.15em", textTransform: "uppercase", opacity: 0.5, margin: 0 }}>
            Today · {MOCK_DATE_LABEL}
          </p>
          <p
            style={{
              fontSize: "clamp(22px, 2.6vw, 26px)",
              lineHeight: 1.3,
              fontWeight: 500,
              margin: "16px 0 24px",
            }}
          >
            {MOCK_SYNTHESIS}
          </p>
          <div>
            <p style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.15em", textTransform: "uppercase", opacity: 0.5, margin: "0 0 8px" }}>
              Open tasks
            </p>
            {MOCK_TASKS.slice(0, 4).map((t) => {
              const g = MOCK_GOALS.find((gg) => gg.shortName === t.goalShortName);
              return (
                <div
                  key={t.id}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 12,
                    padding: "10px 0",
                    borderBottom: "1px solid rgba(0,0,0,0.08)",
                  }}
                >
                  <span
                    style={{
                      width: 8,
                      height: 8,
                      borderRadius: 4,
                      background: g?.color || "#111",
                      flexShrink: 0,
                    }}
                  />
                  <span style={{ fontSize: 15, flex: 1 }}>{t.text}</span>
                  <span style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase", opacity: 0.5 }}>
                    {t.goalShortName}
                  </span>
                </div>
              );
            })}
          </div>
        </section>

        {/* Next up */}
        <section
          style={{
            background: "#111",
            color: "#FFF",
            borderRadius: 20,
            padding: "24px 28px",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "baseline",
          }}
        >
          <div>
            <p style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.15em", textTransform: "uppercase", opacity: 0.5, margin: 0 }}>
              Next up
            </p>
            <p style={{ fontSize: 20, fontWeight: 700, margin: "8px 0 2px" }}>{MOCK_NEXT_UP.title}</p>
            <p style={{ fontSize: 13, opacity: 0.55, margin: 0 }}>{MOCK_NEXT_UP.detail}</p>
          </div>
          <p
            style={{
              fontSize: "clamp(32px, 4vw, 44px)",
              fontWeight: 900,
              color: "#FFE500",
              lineHeight: 1,
              letterSpacing: "-0.02em",
              margin: 0,
            }}
          >
            {MOCK_NEXT_UP.when}
          </p>
        </section>

        <p style={{ marginTop: 24, fontSize: 12, opacity: 0.5, textAlign: "center" }}>
          Tap the yellow <strong>Career</strong> tile above to see a colored goal detail →
        </p>
      </div>
    </main>
  );
}
