import Link from "next/link";
import { Inter } from "next/font/google";

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "700", "900"],
});

const VARIANTS = [
  {
    slug: "editorial",
    name: "Editorial",
    mood: "magazine, confident, quiet",
    desc: "Pure Swiss reference. White canvas, massive blue display type, black body text, thin rules. Reads like an art book.",
    swatch: ["#FFFFFF", "#0037FF", "#000000"],
  },
  {
    slug: "chromatic",
    name: "Chromatic",
    mood: "playful, memorable, vibe-coded",
    desc: "Each goal is a full-bleed color world. Home tiles paint the screen on tap. Goal color becomes identity.",
    swatch: ["#FFE500", "#E85D3A", "#C8C84B"],
  },
  {
    slug: "monument",
    name: "Monument",
    mood: "data-as-art, intense, serious",
    desc: "Black canvas, white display type, blue accents. Numeric data rendered as giant numerals. Almost no chrome.",
    swatch: ["#000000", "#FFFFFF", "#0037FF"],
  },
];

export default function DesignPreviewIndex() {
  return (
    <main
      className={inter.className}
      style={{
        minHeight: "100vh",
        background: "#F5F5F3",
        color: "#111",
        padding: "48px 24px 120px",
      }}
    >
      <div style={{ maxWidth: 880, margin: "0 auto" }}>
        <p
          style={{
            fontSize: 11,
            fontWeight: 700,
            letterSpacing: "0.15em",
            textTransform: "uppercase",
            opacity: 0.5,
            marginBottom: 16,
          }}
        >
          Design Preview
        </p>
        <h1
          style={{
            fontSize: "clamp(44px, 8vw, 72px)",
            fontWeight: 900,
            lineHeight: 0.95,
            letterSpacing: "-0.02em",
            margin: "0 0 24px",
          }}
        >
          Three directions
          <br />
          for the rebuild.
        </h1>
        <p
          style={{
            fontSize: 17,
            lineHeight: 1.5,
            maxWidth: 560,
            opacity: 0.75,
            margin: "0 0 48px",
          }}
        >
          Each prototype has two screens: a Home and a Career goal detail. Mock
          data, no login required. Click around, sleep on it, decide which voice
          the live app should take.
        </p>

        <div style={{ display: "flex", flexDirection: "column", gap: 1, borderTop: "1px solid #111" }}>
          {VARIANTS.map((v) => (
            <Link
              key={v.slug}
              href={`/design-preview/${v.slug}`}
              style={{
                display: "grid",
                gridTemplateColumns: "1fr auto",
                alignItems: "end",
                padding: "28px 0 24px",
                borderBottom: "1px solid #111",
                color: "inherit",
                textDecoration: "none",
              }}
            >
              <div>
                <h2
                  style={{
                    fontSize: "clamp(40px, 7vw, 64px)",
                    fontWeight: 900,
                    lineHeight: 0.95,
                    letterSpacing: "-0.02em",
                    margin: "0 0 12px",
                  }}
                >
                  {v.name}
                </h2>
                <p
                  style={{
                    fontSize: 11,
                    fontWeight: 700,
                    letterSpacing: "0.1em",
                    textTransform: "uppercase",
                    opacity: 0.5,
                    margin: "0 0 12px",
                  }}
                >
                  {v.mood}
                </p>
                <p style={{ fontSize: 15, lineHeight: 1.5, opacity: 0.8, maxWidth: 520, margin: 0 }}>
                  {v.desc}
                </p>
              </div>
              <div style={{ display: "flex", gap: 6, marginLeft: 24 }}>
                {v.swatch.map((c) => (
                  <span
                    key={c}
                    aria-hidden
                    style={{
                      width: 28,
                      height: 28,
                      borderRadius: 14,
                      background: c,
                      border: c === "#FFFFFF" ? "1px solid #111" : "none",
                    }}
                  />
                ))}
              </div>
            </Link>
          ))}
        </div>

        <p style={{ marginTop: 48, fontSize: 13, opacity: 0.45 }}>
          <Link href="/" style={{ color: "inherit" }}>
            ← back to app
          </Link>
        </p>
      </div>
    </main>
  );
}
