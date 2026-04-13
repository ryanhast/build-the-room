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
      <label className="text-xs text-dim block mb-2">{label}</label>
      <div className="flex gap-1">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            onClick={() => onChange(n)}
            className={`w-10 h-10 text-sm border transition-colors duration-150 ${
              value === n
                ? "bg-accent text-bg border-accent"
                : "border-border text-dim hover:text-text"
            }`}
          >
            {n}
          </button>
        ))}
      </div>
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
      <h2 className="font-serif text-2xl mb-6">Weekly Review</h2>

      {showSundayBanner && (
        <div className="bg-accent-bg border border-accent p-4 mb-6">
          <p className="text-sm text-accent">Time for your weekly review.</p>
        </div>
      )}

      {!isFormMode && review ? (
        <div>
          <div className="flex gap-6 mb-6">
            <div>
              <span className="text-xs text-dim block">Energy</span>
              <span className="text-lg text-text">{review.energy_level}</span>
            </div>
            <div>
              <span className="text-xs text-dim block">Confidence</span>
              <span className="text-lg text-text">
                {review.confidence_level}
              </span>
            </div>
            <div>
              <span className="text-xs text-dim block">Connection</span>
              <span className="text-lg text-text">
                {review.connection_level}
              </span>
            </div>
          </div>

          {review.what_moved && (
            <div className="mb-4">
              <p className="text-xs text-dim mb-1">What moved</p>
              <p className="text-sm text-text">{review.what_moved}</p>
            </div>
          )}
          {review.what_avoided && (
            <div className="mb-4">
              <p className="text-xs text-dim mb-1">What I avoided</p>
              <p className="text-sm text-text">{review.what_avoided}</p>
            </div>
          )}
          {review.honest_reason && (
            <div className="mb-4">
              <p className="text-xs text-dim mb-1">Honest reason</p>
              <p className="text-sm text-text">{review.honest_reason}</p>
            </div>
          )}
          {review.whats_next && (
            <div className="mb-4">
              <p className="text-xs text-dim mb-1">What is next</p>
              <p className="text-sm text-text">{review.whats_next}</p>
            </div>
          )}

          <button
            onClick={() => setEditing(true)}
            className="mt-4 text-xs text-dim transition-colors duration-150 hover:text-accent"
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

          <div className="space-y-4 mt-6">
            <div>
              <label className="text-xs text-dim block mb-1">What moved</label>
              <textarea
                value={form.what_moved}
                onChange={(e) =>
                  setForm((f) => ({ ...f, what_moved: e.target.value }))
                }
                className="w-full px-4 py-3 text-sm min-h-[80px] resize-none"
                placeholder="What actually moved forward this week?"
              />
            </div>
            <div>
              <label className="text-xs text-dim block mb-1">
                What I avoided
              </label>
              <textarea
                value={form.what_avoided}
                onChange={(e) =>
                  setForm((f) => ({ ...f, what_avoided: e.target.value }))
                }
                className="w-full px-4 py-3 text-sm min-h-[80px] resize-none"
                placeholder="What did you avoid or procrastinate on?"
              />
            </div>
            <div>
              <label className="text-xs text-dim block mb-1">
                Honest reason
              </label>
              <textarea
                value={form.honest_reason}
                onChange={(e) =>
                  setForm((f) => ({ ...f, honest_reason: e.target.value }))
                }
                className="w-full px-4 py-3 text-sm min-h-[80px] resize-none"
                placeholder="Why did you avoid it? Be honest."
              />
            </div>
            <div>
              <label className="text-xs text-dim block mb-1">
                What is next
              </label>
              <textarea
                value={form.whats_next}
                onChange={(e) =>
                  setForm((f) => ({ ...f, whats_next: e.target.value }))
                }
                className="w-full px-4 py-3 text-sm min-h-[80px] resize-none"
                placeholder="What will you do next week?"
              />
            </div>
          </div>

          <div className="flex gap-2 mt-6">
            <button
              onClick={save}
              className="bg-accent text-bg px-4 py-3 text-sm font-medium transition-opacity duration-150 hover:opacity-80"
            >
              Save review
            </button>
            {review && (
              <button
                onClick={() => setEditing(false)}
                className="text-dim px-4 py-3 text-sm transition-colors duration-150 hover:text-text"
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
