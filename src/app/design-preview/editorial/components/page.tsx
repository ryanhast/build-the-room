"use client";

import Link from "next/link";
import { useState } from "react";
import { Space_Grotesk } from "next/font/google";
import { RAMP, COLORS } from "@/lib/type-scale";
import EditorialCard from "@/components/editorial/EditorialCard";
import EditorialDetail from "@/components/editorial/EditorialDetail";
import EditorialLabel from "@/components/editorial/EditorialLabel";
import EditorialPill from "@/components/editorial/EditorialPill";
import EditorialModal from "@/components/editorial/EditorialModal";
import GoalColorRule from "@/components/editorial/GoalColorRule";

const grotesk = Space_Grotesk({ subsets: ["latin"], weight: ["400", "500", "700"] });

// Sample goal colors — proves the accent rule works across the palette.
const GOAL_YELLOW = "#FFE500";
const GOAL_CORAL = "#E85D3A";
const GOAL_OLIVE = "#C8C84B";

function Section({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section
      id={id}
      style={{ padding: "40px 0", borderBottom: `1px solid ${COLORS.blue}` }}
    >
      <EditorialLabel>{id}</EditorialLabel>
      <h2
        style={{
          fontSize: RAMP.xl,
          fontWeight: 700,
          letterSpacing: "-0.02em",
          margin: "6px 0 24px",
          color: COLORS.blue,
        }}
      >
        {title}
      </h2>
      <div>{children}</div>
    </section>
  );
}

