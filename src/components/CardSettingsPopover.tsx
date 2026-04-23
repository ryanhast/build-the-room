"use client";

import { useState, useEffect } from "react";
import { SETTINGS_CONFIG, getSetting, mergeSettings } from "@/lib/card-settings";
import EditorialModal from "./editorial/EditorialModal";
import { COLORS, RAMP } from "@/lib/type-scale";
import type { CardModule, Goal, CardSettings } from "@/lib/types";

interface CardSettingsPopoverProps {
  isOpen: boolean;
  cardId: CardModule | null;
  goal: Goal;
  onClose: () => void;
  onSave: (updated: CardSettings) => void;
}

const CARD_LABELS: Record<string, string> = {
  daily_proof: "Daily Proof",
  fear_log: "Fear Log",
  jobs: "Jobs",
  networking: "Networking",
  events: "Events",
};

const inputStyle: React.CSSProperties = {
  width: "100%",
  padding: "10px 12px",
  fontSize: RAMP.body,
  lineHeight: 1.3,
};

export default function CardSettingsPopover({
  isOpen,
  cardId,
  goal,
  onClose,
  onSave,
}: CardSettingsPopoverProps) {
  const [values, setValues] = useState<Record<string, number | string>>({});

  useEffect(() => {
    if (!cardId) return;
    const fields = SETTINGS_CONFIG[cardId] || [];
    const initial: Record<string, number | string> = {};
    for (const f of fields) {
      initial[f.key] = getSetting(goal, cardId, f.key, f.default);
    }
    setValues(initial);
  }, [cardId, goal]);

  if (!cardId) {
    return (
      <EditorialModal isOpen={false} onClose={onClose} title="" variant="sheet">
        <></>
      </EditorialModal>
    );
  }

  const fields = SETTINGS_CONFIG[cardId] || [];
  const label = CARD_LABELS[cardId] || cardId;

  function handleSave() {
    if (!cardId) return;
    const patch: Record<string, unknown> = {};
    for (const f of fields) {
      const v = values[f.key];
      if (f.type === "number") {
        const num = typeof v === "number" ? v : parseFloat(String(v));
        if (!isNaN(num)) patch[f.key] = num;
      } else {
        patch[f.key] = v;
      }
    }
    const merged = mergeSettings(goal.card_settings, cardId, patch);
    onSave(merged);
  }

  return (
    <EditorialModal
      isOpen={isOpen}
      onClose={onClose}
      title={`${label} settings`}
      variant="sheet"
      maxWidth={560}
    >
      {fields.map((field) => (
        <div key={field.key} style={{ marginBottom: 16 }}>
          <label
            style={{
              display: "block",
              fontSize: RAMP.caption,
              fontWeight: 500,
              color: COLORS.blue,
              marginBottom: 8,
            }}
          >
            {field.label}
          </label>
          {field.type === "number" ? (
            <input
              type="number"
              value={values[field.key] ?? ""}
              min={field.min}
              max={field.max}
              onChange={(e) =>
                setValues((v) => ({
                  ...v,
                  [field.key]: e.target.value === "" ? "" : parseFloat(e.target.value),
                }))
              }
              style={inputStyle}
            />
          ) : (
            <input
              type="text"
              value={String(values[field.key] ?? "")}
              onChange={(e) =>
                setValues((v) => ({ ...v, [field.key]: e.target.value }))
              }
              style={inputStyle}
            />
          )}
        </div>
      ))}

      <button
        onClick={handleSave}
        style={{
          width: "100%",
          marginTop: 8,
          padding: "12px 16px",
          fontSize: RAMP.body,
          fontWeight: 700,
          background: COLORS.blue,
          color: COLORS.bg,
          border: "none",
          cursor: "pointer",
        }}
      >
        Save
      </button>
    </EditorialModal>
  );
}
