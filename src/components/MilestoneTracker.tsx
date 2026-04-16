"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { createClient } from "@/lib/supabase";
import { formatDateHuman } from "@/lib/dates";
import { COLORS, RAMP } from "@/lib/type-scale";
import EditorialLabel from "./editorial/EditorialLabel";
import type { Milestone, MilestoneStatus } from "@/lib/types";

const STATUS_LABELS: Record<MilestoneStatus, string> = {
  not_started: "Not started",
  in_progress: "In progress",
  blocked: "Blocked",
  completed: "Completed",
};

const STATUS_ORDER: MilestoneStatus[] = ["not_started", "in_progress", "blocked", "completed"];

function StatusDot({ status }: { status: MilestoneStatus }) {
  const base = {
    display: "inline-block",
    width: 10,
    height: 10,
    flexShrink: 0,
    borderRadius: "50%",
  } as const;

  if (status === "not_started") {
    return <span aria-hidden style={{ ...base, border: `1.5px solid ${COLORS.blue}`, background: "transparent" }} />;
  }
  if (status === "in_progress") {
    return <span aria-hidden style={{ ...base, background: COLORS.blue }} />;
  }
  if (status === "blocked") {
    return <span aria-hidden style={{ ...base, background: COLORS.blue, opacity: 0.4 }} />;
  }
  return <span aria-hidden style={{ ...base, background: COLORS.blue }} />;
}

export function MilestoneCard({ milestones }: { milestones: Milestone[] }) {
  const blocked = milestones.filter((m) => m.status === "blocked");
  const completedCount = milestones.filter((m) => m.status === "completed").length;
  const nextUpcoming = milestones.find(
    (m) => m.status === "not_started" || m.status === "in_progress"
  );

  return (
    <div>
      <EditorialLabel>Milestones</EditorialLabel>
      {milestones.length === 0 ? (
        <>
          <p style={{ fontSize: RAMP.xl, fontWeight: 700, lineHeight: 1, letterSpacing: "-0.02em", margin: "6px 0 4px" }}>
            0
          </p>
          <p style={{ fontSize: RAMP.xs, color: COLORS.blue, opacity: 0.6, margin: 0 }}>
            add milestones
          </p>
        </>
      ) : nextUpcoming ? (
        <>
          <p
            style={{
              fontSize: RAMP.md,
              fontWeight: 500,
              lineHeight: 1.25,
              margin: "8px 0 8px",
              display: "-webkit-box",
              WebkitLineClamp: 2,
              WebkitBoxOrient: "vertical",
              overflow: "hidden",
            }}
          >
            {nextUpcoming.name}
          </p>
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <StatusDot status={nextUpcoming.status} />
            <span style={{ fontSize: RAMP.xs, color: COLORS.blue }}>
              {STATUS_LABELS[nextUpcoming.status]}
            </span>
            {nextUpcoming.target_date && (
              <span style={{ fontSize: RAMP.xs, color: COLORS.blue, opacity: 0.65 }}>
                · {formatDateHuman(nextUpcoming.target_date)}
              </span>
            )}
          </div>
          <p style={{ fontSize: RAMP.xs, color: COLORS.blue, opacity: 0.55, margin: "10px 0 0", fontVariantNumeric: "tabular-nums" }}>
            {completedCount}/{milestones.length} complete
            {blocked.length > 0 && ` · ${blocked.length} blocked`}
          </p>
        </>
      ) : (
        <>
          <p style={{ fontSize: RAMP.xl, fontWeight: 700, lineHeight: 1, letterSpacing: "-0.02em", margin: "6px 0 4px", fontVariantNumeric: "tabular-nums" }}>
            {completedCount}
          </p>
          <p style={{ fontSize: RAMP.xs, color: COLORS.blue, opacity: 0.6, margin: 0 }}>
            all milestones complete
          </p>
        </>
      )}
    </div>
  );
}

const pillButton = (active: boolean): React.CSSProperties => ({
  padding: "4px 10px",
  border: `1px solid ${COLORS.blue}`,
  background: active ? COLORS.blue : "transparent",
  color: active ? COLORS.bg : COLORS.blue,
  fontSize: RAMP.xs,
  fontWeight: 500,
  cursor: "pointer",
  borderRadius: 0,
});

const inputStyle: React.CSSProperties = {
  width: "100%",
  padding: "10px 12px",
  fontSize: RAMP.sm,
  lineHeight: 1.3,
};

