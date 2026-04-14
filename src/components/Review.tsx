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

export function ReviewCard({ review }: { review: WeeklyReview | null }) {
  if (!review) {
    return (
      <div>
        <div className="label-pill bg-black/8 mb-3">Review</div>
        <p className="text-sm opacity-50">
          {isSunday(new Date())
            ? "Time for your weekly review"
            : "No review this week yet"}
        </p>
      </div>
    );
  }
  return (
    <div>
      <div className="label-pill bg-black/8 mb-3">Review</div>
      <div className="flex gap-4">
        <div>
          <p className="stat-number-sm">{review.energy_level}</p>
          <p className="text-[10px] opacity-50 mt-0.5">Energy</p>
        </div>
        <div>
          <p className="stat-number-sm">{review.confidence_level}</p>
          <p className="text-[10px] opacity-50 mt-0.5">Confidence</p>
        </div>
        <div>
          <p className="stat-number-sm">{review.connection_level}</p>
          <p className="text-[10px] opacity-50 mt-0.5">Connection</p>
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
    <div className="mb-4">
      <label className="text-xs opacity-50 block mb-2">{label}</label>
      <div className="flex gap-1">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            onClick={() => onChange(n)}
            className={`w-10 h-10 text-sm rounded-lg transition-colors duration-150 ${
              value === n ? "bg-black/20 font-bold" : "bg-black/5"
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
  onSaved,
}: {
  userId: string;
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
      .eq("week_year", weekYear)
      .eq("year", year)
      .maybeSingle()
      .then(({ data }) => {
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
  }, [supabase, userId, weekYear, year]);

  async function save() {
    const payload = {
      user_id: userId,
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

  const showSundayBanner = isSunday(now) && !review;
  const isFormMode = editing || !review;

  return (
    <div>
      {showSundayBanner && (
        <div className="p-4 rounded-xl bg-black/8 mb-4">
          <p className="text-sm font-medium">Time for your weekly review.</p>
        </div>
      )}

      {!isFormMode && review ? (
        <div>
          <div className="flex gap-6 mb-6">
            <div>
              <p className="stat-number-sm">{review.energy_level}</p>
              <p className="text-xs opacity-50 mt-1">Energy</p>
            </div>
            <div>
              <p className="stat-number-sm">{review.confidence_level}</p>
              <p className="text-xs opacity-50 mt-1">Confidence</p>
            </div>
            <div>
              <p className="stat-number-sm">{review.connection_level}</p>
              <p className="text-xs opacity-50 mt-1">Connection</p>
            </div>
          </div>

          {review.what_moved && (
            <div className="mb-3">
              <p className="text-xs opacity-50 mb-1">What moved</p>
              <p className="text-sm">{review.what_moved}</p>
            </div>
          )}
          {review.what_avoided && (
            <div className="mb-3">
              <p className="text-xs opacity-50 mb-1">What I avoided</p>
              <p className="text-sm">{review.what_avoided}</p>
            </div>
          )}
          {review.honest_reason && (
            <div className="mb-3">
              <p className="text-xs opacity-50 mb-1">Honest reason</p>
              <p className="text-sm">{review.honest_reason}</p>
            </div>
          )}
          {review.whats_next && (
            <div className="mb-3">
              <p className="text-xs opacity-50 mb-1">What is next</p>
              <p className="text-sm">{review.whats_next}</p>
            </div>
          )}

          <button
            onClick={() => setEditing(true)}
            className="mt-4 text-xs opacity-50 hover:opacity-80 transition-opacity"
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
                className="w-full px-4 py-3 text-sm min-h-[80px] resize-none"
              />
            ))}
          </div>

          <div className="flex gap-2 mt-4">
            <button
              onClick={save}
              className="py-3 px-6 text-sm font-medium rounded-xl bg-black/10 transition-colors hover:bg-black/15"
            >
              Save review
            </button>
            {review && (
              <button
                onClick={() => setEditing(false)}
                className="py-3 px-4 text-sm opacity-50"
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
  onSaved,
}: {
  userId: string;
  onSaved?: () => void;
}) {
  return <ReviewDetail userId={userId} onSaved={onSaved} />;
}
