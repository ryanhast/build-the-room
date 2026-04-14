"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { createClient } from "@/lib/supabase";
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
  "#FFFFFF",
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
  existingCard?: CustomCard | null; // edit mode if provided
}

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
        // Regenerate key from label if label changed and key hasn't been manually set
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

    // Ensure unique field keys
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
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0, y: "100%" }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: "100%" }}
          transition={{ type: "spring", damping: 28, stiffness: 300 }}
          className="fixed inset-0 z-50 overflow-y-auto bg-[#000000]"
        >
          <div className="max-w-[640px] mx-auto px-5 pb-12 dark-form">
            {/* Header */}
            <div className="flex items-center justify-between pt-6 pb-6 sticky top-0 z-10 bg-[#000000]">
              <h2
                className="text-xl font-bold text-text"
                style={{ fontFamily: "var(--font-display)" }}
              >
                {existingCard ? "Edit card" : "Create custom card"}
              </h2>
              <button
                onClick={onClose}
                className="w-10 h-10 flex items-center justify-center rounded-full bg-white/8"
              >
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                  <line x1="3" y1="3" x2="13" y2="13" />
                  <line x1="13" y1="3" x2="3" y2="13" />
                </svg>
              </button>
            </div>

            {/* Name + Color */}
            <div className="mb-6">
              <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-dim mb-3">
                Card name
              </p>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Workouts, Ideas, Project X..."
                className="w-full px-4 py-3 text-[16px] mb-4 text-text"
                autoFocus
              />

              <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-dim mb-3">
                Color
              </p>
              <div className="flex gap-2 flex-wrap">
                {COLOR_OPTIONS.map((c) => (
                  <button
                    key={c}
                    onClick={() => setColor(c)}
                    className={`w-9 h-9 rounded-full transition-transform duration-150 ${color === c ? "scale-125 ring-2 ring-white ring-offset-2 ring-offset-black" : ""}`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
            </div>

            {/* Fields */}
            <div className="mb-6">
              <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-dim mb-3">
                Fields
              </p>
              <div className="space-y-3">
                {fields.map((f, i) => (
                  <div key={i} className="p-3 rounded-[14px] bg-white/6">
                    <div className="flex gap-2 mb-2">
                      <input
                        value={f.label}
                        onChange={(e) => updateField(i, { label: e.target.value })}
                        placeholder="Field label"
                        className="flex-1 px-3 py-2 text-[14px] text-text"
                      />
                      <select
                        value={f.type}
                        onChange={(e) => updateField(i, { type: e.target.value as CardFieldType })}
                        className="px-3 py-2 text-[13px] text-text"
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
                        className="w-full px-3 py-2 text-[13px] text-text mb-2"
                      />
                    )}
                    <div className="flex items-center gap-2 justify-between">
                      <label className="flex items-center gap-2 text-[12px] opacity-60 text-text cursor-pointer">
                        <input
                          type="checkbox"
                          checked={f.required || false}
                          onChange={(e) => updateField(i, { required: e.target.checked })}
                          className="w-4 h-4"
                        />
                        Required
                      </label>
                      <div className="flex gap-1">
                        <button
                          onClick={() => moveField(i, -1)}
                          disabled={i === 0}
                          className="w-7 h-7 text-[12px] text-text opacity-40 hover:opacity-80 disabled:opacity-15"
                          aria-label="Move up"
                        >
                          ↑
                        </button>
                        <button
                          onClick={() => moveField(i, 1)}
                          disabled={i === fields.length - 1}
                          className="w-7 h-7 text-[12px] text-text opacity-40 hover:opacity-80 disabled:opacity-15"
                          aria-label="Move down"
                        >
                          ↓
                        </button>
                        <button
                          onClick={() => removeField(i)}
                          className="w-7 h-7 text-[14px] text-text opacity-30 hover:opacity-60"
                          aria-label="Remove"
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
                className="w-full mt-3 py-3 text-[14px] font-medium rounded-[14px] bg-white/6 hover:bg-white/10 transition-colors text-text"
              >
                + Add field
              </button>
            </div>

            {/* Summary mode */}
            <div className="mb-6">
              <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-dim mb-3">
                Dashboard summary
              </p>
              <div className="flex flex-wrap gap-2 mb-3">
                {(Object.keys(SUMMARY_LABELS) as SummaryMode[]).map((mode) => (
                  <button
                    key={mode}
                    onClick={() => setSummaryMode(mode)}
                    disabled={mode === "sum" && numberFields.length === 0}
                    className={`label-pill cursor-pointer ${summaryMode === mode ? "bg-white/20" : "bg-white/6"} text-text disabled:opacity-30`}
                  >
                    {SUMMARY_LABELS[mode]}
                  </button>
                ))}
              </div>
              {summaryMode === "sum" && numberFields.length > 0 && (
                <select
                  value={summaryField}
                  onChange={(e) => setSummaryField(e.target.value)}
                  className="w-full px-3 py-2.5 text-[13px] mb-3 text-text"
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
                className="w-full px-4 py-3 text-[14px] text-text"
              />
            </div>

            {/* Preview */}
            <div
              className="bento-card relative mb-4"
              style={{ backgroundColor: color, color: "#1a1a1a" }}
            >
              <p className="text-[11px] font-semibold uppercase tracking-[0.08em] opacity-50 mb-2">
                {name || "Card name"}
              </p>
              <p
                className="text-[48px] font-bold leading-none mb-1"
                style={{ fontFamily: "var(--font-display)" }}
              >
                0
              </p>
              <p className="text-[13px] opacity-50">
                {summaryLabel || "entries"}
              </p>
            </div>

            <button
              onClick={save}
              disabled={!name.trim() || saving}
              className="w-full py-4 text-[16px] font-bold rounded-[14px] transition-opacity disabled:opacity-30"
              style={{ backgroundColor: color, color: "#1a1a1a" }}
            >
              {saving ? "Saving..." : existingCard ? "Save changes" : "Create card"}
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