export default function EditorialComponentsGallery() {
  const [detailOpen, setDetailOpen] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);

  return (
    <main
      className={`editorial-canvas ${grotesk.className}`}
      style={{ minHeight: "100vh", padding: "32px 24px 120px" }}
    >
      <div style={{ maxWidth: 880, margin: "0 auto" }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "baseline",
            paddingBottom: 14,
            borderBottom: `1px solid ${COLORS.blue}`,
          }}
        >
          <p style={{ fontSize: RAMP.xs, fontWeight: 500, margin: 0 }}>
            Editorial · Primitive gallery
          </p>
          <Link
            href="/design-preview/editorial"
            style={{ fontSize: RAMP.xs, color: COLORS.blue, textDecoration: "none" }}
          >
            ← home preview
          </Link>
        </div>

        <p style={{ fontSize: RAMP.sm, margin: "24px 0 8px", maxWidth: 640 }}>
          Every Editorial primitive rendered against mock data. Click targets
          and modals work so you can feel the interactions before they ship
          into the live app.
        </p>

        {/* EditorialLabel */}
        <Section id="EditorialLabel" title="Section labels">
          <EditorialLabel>Today</EditorialLabel>
          <EditorialLabel className="mt-2">Open tasks</EditorialLabel>
          <EditorialLabel className="mt-2">On your calendar</EditorialLabel>
        </Section>

        {/* EditorialPill */}
        <Section id="EditorialPill" title="Inline pills / status tags">
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <EditorialPill>Applied</EditorialPill>
            <EditorialPill>Interview</EditorialPill>
            <EditorialPill>Offer</EditorialPill>
            <EditorialPill>Withdrawn</EditorialPill>
            <EditorialPill>Blocked</EditorialPill>
          </div>
        </Section>

        {/* GoalColorRule */}
        <Section id="GoalColorRule" title="Goal color accent">
          <div style={{ display: "flex", alignItems: "baseline", gap: 12 }}>
            <GoalColorRule color={GOAL_YELLOW} height={RAMP["3xl"]} />
            <span style={{ fontSize: RAMP["3xl"], fontWeight: 700, letterSpacing: "-0.02em" }}>
              Career
            </span>
          </div>
          <div style={{ display: "flex", alignItems: "baseline", gap: 12, marginTop: 16 }}>
            <GoalColorRule color={GOAL_CORAL} height={RAMP["3xl"]} />
            <span style={{ fontSize: RAMP["3xl"], fontWeight: 700, letterSpacing: "-0.02em" }}>
              Donkey
            </span>
          </div>
          <div style={{ display: "flex", alignItems: "baseline", gap: 12, marginTop: 16 }}>
            <GoalColorRule color={GOAL_OLIVE} height={RAMP["3xl"]} />
            <span style={{ fontSize: RAMP["3xl"], fontWeight: 700, letterSpacing: "-0.02em" }}>
              Casa Brulosa
            </span>
          </div>
        </Section>

        {/* EditorialCard */}
        <Section id="EditorialCard" title="Card (summary block)">
          <EditorialCard
            onClick={() => setDetailOpen(true)}
            onSettings={() => alert("Settings clicked — wire CardSettingsPopover here.")}
            accentColor={GOAL_YELLOW}
          >
            <EditorialLabel>Open tasks</EditorialLabel>
            <p
              style={{
                fontSize: RAMP["2xl"],
                fontWeight: 700,
                color: COLORS.blue,
                letterSpacing: "-0.02em",
                margin: "8px 0 4px",
                lineHeight: 1,
              }}
            >
              7<span style={{ fontSize: "0.45em", opacity: 0.5, fontWeight: 400 }}>/15</span>
            </p>
            <p style={{ fontSize: RAMP.xs, color: COLORS.blue, margin: 0 }}>to do</p>
          </EditorialCard>

          <EditorialCard topRule index={1}>
            <EditorialLabel>Milestones</EditorialLabel>
            <p style={{ fontSize: RAMP.md, margin: "8px 0 0" }}>
              Next: Finish Google onsite prep — Apr 24
            </p>
          </EditorialCard>

          <p style={{ fontSize: RAMP.xs, marginTop: 16, color: COLORS.blue }}>
            Tap the first card to open the Detail overlay. Tap the gear to try
            the onSettings handler.
          </p>
        </Section>

        {/* EditorialDetail */}
        <Section id="EditorialDetail" title="Detail overlay">
          <button
            type="button"
            onClick={() => setDetailOpen(true)}
            style={{
              fontSize: RAMP.sm,
              fontWeight: 500,
              border: `1px solid ${COLORS.blue}`,
              padding: "10px 16px",
              background: "transparent",
              color: COLORS.blue,
              cursor: "pointer",
            }}
          >
            Open detail overlay
          </button>
        </Section>

        {/* EditorialModal */}
        <Section id="EditorialModal" title="Modal (center + sheet)">
          <div style={{ display: "flex", gap: 12 }}>
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              style={{
                fontSize: RAMP.sm,
                fontWeight: 500,
                border: `1px solid ${COLORS.blue}`,
                padding: "10px 16px",
                background: "transparent",
                color: COLORS.blue,
                cursor: "pointer",
              }}
            >
              Center modal
            </button>
            <button
              type="button"
              onClick={() => setSheetOpen(true)}
              style={{
                fontSize: RAMP.sm,
                fontWeight: 500,
                border: `1px solid ${COLORS.blue}`,
                padding: "10px 16px",
                background: "transparent",
                color: COLORS.blue,
                cursor: "pointer",
              }}
            >
              Bottom sheet
            </button>
          </div>
          <p style={{ fontSize: RAMP.xs, marginTop: 16, color: COLORS.blue }}>
            Press Esc to close. Tab cycles between the Close button and the
            form controls — focus never leaves the modal.
          </p>
        </Section>
      </div>

      <EditorialDetail
        isOpen={detailOpen}
        onClose={() => setDetailOpen(false)}
        title="Tasks"
        accentColor={GOAL_YELLOW}
      >
        <p style={{ fontSize: RAMP.md, maxWidth: 640 }}>
          This is the detail overlay. It slides up from the bottom on open and
          slides back on close. Escape dismisses it. Focus jumps to the close
          button when it opens and is restored on close.
        </p>
        <p style={{ fontSize: RAMP.sm, color: COLORS.blue, marginTop: 24, maxWidth: 640 }}>
          Modules will nest their form controls and content inside here — in
          the live app this replaces the current CardDetail overlay.
        </p>
      </EditorialDetail>

      <EditorialModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title="New goal"
      >
        <label style={{ display: "block", fontSize: RAMP.xs, marginBottom: 6 }}>
          Goal title
        </label>
        <input
          type="text"
          placeholder="What do you want to be true by year-end?"
          style={{ width: "100%", padding: "10px 12px", fontSize: RAMP.sm }}
        />
        <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 24 }}>
          <button
            onClick={() => setModalOpen(false)}
            style={{
              fontSize: RAMP.sm,
              padding: "10px 16px",
              background: "transparent",
              color: COLORS.blue,
              border: `1px solid transparent`,
              cursor: "pointer",
            }}
          >
            Cancel
          </button>
          <button
            onClick={() => setModalOpen(false)}
            style={{
              fontSize: RAMP.sm,
              fontWeight: 500,
              padding: "10px 16px",
              background: COLORS.blue,
              color: COLORS.bg,
              border: "none",
              cursor: "pointer",
            }}
          >
            Create
          </button>
        </div>
      </EditorialModal>

      <EditorialModal
        isOpen={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title="Card settings"
        variant="sheet"
      >
        <label style={{ display: "block", fontSize: RAMP.xs, marginBottom: 6 }}>
          Weekly target
        </label>
        <input
          type="number"
          defaultValue={7}
          style={{ width: "100%", padding: "10px 12px", fontSize: RAMP.sm }}
        />
        <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 24 }}>
          <button
            onClick={() => setSheetOpen(false)}
            style={{
              fontSize: RAMP.sm,
              fontWeight: 500,
              padding: "10px 16px",
              background: COLORS.blue,
              color: COLORS.bg,
              border: "none",
              cursor: "pointer",
            }}
          >
            Save
          </button>
        </div>
      </EditorialModal>
    </main>
  );
}
