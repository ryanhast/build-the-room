"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase";
import EditorialModal from "./editorial/EditorialModal";
import { COLORS, RAMP } from "@/lib/type-scale";
import type {
  CustomCard,
  CardField,
  CardFieldType,
  SummaryMode,
} from "@/lib/types";

const FIELD_TYPE_LABELS: Record<CardFieldType, string> = {
  text: "Short text",
  textarea: "Long text",
  number: "Number",
  date: "Date",
  datetime: "Date + time",
  checkbox: "Checkbox",
  rating: "Rating (1-5)",
  url: "URL",
  select: "Dropdown",
};

const FIELD_TYPES: CardFieldType[] = [
  "text", "textarea", "number", "date", "datetime", "checkbox", "rating", "url", "select",
];

const SUMMARY_LABELS: Record<SummaryMode, string> = {
  count: "Total entries",
  count_this_week: "Entries this week",
  sum: "Sum of a number field",
  latest: "Latest entry value",
  streak: "Day streak",
};

const COLOR_OPTIONS = [
  "#B8D4E8",
  "#C5E8D5",
  "#FFD6A5",
  "#E8C5D8",
  "#D4C5E2",
  "#E8DCCC",
  "#FFE500",
  "#0037FF",
];

function slugify(s: string): string {
  return s
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_|_$/g, "")
    .slice(0, 40) || `field_${Date.now()}`;
}

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSaved: (card: CustomCard) => void;
  userId: string;
  goalId: string;
  existingCard?: CustomCard | null;
}

const labelStyle: React.CSSProperties = {
  fontSize: RAMP.xs,
  fontWeight: 500,
  color: COLORS.blue,
  lineHeight: 1.2,
  margin: "0 0 10px",
};

const inputStyle: React.CSSProperties = {
  width: "100%",
  padding: "10px 12px",
  fontSize: RAMP.sm,
  lineHeight: 1.3,
};

