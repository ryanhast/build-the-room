"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase";
import {
  formatDateISO,
  formatDateHuman,
  formatTime,
  computeStreak,
  getWeekRange,
} from "@/lib/dates";
import { COLORS, RAMP } from "@/lib/type-scale";
import EditorialLabel from "./editorial/EditorialLabel";
import GoalColorRule from "./editorial/GoalColorRule";
import type {
  CustomCard,
  CustomCardEntry,
  CardField,
} from "@/lib/types";
import AnimatedNumber from "./AnimatedNumber";

const summaryStat: React.CSSProperties = {
  fontSize: RAMP.xl,
  fontWeight: 700,
  color: COLORS.blue,
  lineHeight: 1,
  letterSpacing: "-0.02em",
  fontVariantNumeric: "tabular-nums",
  display: "inline-block",
};

const inputStyle: React.CSSProperties = {
  width: "100%",
  padding: "10px 12px",
  fontSize: RAMP.sm,
  lineHeight: 1.3,
};

const primaryButton: React.CSSProperties = {
  padding: "8px 16px",
  fontSize: RAMP.xs,
  fontWeight: 700,
  background: COLORS.blue,
  color: COLORS.bg,
  border: "none",
  cursor: "pointer",
};

const pillButton = (active: boolean, extra?: React.CSSProperties): React.CSSProperties => ({
  padding: "4px 10px",
  border: `1px solid ${COLORS.blue}`,
  background: active ? COLORS.blue : "transparent",
  color: active ? COLORS.bg : COLORS.blue,
  fontSize: RAMP.xs,
  fontWeight: 500,
  cursor: "pointer",
  borderRadius: 0,
  ...extra,
});

// ---- Summary card (dashboard) ----

export function CustomCardSummary({
  card,
  entries,
}: {
  card: CustomCard;
  entries: CustomCardEntry[];
}) {
  const { start, end } = getWeekRange(new Date());

  let value: number | string = 0;
  let sub = card.summary_label || "entries";
  let latestText: string | null = null;

  switch (card.summary_mode) {
    case "count":
      value = entries.length;
      break;
    case "count_this_week":
      value = entries.filter((e) => e.entry_date >= start && e.entry_date <= end).length;
      sub = card.summary_label || "this week";
      break;
    case "sum": {
      const field = card.summary_field;
      if (field) {
        const sum = entries.reduce((acc, e) => {
          const v = e.values?.[field];
          const n = typeof v === "number" ? v : parseFloat(String(v ?? 0));
          return acc + (isNaN(n) ? 0 : n);
        }, 0);
        value = sum;
      }
      break;
    }
    case "latest": {
      const latest = [...entries].sort((a, b) =>
        b.created_at.localeCompare(a.created_at)
      )[0];
      value = entries.length;
      if (latest) {
        const firstTextField = card.fields.find(
          (f) => f.type === "text" || f.type === "textarea"
        );
        if (firstTextField) {
          const v = latest.values?.[firstTextField.key];
          if (typeof v === "string" && v) latestText = v;
        }
      }
      break;
    }
    case "streak": {
      const dates = entries.map((e) => e.entry_date);
      value = computeStreak(dates);
      sub = card.summary_label || "day streak";
      break;
    }
  }

  return (
    <div>
      <EditorialLabel>{card.name}</EditorialLabel>
      <div style={{ marginTop: 8 }}>
        <AnimatedNumber value={typeof value === "number" ? value : 0} className="" style={summaryStat} />
      </div>
      <p style={{ fontSize: RAMP.xs, color: COLORS.blue, opacity: 0.6, margin: "6px 0 0" }}>
        {sub}
      </p>
      {latestText && (
        <p
          style={{
            fontSize: RAMP.xs,
            color: COLORS.blue,
            opacity: 0.7,
            margin: "8px 0 0",
            display: "-webkit-box",
            WebkitLineClamp: 2,
            WebkitBoxOrient: "vertical",
            overflow: "hidden",
            lineHeight: 1.4,
          }}
        >
          {latestText}
        </p>
      )}
    </div>
  );
}

