"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase";
import {
  getISOWeekNumber,
  getISOWeekYear,
  getWeekStart,
  isSunday,
} from "@/lib/dates";
import { COLORS, RAMP } from "@/lib/type-scale";
import EditorialLabel from "./editorial/EditorialLabel";
import type { WeeklyReview } from "@/lib/types";

function daysUntilSunday(now: Date): number {
  const day = now.getDay(); // 0=Sun, 1=Mon...
  return (7 - day) % 7;
}

function Stat({ value, label }: { value: number | null; label: string }) {
  return (
    <div>
      <p
        style={{
          fontSize: RAMP.xl,
          fontWeight: 700,
          lineHeight: 1,
          letterSpacing: "-0.02em",
          fontVariantNumeric: "tabular-nums",
          margin: 0,
        }}
      >
        {value ?? "—"}
      </p>
      <p style={{ fontSize: RAMP.xs, color: COLORS.blue, opacity: 0.6, margin: "6px 0 0" }}>
        {label}
      </p>
    </div>
  );
}

export function ReviewCard({ review }: { review: WeeklyReview | null }) {
  const now = new Date();
  const sunday = isSunday(now);
  const daysLeft = daysUntilSunday(now);

  if (!review) {
    return (
      <div>
        <EditorialLabel>Weekly Review</EditorialLabel>
        <p
          style={{
            fontSize: RAMP.sm,
            opacity: sunday ? 1 : 0.5,
            margin: "8px 0 0",
          }}
        >
          {sunday
            ? "Time for your weekly review"
            : daysLeft === 1
              ? "Review opens tomorrow"
              : `Review opens Sunday · ${daysLeft} days`}
        </p>
      </div>
    );
  }
  return (
    <div>
      <EditorialLabel>Weekly Review</EditorialLabel>
      <div style={{ display: "flex", gap: 32, marginTop: 12 }}>
        <Stat value={review.energy_level} label="Energy" />
        <Stat value={review.confidence_level} label="Confidence" />
        <Stat value={review.connection_level} label="Connection" />
      </div>
    </div>
  );
}

function ScaleSelector({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
}) {
  return (
    <div style={{ marginBottom: 20 }}>
      <label
        style={{
          display: "block",
          fontSize: RAMP.xs,
          color: COLORS.blue,
          opacity: 0.7,
          marginBottom: 8,
        }}
      >
        {label}
      </label>
      <div style={{ display: "flex", gap: 6 }}>
        {[1, 2, 3, 4, 5].map((n) => {
          const active = value === n;
          return (
            <button
              key={n}
              onClick={() => onChange(n)}
              aria-pressed={active}
              style={{
                width: 40,
                height: 40,
                fontSize: RAMP.sm,
                fontWeight: active ? 700 : 500,
                border: `1px solid ${COLORS.blue}`,
                background: active ? COLORS.blue : "transparent",
                color: active ? COLORS.bg : COLORS.blue,
                cursor: "pointer",
                borderRadius: 0,
                transition: "background 150ms, color 150ms",
                fontVariantNumeric: "tabular-nums",
              }}
            >
              {n}
            </button>
          );
        })}
      </div>
    </div>
  );
}

const textareaStyle: React.CSSProperties = {
  width: "100%",
  padding: "10px 12px",
  fontSize: RAMP.sm,
  lineHeight: 1.4,
  minHeight: 80,
  resize: "none",
};