export default function CustomCardCreator({
  isOpen,
  onClose,
  onSaved,
  userId,
  goalId,
  existingCard,
}: Props) {
  const [name, setName] = useState("");
  const [color, setColor] = useState(COLOR_OPTIONS[0]);
  const [fields, setFields] = useState<CardField[]>([]);
  const [summaryMode, setSummaryMode] = useState<SummaryMode>("count");
  const [summaryField, setSummaryField] = useState<string>("");
  const [summaryLabel, setSummaryLabel] = useState<string>("entries");
  const [saving, setSaving] = useState(false);
  const supabase = createClient();

  useEffect(() => {
    if (existingCard) {
      setName(existingCard.name);
      setColor(existingCard.color);
      setFields(existingCard.fields);
      setSummaryMode(existingCard.summary_mode);
      setSummaryField(existingCard.summary_field || "");
      setSummaryLabel(existingCard.summary_label || "entries");
    } else {
      setName("");
      setColor(COLOR_OPTIONS[0]);
      setFields([]);
      setSummaryMode("count");
      setSummaryField("");
      setSummaryLabel("entries");
    }
  }, [existingCard, isOpen]);

  function addField() {
    setFields((prev) => [
      ...prev,
      {
        key: `field_${prev.length + 1}`,
        label: "",
        type: "text",
      },
    ]);
  }

  function updateField(idx: number, patch: Partial<CardField>) {
    setFields((prev) =>
      prev.map((f, i) => {
        if (i !== idx) return f;
        const updated = { ...f, ...patch };
        if (patch.label !== undefined && (!f.label || f.key.startsWith("field_"))) {
          updated.key = slugify(patch.label || "") || f.key;
        }
        return updated;
      })
    );
  }

  function removeField(idx: number) {
    setFields((prev) => prev.filter((_, i) => i !== idx));
  }

  function moveField(idx: number, dir: -1 | 1) {
    setFields((prev) => {
      const next = [...prev];
      const j = idx + dir;
      if (j < 0 || j >= next.length) return prev;
      [next[idx], next[j]] = [next[j], next[idx]];
      return next;
    });
  }

  async function save() {
    if (!name.trim()) return;
    setSaving(true);

    const seenKeys = new Set<string>();
    const cleanFields = fields
      .filter((f) => f.label.trim())
      .map((f) => {
        let k = f.key || slugify(f.label);
        if (seenKeys.has(k)) k = `${k}_${seenKeys.size}`;
        seenKeys.add(k);
        return { ...f, key: k, label: f.label.trim() };
      });

    const payload = {
      user_id: userId,
      goal_id: goalId,
      name: name.trim(),
      color,
      summary_mode: summaryMode,
      summary_field: summaryMode === "sum" ? summaryField || null : null,
      summary_label: summaryLabel.trim() || null,
      fields: cleanFields,
    };

    if (existingCard) {
      const { data, error } = await supabase
        .from("custom_cards")
        .update(payload)
        .eq("id", existingCard.id)
        .select()
        .single();
      if (!error && data) {
        onSaved(data as CustomCard);
        onClose();
      }
    } else {
      const { data, error } = await supabase
        .from("custom_cards")
        .insert(payload)
        .select()
        .single();
      if (!error && data) {
        onSaved(data as CustomCard);
        onClose();
      }
    }
    setSaving(false);
  }

  const numberFields = fields.filter((f) => f.type === "number");

  return (
    <EditorialModal
      isOpen={isOpen}
      onClose={onClose}
      title={existingCard ? "Edit card" : "Create custom card"}
      variant="sheet"
      maxWidth={640}
    >
      {/* Name */}
      <div style={{ marginBottom: 20 }}>
        <p style={labelStyle}>Card name</p>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Workouts, Ideas, Project X..."
          style={inputStyle}
          autoFocus
        />
      </div>

      {/* Color accent */}
      <div style={{ marginBottom: 24 }}>
        <p style={labelStyle}>Accent color</p>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {COLOR_OPTIONS.map((c) => {
            const selected = color === c;
            return (
              <button
                key={c}
                onClick={() => setColor(c)}
                aria-label={`Color ${c}`}
                aria-pressed={selected}
                style={{
                  width: 28,
                  height: 28,
                  backgroundColor: c,
                  border: `1px solid ${COLORS.blue}`,
                  outline: selected ? `2px solid ${COLORS.blue}` : "none",
                  outlineOffset: 2,
                  borderRadius: 0,
                  cursor: "pointer",
                  padding: 0,
                }}
              />
            );
          })}
        </div>
      </div>

      {/* Fields */}
      <div style={{ marginBottom: 24 }}>
        <p style={labelStyle}>Fields</p>
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {fields.map((f, i) => (
            <div
              key={i}
              style={{
                padding: 12,
                border: `1px solid ${COLORS.blue}`,
              }}
            >
              <div style={{ display: "flex", gap: 8, marginBottom: 8 }}>
                <input
                  value={f.label}
                  onChange={(e) => updateField(i, { label: e.target.value })}
                  placeholder="Field label"
                  style={{ ...inputStyle, flex: 1 }}
                />
                <select
                  value={f.type}
                  onChange={(e) => updateField(i, { type: e.target.value as CardFieldType })}
                  style={{ ...inputStyle, width: "auto" }}
                >
                  {FIELD_TYPES.map((t) => (
                    <option key={t} value={t}>{FIELD_TYPE_LABELS[t]}</option>
                  ))}
                </select>
              </div>
              {f.type === "select" && (
                <input
                  value={(f.options || []).join(", ")}
                  onChange={(e) => updateField(i, { options: e.target.value.split(",").map((s) => s.trim()).filter(Boolean) })}
                  placeholder="Option 1, Option 2, Option 3"
                  style={{ ...inputStyle, marginBottom: 8 }}
                />
              )}
              <div style={{ display: "flex", alignItems: "center", gap: 8, justifyContent: "space-between" }}>
                <label
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 8,
                    fontSize: RAMP.xs,
                    color: COLORS.blue,
                    cursor: "pointer",
                  }}
                >
                  <input
                    type="checkbox"
                    checked={f.required || false}
                    onChange={(e) => updateField(i, { required: e.target.checked })}
                    style={{ width: 16, height: 16 }}
                  />
                  Required
                </label>
                <div style={{ display: "flex", gap: 4 }}>
                  <button
                    onClick={() => moveField(i, -1)}
                    disabled={i === 0}
                    aria-label="Move up"
                    style={{
                      width: 28, height: 28,
                      border: `1px solid ${COLORS.blue}`,
                      background: "transparent",
                      color: COLORS.blue,
                      fontSize: RAMP.xs,
                      cursor: "pointer",
                      opacity: i === 0 ? 0.3 : 1,
                    }}
                  >
                    ↑
                  </button>
                  <button
                    onClick={() => moveField(i, 1)}
                    disabled={i === fields.length - 1}
                    aria-label="Move down"
                    style={{
                      width: 28, height: 28,
                      border: `1px solid ${COLORS.blue}`,
                      background: "transparent",
                      color: COLORS.blue,
                      fontSize: RAMP.xs,
                      cursor: "pointer",
                      opacity: i === fields.length - 1 ? 0.3 : 1,
                    }}
                  >
                    ↓
                  </button>
                  <button
                    onClick={() => removeField(i)}
                    aria-label="Remove"
                    style={{
                      width: 28, height: 28,
                      border: `1px solid ${COLORS.blue}`,
                      background: "transparent",
                      color: COLORS.blue,
                      fontSize: RAMP.sm,
                      cursor: "pointer",
                    }}
                  >
                    ×
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
        <button
          onClick={addField}
          style={{
            width: "100%",
            marginTop: 12,
            padding: "10px 12px",
            border: `1px solid ${COLORS.blue}`,
            background: "transparent",
            color: COLORS.blue,
            fontSize: RAMP.sm,
            fontWeight: 500,
            cursor: "pointer",
          }}
        >
          + Add field
        </button>
      </div>

      {/* Summary mode */}
      <div style={{ marginBottom: 24 }}>
        <p style={labelStyle}>Dashboard summary</p>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 10 }}>
          {(Object.keys(SUMMARY_LABELS) as SummaryMode[]).map((mode) => {
            const active = summaryMode === mode;
            const disabled = mode === "sum" && numberFields.length === 0;
            return (
              <button
                key={mode}
                onClick={() => setSummaryMode(mode)}
                disabled={disabled}
                aria-pressed={active}
                style={{
                  padding: "4px 10px",
                  border: `1px solid ${COLORS.blue}`,
                  background: active ? COLORS.blue : "transparent",
                  color: active ? COLORS.bg : COLORS.blue,
                  fontSize: RAMP.xs,
                  fontWeight: 500,
                  cursor: disabled ? "not-allowed" : "pointer",
                  opacity: disabled ? 0.3 : 1,
                }}
              >
                {SUMMARY_LABELS[mode]}
              </button>
            );
          })}
        </div>
        {summaryMode === "sum" && numberFields.length > 0 && (
          <select
            value={summaryField}
            onChange={(e) => setSummaryField(e.target.value)}
            style={{ ...inputStyle, marginBottom: 10 }}
          >
            <option value="">Select number field to sum</option>
            {numberFields.map((f) => (
              <option key={f.key} value={f.key}>{f.label}</option>
            ))}
          </select>
        )}
        <input
          value={summaryLabel}
          onChange={(e) => setSummaryLabel(e.target.value)}
          placeholder='Subtitle text (e.g. "entries", "workouts")'
          style={inputStyle}
        />
      </div>

      <button
        onClick={save}
        disabled={!name.trim() || saving}
        style={{
          width: "100%",
          padding: "14px 16px",
          fontSize: RAMP.sm,
          fontWeight: 700,
          border: "none",
          background: COLORS.blue,
          color: COLORS.bg,
          cursor: !name.trim() || saving ? "not-allowed" : "pointer",
          opacity: !name.trim() || saving ? 0.3 : 1,
        }}
      >
        {saving ? "Saving..." : existingCard ? "Save changes" : "Create card"}
      </button>
    </EditorialModal>
  );
}