// ---- Detail view ----

function renderFieldInput(
  field: CardField,
  value: unknown,
  onChange: (v: unknown) => void
) {
  switch (field.type) {
    case "textarea":
      return (
        <textarea
          value={(value as any) ?? ""}
          onChange={(e) => onChange(e.target.value)}
          placeholder={field.placeholder}
          style={{ ...inputStyle, minHeight: 80, resize: "none" }}
        />
      );
    case "number":
      return (
        <input
          type="number"
          value={(value as any) ?? ""}
          onChange={(e) => onChange(e.target.value === "" ? "" : parseFloat(e.target.value))}
          placeholder={field.placeholder}
          style={inputStyle}
        />
      );
    case "date":
      return (
        <input
          type="date"
          value={(value as any) ?? ""}
          onChange={(e) => onChange(e.target.value)}
          style={inputStyle}
        />
      );
    case "datetime":
      return (
        <input
          type="datetime-local"
          value={(value as any) ?? ""}
          onChange={(e) => onChange(e.target.value)}
          style={inputStyle}
        />
      );
    case "checkbox":
      return (
        <label
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
            fontSize: RAMP.sm,
            cursor: "pointer",
          }}
        >
          <input
            type="checkbox"
            checked={!!value}
            onChange={(e) => onChange(e.target.checked)}
            style={{ width: 18, height: 18 }}
          />
          <span style={{ opacity: 0.75 }}>Yes</span>
        </label>
      );
    case "rating": {
      const n = typeof value === "number" ? value : 0;
      return (
        <div style={{ display: "flex", gap: 6 }}>
          {[1, 2, 3, 4, 5].map((r) => (
            <button
              key={r}
              onClick={() => onChange(r)}
              aria-pressed={n === r}
              style={{
                width: 36,
                height: 36,
                fontSize: RAMP.sm,
                fontWeight: n === r ? 700 : 500,
                border: `1px solid ${COLORS.blue}`,
                background: n === r ? COLORS.blue : "transparent",
                color: n === r ? COLORS.bg : COLORS.blue,
                cursor: "pointer",
                borderRadius: 0,
                fontVariantNumeric: "tabular-nums",
              }}
            >
              {r}
            </button>
          ))}
        </div>
      );
    }
    case "url":
      return (
        <input
          type="url"
          value={(value as any) ?? ""}
          onChange={(e) => onChange(e.target.value)}
          placeholder={field.placeholder || "https://..."}
          style={inputStyle}
        />
      );
    case "select":
      return (
        <select
          value={(value as any) ?? ""}
          onChange={(e) => onChange(e.target.value)}
          style={inputStyle}
        >
          <option value="">Select...</option>
          {(field.options || []).map((opt) => (
            <option key={opt} value={opt}>{opt}</option>
          ))}
        </select>
      );
    case "text":
    default:
      return (
        <input
          type="text"
          value={(value as any) ?? ""}
          onChange={(e) => onChange(e.target.value)}
          placeholder={field.placeholder}
          style={inputStyle}
        />
      );
  }
}

function renderFieldValue(field: CardField, value: unknown): string | null {
  if (value === null || value === undefined || value === "") return null;
  switch (field.type) {
    case "checkbox":
      return value ? "Yes" : "No";
    case "date":
      return formatDateHuman(String(value));
    case "datetime":
      return new Date(String(value)).toLocaleString();
    case "rating":
      return `${value}/5`;
    default:
      return String(value);
  }
}