export function ReviewDetail({
  userId,
  goalId,
  onSaved,
}: {
  userId: string;
  goalId: string;
  onSaved?: () => void;
}) {
  const [review, setReview] = useState<WeeklyReview | null>(null);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({
    what_moved: "",
    what_avoided: "",
    honest_reason: "",
    whats_next: "",
    energy_level: 3,
    confidence_level: 3,
    connection_level: 3,
  });
  const supabase = createClient();
  const now = new Date();
  const weekYear = getISOWeekNumber(now);
  const year = getISOWeekYear(now);

  useEffect(() => {
    supabase
      .from("weekly_reviews")
      .select("*")
      .eq("user_id", userId)
      .eq("goal_id", goalId)
      .eq("week_year", weekYear)
      .eq("year", year)
      .maybeSingle()
      .then(({ data }: any) => {
        if (data) {
          setReview(data);
          setForm({
            what_moved: data.what_moved || "",
            what_avoided: data.what_avoided || "",
            honest_reason: data.honest_reason || "",
            whats_next: data.whats_next || "",
            energy_level: data.energy_level || 3,
            confidence_level: data.confidence_level || 3,
            connection_level: data.connection_level || 3,
          });
        }
      });
  }, [supabase, userId, goalId, weekYear, year]);

  async function save() {
    const payload = {
      user_id: userId,
      goal_id: goalId,
      week_year: weekYear,
      week_start: getWeekStart(now),
      year,
      ...form,
    };
    if (review) {
      const { error } = await supabase
        .from("weekly_reviews")
        .update(form)
        .eq("id", review.id);
      if (!error) {
        setReview({ ...review, ...form });
        setEditing(false);
        onSaved?.();
      }
    } else {
      const { data, error } = await supabase
        .from("weekly_reviews")
        .insert(payload)
        .select()
        .single();
      if (!error && data) {
        setReview(data);
        setEditing(false);
        onSaved?.();
      }
    }
  }

  const isFormMode = editing || !review;

  return (
    <div>
      {!isFormMode && review ? (
        <div>
          <div style={{ display: "flex", gap: 32, marginBottom: 28 }}>
            <Stat value={review.energy_level} label="Energy" />
            <Stat value={review.confidence_level} label="Confidence" />
            <Stat value={review.connection_level} label="Connection" />
          </div>

          {(
            [
              ["what_moved", "What moved"],
              ["what_avoided", "What I avoided"],
              ["honest_reason", "Honest reason"],
              ["whats_next", "What is next"],
            ] as const
          ).map(
            ([key, label]) =>
              review[key] && (
                <div key={key} style={{ marginBottom: 20 }}>
                  <EditorialLabel>{label}</EditorialLabel>
                  <p style={{ fontSize: RAMP.sm, lineHeight: 1.4, margin: "6px 0 0" }}>
                    {review[key]}
                  </p>
                </div>
              )
          )}

          <button
            onClick={() => setEditing(true)}
            style={{
              marginTop: 16,
              padding: "8px 16px",
              fontSize: RAMP.xs,
              fontWeight: 500,
              background: "transparent",
              color: COLORS.blue,
              border: `1px solid ${COLORS.blue}`,
              cursor: "pointer",
            }}
          >
            Edit
          </button>
        </div>
      ) : (
        <div>
          <div style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
            <ScaleSelector
              label="Energy"
              value={form.energy_level}
              onChange={(v) => setForm((f) => ({ ...f, energy_level: v }))}
            />
            <ScaleSelector
              label="Confidence"
              value={form.confidence_level}
              onChange={(v) => setForm((f) => ({ ...f, confidence_level: v }))}
            />
            <ScaleSelector
              label="Connection"
              value={form.connection_level}
              onChange={(v) => setForm((f) => ({ ...f, connection_level: v }))}
            />
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 16, marginTop: 8 }}>
            {(
              [
                ["what_moved", "What moved forward?"],
                ["what_avoided", "What did you avoid?"],
                ["honest_reason", "Why did you avoid it?"],
                ["whats_next", "What is next?"],
              ] as const
            ).map(([key, placeholder]) => (
              <textarea
                key={key}
                value={form[key]}
                onChange={(e) =>
                  setForm((f) => ({ ...f, [key]: e.target.value }))
                }
                placeholder={placeholder}
                style={textareaStyle}
              />
            ))}
          </div>

          <div style={{ display: "flex", gap: 8, marginTop: 20 }}>
            <button
              onClick={save}
              style={{
                padding: "12px 24px",
                fontSize: RAMP.sm,
                fontWeight: 700,
                background: COLORS.blue,
                color: COLORS.bg,
                border: "none",
                cursor: "pointer",
              }}
            >
              Save review
            </button>
            {review && (
              <button
                onClick={() => setEditing(false)}
                style={{
                  padding: "12px 16px",
                  fontSize: RAMP.sm,
                  fontWeight: 500,
                  background: "transparent",
                  color: COLORS.blue,
                  border: `1px solid ${COLORS.blue}`,
                  cursor: "pointer",
                }}
              >
                Cancel
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default function Review({
  userId,
  goalId,
  onSaved,
}: {
  userId: string;
  goalId: string;
  onSaved?: () => void;
}) {
  return <ReviewDetail userId={userId} goalId={goalId} onSaved={onSaved} />;
}