export function MilestoneDetail({
  userId,
  goalId,
}: {
  userId: string;
  goalId: string;
}) {
  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    name: "",
    target_date: "",
    status: "not_started" as MilestoneStatus,
  });
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState({ name: "", target_date: "" });
  const [blockedNoteFor, setBlockedNoteFor] = useState<string | null>(null);
  const [blockedNoteText, setBlockedNoteText] = useState("");
  const supabase = createClient();

  useEffect(() => {
    supabase
      .from("milestones")
      .select("*")
      .eq("user_id", userId)
      .eq("goal_id", goalId)
      .order("sort_order")
      .order("target_date")
      .then(({ data }: any) => {
        if (data) setMilestones(data);
      });
  }, [supabase, userId, goalId]);

  async function addMilestone() {
    const name = form.name.trim();
    if (!name) return;
    const optimistic: Milestone = {
      id: crypto.randomUUID(),
      user_id: userId,
      goal_id: goalId,
      name,
      target_date: form.target_date || null,
      actual_date: null,
      status: form.status,
      blocked_note: null,
      completed: form.status === "completed",
      sort_order: milestones.length,
      notes: null,
      created_at: new Date().toISOString(),
    };
    setMilestones((prev) => [...prev, optimistic]);
    setForm({ name: "", target_date: "", status: "not_started" });
    setShowForm(false);

    const { error } = await supabase.from("milestones").insert({
      user_id: userId,
      goal_id: goalId,
      name,
      target_date: form.target_date || null,
      status: form.status,
      completed: form.status === "completed",
      sort_order: milestones.length,
    });
    if (error) setMilestones((prev) => prev.filter((m) => m.id !== optimistic.id));
  }

  async function updateStatus(milestone: Milestone, newStatus: MilestoneStatus, blockedNote?: string) {
    const updates: Record<string, unknown> = {
      status: newStatus,
      completed: newStatus === "completed",
      completed_at: newStatus === "completed" ? new Date().toISOString() : null,
      actual_date:
        newStatus === "completed"
          ? new Date().toISOString().slice(0, 10)
          : milestone.actual_date,
    };
    if (newStatus === "blocked") {
      updates.blocked_note = blockedNote || milestone.blocked_note || null;
    } else {
      updates.blocked_note = null;
    }

    setMilestones((prev) =>
      prev.map((m) => (m.id === milestone.id ? ({ ...m, ...updates } as Milestone) : m))
    );

    await supabase.from("milestones").update(updates).eq("id", milestone.id);
  }

  function handleStatusClick(milestone: Milestone, newStatus: MilestoneStatus) {
    if (newStatus === "blocked") {
      setBlockedNoteFor(milestone.id);
      setBlockedNoteText(milestone.blocked_note || "");
    } else {
      updateStatus(milestone, newStatus);
    }
  }

  async function confirmBlockedNote(milestone: Milestone) {
    await updateStatus(milestone, "blocked", blockedNoteText);
    setBlockedNoteFor(null);
    setBlockedNoteText("");
  }

  async function saveEdit(id: string) {
    const updates = {
      name: editForm.name.trim() || undefined,
      target_date: editForm.target_date || null,
    };
    if (!updates.name) return;

    setMilestones((prev) =>
      prev.map((m) => (m.id === id ? { ...m, ...updates, name: updates.name! } : m))
    );
    setEditingId(null);
    await supabase
      .from("milestones")
      .update({ name: updates.name, target_date: updates.target_date })
      .eq("id", id);
  }

  async function deleteMilestone(id: string) {
    setMilestones((prev) => prev.filter((m) => m.id !== id));
    await supabase.from("milestones").delete().eq("id", id);
  }

  return (
    <div>
      {!showForm && (
        <button
          onClick={() => setShowForm(true)}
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
          + Add milestone
        </button>
      )}

      {showForm && (
        <div
          style={{
            marginBottom: 24,
            padding: 16,
            border: `1px solid ${COLORS.blue}`,
          }}
        >
          <input
            value={form.name}
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            placeholder="Milestone name"
            style={{ ...inputStyle, marginBottom: 8 }}
            autoFocus
          />
          <input
            type="date"
            value={form.target_date}
            onChange={(e) => setForm((f) => ({ ...f, target_date: e.target.value }))}
            style={{ ...inputStyle, marginBottom: 12 }}
          />
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 12 }}>
            {STATUS_ORDER.map((s) => (
              <button
                key={s}
                onClick={() => setForm((f) => ({ ...f, status: s }))}
                style={pillButton(form.status === s)}
              >
                {STATUS_LABELS[s]}
              </button>
            ))}
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <button
              onClick={addMilestone}
              disabled={!form.name.trim()}
              style={{
                padding: "8px 16px",
                fontSize: RAMP.xs,
                fontWeight: 700,
                background: COLORS.blue,
                color: COLORS.bg,
                border: "none",
                cursor: "pointer",
                opacity: !form.name.trim() ? 0.3 : 1,
              }}
            >
              Save
            </button>
            <button
              onClick={() => {
                setShowForm(false);
                setForm({ name: "", target_date: "", status: "not_started" });
              }}
              style={{
                padding: "8px 16px",
                fontSize: RAMP.xs,
                fontWeight: 500,
                background: "transparent",
                color: COLORS.blue,
                border: `1px solid ${COLORS.blue}`,
                cursor: "pointer",
              }}
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      <div>
        {milestones.map((m, i) => {
          const isPast = m.target_date
            ? new Date(m.target_date) < new Date() && m.status !== "completed"
            : false;
          const isEditing = editingId === m.id;
          const isCompleted = m.status === "completed";

          return (
            <motion.div
              key={m.id}
              animate={isCompleted ? { scale: [1, 1.02, 1] } : {}}
              transition={{ duration: 0.2 }}
              style={{
                padding: "18px 0",
                borderBottom: i === milestones.length - 1 ? "none" : `1px solid ${COLORS.blue}`,
                opacity: isCompleted ? 0.5 : 1,
              }}
            >
              <div style={{ display: "flex", alignItems: "flex-start", gap: 12 }}>
                <span style={{ paddingTop: 6 }}>
                  <StatusDot status={m.status} />
                </span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  {isEditing ? (
                    <div>
                      <input
                        value={editForm.name}
                        onChange={(e) => setEditForm((f) => ({ ...f, name: e.target.value }))}
                        style={{ ...inputStyle, marginBottom: 8 }}
                        autoFocus
                      />
                      <input
                        type="date"
                        value={editForm.target_date}
                        onChange={(e) => setEditForm((f) => ({ ...f, target_date: e.target.value }))}
                        style={{ ...inputStyle, marginBottom: 8 }}
                      />
                      <div style={{ display: "flex", gap: 8 }}>
                        <button
                          onClick={() => saveEdit(m.id)}
                          style={{
                            padding: "6px 14px",
                            fontSize: RAMP.xs,
                            fontWeight: 700,
                            background: COLORS.blue,
                            color: COLORS.bg,
                            border: "none",
                            cursor: "pointer",
                          }}
                        >
                          Save
                        </button>
                        <button
                          onClick={() => setEditingId(null)}
                          style={pillButton(false)}
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <p
                        style={{
                          fontSize: RAMP.sm,
                          fontWeight: 500,
                          margin: 0,
                          textDecoration: isCompleted ? "line-through" : "none",
                          lineHeight: 1.35,
                        }}
                      >
                        {m.name}
                      </p>
                      <p style={{ fontSize: RAMP.xs, opacity: 0.55, margin: "4px 0 0", fontVariantNumeric: "tabular-nums" }}>
                        {m.target_date ? formatDateHuman(m.target_date) : "No date"}
                        {isPast && " (overdue)"}
                      </p>
                      {m.status === "blocked" && blockedNoteFor !== m.id && m.blocked_note && (
                        <p
                          style={{
                            fontSize: RAMP.xs,
                            margin: "10px 0 0",
                            padding: "8px 10px",
                            border: `1px solid ${COLORS.blue}`,
                            opacity: 0.85,
                          }}
                        >
                          <span style={{ opacity: 0.6 }}>Blocked:</span> {m.blocked_note}
                        </p>
                      )}
                      {blockedNoteFor === m.id && (
                        <div style={{ marginTop: 10 }}>
                          <textarea
                            value={blockedNoteText}
                            onChange={(e) => setBlockedNoteText(e.target.value)}
                            placeholder="Why is this blocked?"
                            style={{
                              ...inputStyle,
                              minHeight: 60,
                              resize: "none",
                            }}
                            autoFocus
                          />
                          <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
                            <button
                              onClick={() => confirmBlockedNote(m)}
                              style={{
                                padding: "6px 14px",
                                fontSize: RAMP.xs,
                                fontWeight: 700,
                                background: COLORS.blue,
                                color: COLORS.bg,
                                border: "none",
                                cursor: "pointer",
                              }}
                            >
                              Save
                            </button>
                            <button
                              onClick={() => {
                                setBlockedNoteFor(null);
                                setBlockedNoteText("");
                              }}
                              style={pillButton(false)}
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </div>
                {!isEditing && (
                  <div style={{ display: "flex", gap: 2, flexShrink: 0 }}>
                    <button
                      onClick={() => {
                        setEditingId(m.id);
                        setEditForm({ name: m.name, target_date: m.target_date || "" });
                      }}
                      aria-label="Edit"
                      style={{
                        width: 28,
                        height: 28,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontSize: RAMP.xs,
                        background: "transparent",
                        color: COLORS.blue,
                        border: "none",
                        cursor: "pointer",
                        opacity: 0.45,
                      }}
                      className="hover:opacity-100 transition-opacity"
                    >
                      ✎
                    </button>
                    <button
                      onClick={() => deleteMilestone(m.id)}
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
                      }}
                      className="hover:opacity-100 transition-opacity"
                    >
                      ×
                    </button>
                  </div>
                )}
              </div>

              {!isEditing && blockedNoteFor !== m.id && (
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 12, marginLeft: 22 }}>
                  {STATUS_ORDER.filter((s) => s !== m.status).map((s) => (
                    <button
                      key={s}
                      onClick={() => handleStatusClick(m, s)}
                      style={pillButton(false)}
                    >
                      → {STATUS_LABELS[s]}
                    </button>
                  ))}
                </div>
              )}
            </motion.div>
          );
        })}
      </div>

      {milestones.length === 0 && !showForm && (
        <p style={{ fontSize: RAMP.sm, opacity: 0.5, textAlign: "center", marginTop: 20 }}>
          No milestones yet. Add your first one.
        </p>
      )}
    </div>
  );
}