export function CustomCardDetail({
  card,
  userId,
  goalId,
  onEdit,
  onDelete,
}: {
  card: CustomCard;
  userId: string;
  goalId: string;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const [entries, setEntries] = useState<CustomCardEntry[]>([]);
  const [form, setForm] = useState<Record<string, unknown>>({});
  const [entryDate, setEntryDate] = useState<string>(formatDateISO(new Date()));
  const [showForm, setShowForm] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const supabase = createClient();

  useEffect(() => {
    supabase
      .from("custom_card_entries")
      .select("*")
      .eq("custom_card_id", card.id)
      .order("entry_date", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(200)
      .then(({ data }: any) => {
        if (data) setEntries(data);
      });
  }, [supabase, card.id]);

  function resetForm() {
    const initial: Record<string, unknown> = {};
    for (const f of card.fields) {
      if (f.type === "checkbox") initial[f.key] = false;
      else if (f.type === "rating") initial[f.key] = 0;
      else if (f.type === "datetime") initial[f.key] = new Date().toISOString().slice(0, 16);
      else if (f.type === "date") initial[f.key] = formatDateISO(new Date());
      else initial[f.key] = "";
    }
    setForm(initial);
    setEntryDate(formatDateISO(new Date()));
  }

  async function addEntry() {
    for (const f of card.fields) {
      if (f.required && (form[f.key] === "" || form[f.key] === null || form[f.key] === undefined)) {
        return;
      }
    }

    const optimistic: CustomCardEntry = {
      id: crypto.randomUUID(),
      custom_card_id: card.id,
      user_id: userId,
      goal_id: goalId,
      values: form,
      entry_date: entryDate,
      created_at: new Date().toISOString(),
    };
    setEntries((prev) => [optimistic, ...prev]);
    setShowForm(false);
    resetForm();

    const { error } = await supabase.from("custom_card_entries").insert({
      custom_card_id: card.id,
      user_id: userId,
      goal_id: goalId,
      values: form,
      entry_date: entryDate,
    });
    if (error) {
      setEntries((prev) => prev.filter((e) => e.id !== optimistic.id));
    }
  }

  async function deleteEntry(id: string) {
    setEntries((prev) => prev.filter((e) => e.id !== id));
    await supabase.from("custom_card_entries").delete().eq("id", id);
  }

  async function deleteCard() {
    await supabase.from("custom_cards").delete().eq("id", card.id);
    onDelete();
  }

  return (
    <div>
      {/* Card color accent + edit action */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          marginBottom: 20,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <GoalColorRule color={card.color} height={RAMP.sm} />
          <span style={{ fontSize: RAMP.xs, opacity: 0.65 }}>Card color</span>
        </div>
        <button
          onClick={onEdit}
          aria-label="Edit card"
          style={{
            width: 32,
            height: 32,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            background: "transparent",
            color: COLORS.blue,
            border: `1px solid ${COLORS.blue}`,
            cursor: "pointer",
            borderRadius: 0,
          }}
          className="hover:opacity-70 transition-opacity"
        >
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M10 1.5l2.5 2.5L4.5 12H2v-2.5L10 1.5z" />
          </svg>
        </button>
      </div>

      {!showForm && card.fields.length > 0 && (
        <button
          onClick={() => {
            resetForm();
            setShowForm(true);
          }}
          style={{
            width: "100%",
            padding: "12px 16px",
            marginBottom: 20,
            fontSize: RAMP.sm,
            fontWeight: 500,
            background: "transparent",
            color: COLORS.blue,
            border: `1px solid ${COLORS.blue}`,
            cursor: "pointer",
          }}
        >
          + Add entry
        </button>
      )}

      {card.fields.length === 0 && (
        <div
          style={{
            padding: 16,
            marginBottom: 20,
            border: `1px solid ${COLORS.blue}`,
          }}
        >
          <p style={{ fontSize: RAMP.xs, opacity: 0.7, margin: 0, lineHeight: 1.4 }}>
            This card has no fields yet. Tap the edit icon to add fields.
          </p>
        </div>
      )}

      {showForm && (
        <div style={{ marginBottom: 24, padding: 16, border: `1px solid ${COLORS.blue}` }}>
          {card.fields.map((field) => (
            <div key={field.key} style={{ marginBottom: 12 }}>
              <label
                style={{
                  display: "block",
                  fontSize: RAMP.xs,
                  fontWeight: 500,
                  color: COLORS.blue,
                  marginBottom: 6,
                }}
              >
                {field.label}
                {field.required && <span style={{ marginLeft: 4 }}>*</span>}
              </label>
              {renderFieldInput(field, form[field.key], (v) =>
                setForm((prev) => ({ ...prev, [field.key]: v }))
              )}
            </div>
          ))}

          <div style={{ marginBottom: 12 }}>
            <label
              style={{
                display: "block",
                fontSize: RAMP.xs,
                fontWeight: 500,
                color: COLORS.blue,
                marginBottom: 6,
              }}
            >
              Entry date
            </label>
            <input
              type="date"
              value={entryDate}
              onChange={(e) => setEntryDate(e.target.value)}
              style={inputStyle}
            />
          </div>

          <div style={{ display: "flex", gap: 8 }}>
            <button onClick={addEntry} style={primaryButton}>Save entry</button>
            <button onClick={() => setShowForm(false)} style={pillButton(false)}>Cancel</button>
          </div>
        </div>
      )}

      {/* Entry list */}
      <div>
        {entries.map((entry, i) => (
          <div
            key={entry.id}
            style={{
              padding: "16px 0",
              borderBottom: i === entries.length - 1 ? "none" : `1px solid ${COLORS.blue}`,
            }}
          >
            <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 8, marginBottom: 8 }}>
              <p style={{ fontSize: RAMP.xs, opacity: 0.55, margin: 0, fontVariantNumeric: "tabular-nums" }}>
                {formatDateHuman(entry.entry_date)} · {formatTime(entry.created_at)}
              </p>
              <button
                onClick={() => deleteEntry(entry.id)}
                aria-label="Delete"
                style={{
                  width: 28,
                  height: 28,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: RAMP.sm,
                  background: "transparent",
                  color: COLORS.blue,
                  border: "none",
                  cursor: "pointer",
                  opacity: 0.35,
                  flexShrink: 0,
                }}
                className="hover:opacity-100 transition-opacity"
              >
                ×
              </button>
            </div>
            <div>
              {card.fields.map((field) => {
                const val = renderFieldValue(field, entry.values?.[field.key]);
                if (val === null) return null;
                return (
                  <div
                    key={field.key}
                    style={{ display: "flex", gap: 8, fontSize: RAMP.sm, padding: "2px 0" }}
                  >
                    <span style={{ opacity: 0.55, minWidth: 90 }}>{field.label}:</span>
                    {field.type === "url" ? (
                      <a
                        href={String(val)}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{ flex: 1, opacity: 0.85, textDecoration: "underline", wordBreak: "break-all" }}
                      >
                        {val}
                      </a>
                    ) : (
                      <span style={{ flex: 1 }}>{val}</span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        ))}
        {entries.length === 0 && (
          <p style={{ fontSize: RAMP.sm, opacity: 0.45, textAlign: "center", marginTop: 24 }}>
            No entries yet.
          </p>
        )}
      </div>

      {/* Delete card */}
      <div
        style={{
          paddingTop: 24,
          marginTop: 32,
          borderTop: `1px solid rgba(0,55,255,0.3)`,
        }}
      >
        {confirmDelete ? (
          <div>
            <p style={{ fontSize: RAMP.xs, opacity: 0.75, margin: "0 0 12px" }}>
              Delete this card and all its entries? This cannot be undone.
            </p>
            <div style={{ display: "flex", gap: 8 }}>
              <button
                onClick={deleteCard}
                style={{
                  padding: "8px 16px",
                  fontSize: RAMP.xs,
                  fontWeight: 700,
                  background: COLORS.blue,
                  color: COLORS.bg,
                  border: "none",
                  cursor: "pointer",
                }}
              >
                Yes, delete
              </button>
              <button
                onClick={() => setConfirmDelete(false)}
                style={pillButton(false)}
              >
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <button
            onClick={() => setConfirmDelete(true)}
            style={{
              fontSize: RAMP.xs,
              opacity: 0.4,
              background: "transparent",
              color: COLORS.blue,
              border: "none",
              padding: 0,
              cursor: "pointer",
            }}
            className="hover:opacity-100 transition-opacity"
          >
            Delete this card
          </button>
        )}
      </div>
    </div>
  );
}
