"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase";
import { daysUntil, formatDateHuman } from "@/lib/dates";
import { COLORS, RAMP } from "@/lib/type-scale";
import EditorialLabel from "./editorial/EditorialLabel";
import type { Goal } from "@/lib/types";

const inputStyle: React.CSSProperties = {
  width: "100%",
  padding: "10px 12px",
  fontSize: RAMP.sm,
  lineHeight: 1.3,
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

const primaryButton: React.CSSProperties = {
  padding: "10px 18px",
  fontSize: RAMP.sm,
  fontWeight: 700,
  background: COLORS.blue,
  color: COLORS.bg,
  border: "none",
  cursor: "pointer",
};

export function GoalCardSummary({ goal }: { goal: Goal }) {
  const days = goal.deadline ? Math.max(0, daysUntil(goal.deadline)) : null;
  return (
    <div>
      <EditorialLabel>Goal</EditorialLabel>
      <h3
        style={{
          fontSize: RAMP.lg,
          fontWeight: 700,
          lineHeight: 1.1,
          letterSpacing: "-0.01em",
          color: COLORS.blue,
          margin: "8px 0 10px",
        }}
      >
        {goal.title}
      </h3>
      {goal.measurement && (
        <p
          style={{
            fontSize: RAMP.sm,
            lineHeight: 1.45,
            opacity: 0.7,
            margin: "0 0 12px",
            display: "-webkit-box",
            WebkitLineClamp: 3,
            WebkitBoxOrient: "vertical",
            overflow: "hidden",
          }}
        >
          {goal.measurement}
        </p>
      )}
      {days !== null && (
        <p style={{ fontSize: RAMP.xs, opacity: 0.55, margin: 0, fontVariantNumeric: "tabular-nums" }}>
          {days} days left
        </p>
      )}
    </div>
  );
}

export function GoalCardDetail({
  userId,
  goal,
  onGoalUpdated,
  onArchive,
}: {
  userId: string;
  goal: Goal;
  onGoalUpdated?: (goal: Goal) => void;
  onArchive?: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({
    title: goal.title,
    short_name: goal.short_name || "",
    measurement: goal.measurement || "",
    deadline: goal.deadline || "",
    enabled_cards: goal.enabled_cards || [],
  });
  const [stats, setStats] = useState({
    proofsCount: 0,
    fearsLogged: 0,
    fearsSurvived: 0,
    followUpsDone: 0,
  });
  const [confirmArchive, setConfirmArchive] = useState(false);
  const supabase = createClient();
  const days = goal.deadline ? Math.max(0, daysUntil(goal.deadline)) : null;

  useEffect(() => {
    Promise.all([
      supabase
        .from("daily_proofs")
        .select("id", { count: "exact", head: true })
        .eq("user_id", userId)
        .eq("goal_id", goal.id),
      supabase
        .from("fear_log")
        .select("survived")
        .eq("user_id", userId)
        .eq("goal_id", goal.id),
      supabase
        .from("follow_ups")
        .select("id", { count: "exact", head: true })
        .eq("user_id", userId)
        .eq("goal_id", goal.id)
        .eq("completed", true),
    ]).then(([proofsRes, fearsRes, followUpsRes]: any[]) => {
      const fears: any[] = fearsRes.data || [];
      setStats({
        proofsCount: proofsRes.count || 0,
        fearsLogged: fears.length,
        fearsSurvived: fears.filter((f: any) => f.survived).length,
        followUpsDone: followUpsRes.count || 0,
      });
    });
  }, [supabase, userId, goal.id]);

  function toggleCard(id: string) {
    setForm((f) => ({
      ...f,
      enabled_cards: f.enabled_cards.includes(id as any)
        ? f.enabled_cards.filter((c) => c !== id)
        : [...f.enabled_cards, id as any],
    }));
  }

  async function save() {
    const { data, error } = await supabase
      .from("goals")
      .update({
        title: form.title,
        short_name: form.short_name || null,
        measurement: form.measurement || null,
        deadline: form.deadline || null,
        enabled_cards: form.enabled_cards,
      })
      .eq("id", goal.id)
      .select()
      .single();
    if (!error && data) {
      setEditing(false);
      onGoalUpdated?.(data);
    }
  }

  async function archiveGoal() {
    await supabase
      .from("goals")
      .update({ active: false, archived_at: new Date().toISOString() })
      .eq("id", goal.id);
    onArchive?.();
  }

  if (editing) {
    return (
      <div>
        <div style={{ marginBottom: 16 }}>
          <EditorialLabel>Goal title</EditorialLabel>
          <textarea
            value={form.title}
            onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
            style={{ ...inputStyle, minHeight: 80, resize: "none", marginTop: 8 }}
          />
        </div>
        <div style={{ marginBottom: 16 }}>
          <EditorialLabel>Tab name</EditorialLabel>
          <input
            value={form.short_name}
            onChange={(e) => setForm((f) => ({ ...f, short_name: e.target.value }))}
            placeholder="Short name for tab (e.g. Career)"
            style={{ ...inputStyle, marginTop: 8 }}
            maxLength={20}
          />
        </div>
        <div style={{ marginBottom: 16 }}>
          <EditorialLabel>Measurement</EditorialLabel>
          <textarea
            value={form.measurement}
            onChange={(e) => setForm((f) => ({ ...f, measurement: e.target.value }))}
            style={{ ...inputStyle, minHeight: 120, resize: "none", marginTop: 8 }}
          />
        </div>
        <div style={{ marginBottom: 20 }}>
          <EditorialLabel>Deadline</EditorialLabel>
          <input
            type="date"
            value={form.deadline}
            onChange={(e) => setForm((f) => ({ ...f, deadline: e.target.value }))}
            style={{ ...inputStyle, marginTop: 8 }}
          />
        </div>
        <div style={{ marginBottom: 24 }}>
          <EditorialLabel>Enabled cards</EditorialLabel>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 10 }}>
            {["daily_proof", "tasks", "fear_log", "networking", "jobs", "events", "milestones"].map((card) => {
              const labels: Record<string, string> = {
                daily_proof: "Daily Proof", tasks: "Tasks", fear_log: "Fear Log",
                networking: "Network", jobs: "Jobs", events: "Events", milestones: "Milestones",
              };
              const isOn = form.enabled_cards.includes(card as any);
              return (
                <button key={card} onClick={() => toggleCard(card)} style={pillButton(isOn)}>
                  {labels[card]}
                </button>
              );
            })}
          </div>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <button onClick={save} style={primaryButton}>Save</button>
          <button
            onClick={() => {
              setEditing(false);
              setForm({
                title: goal.title,
                short_name: goal.short_name || "",
                measurement: goal.measurement || "",
                deadline: goal.deadline || "",
                enabled_cards: goal.enabled_cards || [],
              });
            }}
            style={pillButton(false)}
          >
            Cancel
          </button>
        </div>
      </div>
    );
  }

  return (
    <div>
      {/* Edit action */}
      <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 16 }}>
        <button
          onClick={() => setEditing(true)}
          aria-label="Edit goal"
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

      <h3
        style={{
          fontSize: RAMP.xl,
          fontWeight: 700,
          lineHeight: 1.05,
          letterSpacing: "-0.02em",
          color: COLORS.blue,
          margin: "0 0 16px",
        }}
      >
        {goal.title}
      </h3>

      {goal.measurement && (
        <p
          style={{
            fontSize: RAMP.md,
            lineHeight: 1.45,
            opacity: 0.75,
            margin: "0 0 24px",
          }}
        >
          {goal.measurement}
        </p>
      )}

      {days !== null && (
        <div
          style={{
            display: "flex",
            alignItems: "baseline",
            gap: 12,
            marginBottom: 24,
          }}
        >
          <span
            style={{
              fontSize: RAMP["2xl"],
              fontWeight: 700,
              lineHeight: 1,
              letterSpacing: "-0.02em",
              fontVariantNumeric: "tabular-nums",
            }}
          >
            {days}
          </span>
          <span style={{ fontSize: RAMP.sm, opacity: 0.55 }}>
            days left{goal.deadline ? ` (due ${formatDateHuman(goal.deadline)})` : ""}
          </span>
        </div>
      )}

      {/* Stats grid — single blue rule above and below the whole block */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(2, 1fr)",
          columnGap: 24,
          padding: "16px 0",
          marginBottom: 32,
          borderTop: `1px solid ${COLORS.blue}`,
          borderBottom: `1px solid ${COLORS.blue}`,
        }}
      >
        {[
          { label: "proofs logged", value: stats.proofsCount },
          { label: `fears (${stats.fearsSurvived} survived)`, value: stats.fearsLogged },
          { label: "follow-ups done", value: stats.followUpsDone },
        ].map((s) => (
          <div key={s.label} style={{ padding: "4px 0" }}>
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
              {s.value}
            </p>
            <p style={{ fontSize: RAMP.xs, opacity: 0.55, margin: "6px 0 0" }}>{s.label}</p>
          </div>
        ))}
      </div>

      {/* Archive */}
      <div style={{ paddingTop: 20, borderTop: `1px solid rgba(0,55,255,0.3)` }}>
        {confirmArchive ? (
          <div>
            <p style={{ fontSize: RAMP.xs, opacity: 0.75, margin: "0 0 12px" }}>
              Archive this goal? It will be hidden from the dashboard but all data is preserved.
            </p>
            <div style={{ display: "flex", gap: 8 }}>
              <button
                onClick={archiveGoal}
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
                Yes, archive
              </button>
              <button onClick={() => setConfirmArchive(false)} style={pillButton(false)}>
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <button
            onClick={() => setConfirmArchive(true)}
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
            Archive this goal
          </button>
        )}
      </div>
    </div>
  );
}
