"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase";
import {
  getISOWeekNumber,
  getISOWeekYear,
  getWeekStart,
  isSunday,
} from "@/lib/dates";
import type { WeeklyReview } from "@/lib/types";
import { CardLabel } from "./BentoCard";

function daysUntilSunday(now: Date): number {
  const day = now.getDay(); // 0=Sun, 1=Mon...
  return (7 - day) % 7;
}

export function ReviewCard({ review }: { review: WeeklyReview | null }) {
  const now = new Date();
  const sunday = isSunday(now);
  const daysLeft = daysUntilSunday(now);

  if (!review) {
    return (
      <div>
        <CardLabel variant="review">Weekly Review</CardLabel>
        <p className="text-[15px]" style={{ opacity: sunday ? 1 : 0.4 }}>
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
      <CardLabel variant="review">Weekly Review</CardLabel>
      <div className="flex gap-6">
        <div>
          <p className="stat-number-sm">{review.energy_level}</p>
          <p className="text-[11px] opacity-40 mt-1">Energy</p>
        </div>
        <div>
          <p className="stat-number-sm">{review.confidence_level}</p>
          <p className="text-[11px] opacity-40 mt-1">Confidence</p>
        </div>
        <div>
          <p className="stat-number-sm">{review.connection_level}</p>
          <p className="text-[11px] opacity-40 mt-1">Connection</p>
        </div>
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
    <div className="mb-5">
      <label className="text-[12px] opacity-45 block mb-2">{label}</label>
      <div className="flex gap-1.5">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            onClick={() => onChange(n)}
            className={`w-11 h-11 text-[14px] rounded-[10px] transition-all duration-150 ${
              value === n ? "bg-black/18 font-bold scale-105" : "bg-black/5"
            }`}
          >
            {n}
          </button>
        ))}
      </div>
    </div>
  );
}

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
          <div className="flex gap-6 mb-6">
            <div>
              <p className="stat-number-sm">{review.energy_level}</p>
              <p className="text-[12px] opacity-45 mt-1">Energy</p>
            </div>
            <div>
              <p className="stat-number-sm">{review.confidence_level}</p>
              <p className="text-[12px] opacity-45 mt-1">Confidence</p>
            </div>
            <div>
              <p className="stat-number-sm">{review.connection_level}</p>
              <p className="text-[12px] opacity-45 mt-1">Connection</p>
            </div>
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
                <div key={key} className="mb-4">
                  <p className="text-[11px] opacity-40 mb-1 uppercase tracking-wider font-semibold">
                    {label}
                  </p>
                  <p className="text-[15px]">{review[key]}</p>
                </div>
              )
          )}

          <button
            onClick={() => setEditing(true)}
            className="mt-4 text-[12px] opacity-40 hover:opacity-70 transition-opacity"
          >
            Edit
          </button>
        </div>
      ) : (
        <div>
          <div className="flex gap-4 flex-wrap">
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

          <div className="space-y-4 mt-4">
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
                className="w-full px-4 py-3 text-[15px] min-h-[80px] resize-none"
              />
            ))}
          </div>

          <div className="flex gap-2 mt-5">
            <button
              onClick={save}
              className="py-3 px-6 text-[15px] font-medium rounded-[14px] bg-black/10 transition-colors hover:bg-black/15"
            >
              Save review
            </button>
            {review && (
              <button
                onClick={() => setEditing(false)}
                className="py-3 px-4 text-[14px] opacity-45"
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
