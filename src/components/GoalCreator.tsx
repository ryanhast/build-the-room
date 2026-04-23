"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase";
import { COLORS, RAMP } from "@/lib/type-scale";
import EditorialModal from "@/components/editorial/EditorialModal";
import EditorialLabel from "@/components/editorial/EditorialLabel";
import type { Goal, CardModule } from "@/lib/types";

const FAINT = `1px solid ${COLORS.blue}`;

const CARD_OPTIONS: {
  id: CardModule;
  label: string;
  description: string;
  defaultOn: boolean;
}[] = [
  {
    id: "daily_proof",
    label: "Daily Proof",
    description: "Log one thing per day. Build evidence.",
    defaultOn: true,
  },
  {
    id: "fear_log",
    label: "Fear Log",
    description: "Track what scares you. Mark it survived.",
    defaultOn: true,
  },
  {
    id: "tasks",
    label: "Tasks",
    description: "Backlog of to-dos. Completing auto-logs as daily proof.",
    defaultOn: true,
  },
  {
    id: "networking",
    label: "Network",
    description: "Contacts + weekly networking moments. Tracks touchpoints and reach-out cadence.",
    defaultOn: true,
  },
  {
    id: "jobs",
    label: "Jobs",
    description: "Track applications and interview pipeline.",
    defaultOn: false,
  },
  {
    id: "events",
    label: "Events",
    description: "Track events, attendance, and organic reach.",
    defaultOn: false,
  },
  {
    id: "milestones",
    label: "Milestones",
    description: "Checklist of key dates and deliverables.",
    defaultOn: false,
  },
];

interface GoalCreatorProps {
  isOpen: boolean;
  onClose: () => void;
  onCreated: (goal: Goal) => void;
  userId: string;
}

export default function GoalCreator({
  isOpen,
  onClose,
  onCreated,
  userId,
}: GoalCreatorProps) {
  const [title, setTitle] = useState("");
  const [shortName, setShortName] = useState("");
  const [measurement, setMeasurement] = useState("");
  const [deadline, setDeadline] = useState("");
  const [enabledCards, setEnabledCards] = useState<CardModule[]>(
    CARD_OPTIONS.filter((c) => c.defaultOn).map((c) => c.id)
  );
  const [saving, setSaving] = useState(false);
  const supabase = createClient();

  function toggleCard(id: CardModule) {
    setEnabledCards((prev) =>
      prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id]
    );
  }

  async function create() {
    if (!title.trim()) return;
    setSaving(true);

    const { data, error } = await supabase
      .from("goals")
      .insert({
        user_id: userId,
        title: title.trim(),
        short_name: shortName.trim() || null,
        measurement: measurement.trim() || null,
        deadline: deadline || null,
        enabled_cards: enabledCards,
      })
      .select()
      .single();

    setSaving(false);

    if (!error && data) {
      setTitle("");
      setShortName("");
      setMeasurement("");
      setDeadline("");
      setEnabledCards(CARD_OPTIONS.filter((c) => c.defaultOn).map((c) => c.id));
      onCreated(data);
      onClose();
    }
  }

  return (
    <EditorialModal isOpen={isOpen} onClose={onClose} title="New goal" maxWidth={640} variant="sheet">
      {/* Step 1: Define the goal */}
      <div style={{ marginBottom: 28 }}>
        <EditorialLabel>Define your goal</EditorialLabel>
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="What are you building toward?"
          autoFocus
          style={{ width: "100%", padding: "10px 12px", fontSize: RAMP.emphasis, marginTop: 10 }}
        />
        <input
          value={shortName}
          onChange={(e) => setShortName(e.target.value)}
          placeholder="Short name for tab (e.g. Career, Donkey)"
          maxLength={20}
          style={{ width: "100%", padding: "10px 12px", fontSize: RAMP.body, marginTop: 8 }}
        />
        <textarea
          value={measurement}
          onChange={(e) => setMeasurement(e.target.value)}
          placeholder="How will you measure it? (optional)"
          style={{
            width: "100%",
            padding: "10px 12px",
            fontSize: RAMP.body,
            marginTop: 8,
            minHeight: 88,
            resize: "none",
            fontFamily: "inherit",
          }}
        />
        <input
          type="date"
          value={deadline}
          onChange={(e) => setDeadline(e.target.value)}
          style={{ width: "100%", padding: "10px 12px", fontSize: RAMP.body, marginTop: 8 }}
        />
      </div>

      {/* Step 2: Choose cards */}
      <div style={{ marginBottom: 28 }}>
        <EditorialLabel>Choose your cards</EditorialLabel>
        <div style={{ marginTop: 10 }}>
          {CARD_OPTIONS.map((card, i) => {
            const isOn = enabledCards.includes(card.id);
            return (
              <button
                key={card.id}
                onClick={() => toggleCard(card.id)}
                style={{
                  display: "flex",
                  alignItems: "flex-start",
                  gap: 12,
                  width: "100%",
                  padding: "12px 0",
                  background: "transparent",
                  border: "none",
                  borderBottom: i === CARD_OPTIONS.length - 1 ? "none" : FAINT,
                  cursor: "pointer",
                  textAlign: "left",
                  color: COLORS.blue,
                }}
              >
                <span
                  aria-hidden
                  style={{
                    width: 18,
                    height: 18,
                    marginTop: 2,
                    flexShrink: 0,
                    border: `2px solid ${COLORS.blue}`,
                    borderRadius: 3,
                    background: isOn ? COLORS.blue : "transparent",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: COLORS.bg,
                  }}
                >
                  {isOn && (
                    <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                      <polyline points="2 5 4 7 8 3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  )}
                </span>
                <div>
                  <p style={{ fontSize: RAMP.emphasis, fontWeight: 500, margin: 0 }}>{card.label}</p>
                  <p style={{ fontSize: RAMP.caption, margin: "2px 0 0" }}>{card.description}</p>
                </div>
              </button>
            );
          })}
        </div>
        <p style={{ fontSize: RAMP.caption, marginTop: 10 }}>
          Weekly Review always appears regardless.
        </p>
      </div>

      {/* Preview */}
      <div
        style={{
          display: "flex",
          alignItems: "baseline",
          gap: 12,
          padding: "20px 0",
          marginBottom: 20,
          borderTop: FAINT,
          borderBottom: FAINT,
        }}
      >
        <div style={{ minWidth: 0 }}>
          <p style={{ fontSize: RAMP.emphasis, fontWeight: 700, margin: 0, letterSpacing: "-0.01em" }}>
            {title || "Your goal title"}
          </p>
          {measurement && (
            <p style={{ fontSize: RAMP.body, margin: "4px 0 0", lineHeight: 1.3 }}>
              {measurement}
            </p>
          )}
        </div>
      </div>

      <button
        onClick={create}
        disabled={!title.trim() || saving}
        style={{
          width: "100%",
          padding: "14px",
          fontSize: RAMP.emphasis,
          fontWeight: 500,
          background: COLORS.blue,
          color: COLORS.bg,
          border: "none",
          cursor: !title.trim() || saving ? "not-allowed" : "pointer",
        }}
      >
        {saving ? "Creating…" : "Create goal"}
      </button>
    </EditorialModal>
  );
}
