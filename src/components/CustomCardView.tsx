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
import type {
  CustomCard,
  CustomCardEntry,
  CardField,
  CardFieldType,
} from "@/lib/types";
import AnimatedNumber from "./AnimatedNumber";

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

  // Determine text color based on perceived brightness
  const textColor = getTextColor(card.color);

  return (
    <div>
      <div
        className="card-label"
        style={{ color: textColor === "#FFFFFF" ? "rgba(255,255,255,0.65)" : "rgba(0,0,0,0.45)" }}
      >
        {card.name}
      </div>
      <div className="flex items-baseline gap-1">
        <AnimatedNumber value={typeof value === "number" ? value : 0} className="stat-number" />
      </div>
      <p className="card-subtitle">{sub}</p>
      {latestText && (
        <p className="text-[11px] opacity-60 mt-2 line-clamp-2">{latestText}</p>
      )}
    </div>
  );
}

function getTextColor(bgHex: string): string {
  // Parse hex and compute luminance
  const hex = bgHex.replace("#", "");
  const r = parseInt(hex.substring(0, 2), 16);
  const g = parseInt(hex.substring(2, 4), 16);
  const b = parseInt(hex.substring(4, 6), 16);
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return lum > 0.6 ? "#1a1a1a" : "#FFFFFF";
}

// ---- Detail view ----

function renderFieldInput(
  field: CardField,
  value: unknown,
  onChange: (v: unknown) => void
) {
  const commonProps = {
    value: (value as any) ?? "",
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
      onChange(e.target.value),
    placeholder: field.placeholder,
    className: "w-full px-4 py-3 text-[15px]",
  };

  switch (field.type) {
    case "textarea":
      return (
        <textarea
          {...(commonProps as any)}
          className="w-full px-4 py-3 text-[15px] min-h-[80px] resize-none"
        />
      );
    case "number":
      return (
        <input
          type="number"
          value={(value as any) ?? ""}
          onChange={(e) => onChange(e.target.value === "" ? "" : parseFloat(e.target.value))}
          placeholder={field.placeholder}
          className="w-full px-4 py-3 text-[15px]"
        />
      );
    case "date":
      return <input type="date" {...(commonProps as any)} />;
    case "datetime":
      return <input type="datetime-local" {...(commonProps as any)} />;
    case "checkbox":
      return (
        <label className="flex items-center gap-2 text-[15px] cursor-pointer">
          <input
            type="checkbox"
            checked={!!value}
            onChange={(e) => onChange(e.target.checked)}
            className="w-5 h-5"
          />
          <span className="opacity-70">Yes</span>
        </label>
      );
    case "rating": {
      const n = typeof value === "number" ? value : 0;
      return (
        <div className="flex gap-1.5">
          {[1, 2, 3, 4, 5].map((r) => (
            <button
              key={r}
              onClick={() => onChange(r)}
              className={`w-10 h-10 text-[14px] rounded-[10px] transition-colors ${n === r ? "bg-black/20 font-bold" : "bg-black/5"}`}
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
          {...(commonProps as any)}
          placeholder={field.placeholder || "https://..."}
        />
      );
    case "select":
      return (
        <select {...(commonProps as any)}>
          <option value="">Select...</option>
          {(field.options || []).map((opt) => (
            <option key={opt} value={opt}>{opt}</option>
          ))}
        </select>
      );
    case "text":
    default:
      return <input type="text" {...(commonProps as any)} />;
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
    // Validate required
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
      {/* Actions */}
      <div className="flex justify-end gap-2 mb-4">
        <button
          onClick={onEdit}
          className="w-9 h-9 flex items-center justify-center rounded-full bg-black/8"
          aria-label="Edit card"
        >
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M10 1.5l2.5 2.5L4.5 12H2v-2.5L10 1.5z" />
          </svg>
        </button>
      </div>

      {/* Add form */}
      {!showForm && card.fields.length > 0 && (
        <button
          onClick={() => {
            resetForm();
            setShowForm(true);
          }}
          className="w-full py-3 mb-4 text-[14px] font-medium rounded-[14px] bg-black/15 hover:bg-black/22 transition-colors"
        >
          + Add entry
        </button>
      )}

      {card.fields.length === 0 && (
        <div className="p-4 rounded-[14px] bg-black/5 mb-4">
          <p className="text-[13px] opacity-60">
            This card has no fields yet. Tap the edit icon to add fields.
          </p>
        </div>
      )}

      {showForm && (
        <div className="mb-5 p-4 rounded-[14px] bg-black/5">
          {card.fields.map((field) => (
            <div key={field.key} className="mb-3">
              <label className="text-[12px] opacity-55 block mb-1.5">
                {field.label}
                {field.required && <span className="text-red-500 ml-1">*</span>}
              </label>
              {renderFieldInput(field, form[field.key], (v) =>
                setForm((prev) => ({ ...prev, [field.key]: v }))
              )}
            </div>
          ))}

          <div className="mb-3">
            <label className="text-[12px] opacity-55 block mb-1.5">Entry date</label>
            <input
              type="date"
              value={entryDate}
              onChange={(e) => setEntryDate(e.target.value)}
              className="w-full px-4 py-3 text-[14px]"
            />
          </div>

          <div className="flex gap-2">
            <button
              onClick={addEntry}
              className="label-pill bg-black/12 cursor-pointer"
            >
              Save entry
            </button>
            <button
              onClick={() => setShowForm(false)}
              className="label-pill bg-black/5 cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Entry list */}
      <div className="space-y-2">
        {entries.map((entry) => (
          <div key={entry.id} className="p-4 rounded-[14px] bg-black/10">
            <div className="flex items-start justify-between gap-2 mb-2">
              <p className="text-[11px] opacity-45">
                {formatDateHuman(entry.entry_date)} · {formatTime(entry.created_at)}
              </p>
              <button
                onClick={() => deleteEntry(entry.id)}
                className="w-8 h-8 flex items-center justify-center text-[14px] opacity-25 hover:opacity-60 rounded-[8px] hover:bg-black/8 flex-shrink-0"
              >
                x
              </button>
            </div>
            <div className="space-y-1.5">
              {card.fields.map((field) => {
                const val = renderFieldValue(field, entry.values?.[field.key]);
                if (val === null) return null;
                return (
                  <div key={field.key} className="flex gap-2 text-[14px]">
                    <span className="opacity-45 min-w-[90px]">{field.label}:</span>
                    {field.type === "url" ? (
                      <a
                        href={String(val)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="underline opacity-80 break-all"
                      >
                        {val}
                      </a>
                    ) : (
                      <span className="flex-1">{val}</span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        ))}
        {entries.length === 0 && (
          <p className="text-[14px] opacity-35 text-center mt-6">No entries yet.</p>
        )}
      </div>

      {/* Delete card */}
      <div className="pt-6 mt-8 border-t border-black/10">
        {confirmDelete ? (
          <div>
            <p className="text-[13px] opacity-60 mb-3">
              Delete this card and all its entries? This cannot be undone.
            </p>
            <div className="flex gap-2">
              <button
                onClick={deleteCard}
                className="px-4 py-2 text-[13px] rounded-[10px] bg-black/15"
              >
                Yes, delete
              </button>
              <button
                onClick={() => setConfirmDelete(false)}
                className="px-4 py-2 text-[13px] opacity-45"
              >
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <button
            onClick={() => setConfirmDelete(true)}
            className="text-[11px] opacity-30 hover:opacity-50 transition-opacity"
          >
            Delete this card
          </button>
        )}
      </div>
    </div>
  );
}
