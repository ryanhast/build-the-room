"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { createClient } from "@/lib/supabase";
import { formatDateHuman } from "@/lib/dates";
import type { Milestone, MilestoneStatus } from "@/lib/types";
import { CardLabel } from "./BentoCard";

const STATUS_LABELS: Record<MilestoneStatus, string> = {
  not_started: "Not started",
  in_progress: "In progress",
  blocked: "Blocked",
  completed: "Completed",
};

const STATUS_COLORS: Record<MilestoneStatus, string> = {
  not_started: "rgba(0,0,0,0.35)",
  in_progress: "#FFE500",
  blocked: "#E85D3A",
  completed: "#4CAF50",
};

const STATUS_ORDER: MilestoneStatus[] = ["not_started", "in_progress", "blocked", "completed"];

export function MilestoneCard({ milestones }: { milestones: Milestone[] }) {
  const inProgress = milestones.filter((m) => m.status === "in_progress");
  const blocked = milestones.filter((m) => m.status === "blocked");
  const completedCount = milestones.filter((m) => m.status === "completed").length;
  const nextUpcoming = milestones.find(
    (m) => m.status === "not_started" || m.status === "in_progress"
  );

  return (
    <div>
      <CardLabel variant="job">Milestones</CardLabel>
      {milestones.length === 0 ? (
        <>
          <p className="stat-number-sm">0</p>
          <p className="card-subtitle">add milestones</p>
        </>
      ) : nextUpcoming ? (
        <>
          <p className="text-[16px] font-medium mb-1 line-clamp-2">{nextUpcoming.name}</p>
          <div className="flex items-center gap-1.5 mt-1">
            <span
              className="w-2 h-2 rounded-full"
              style={{ backgroundColor: STATUS_COLORS[nextUpcoming.status] }}
            />
            <span className="text-[12px] opacity-50">{STATUS_LABELS[nextUpcoming.status]}</span>
            {nextUpcoming.target_date && (
              <span className="text-[12px] opacity-40">
                · {formatDateHuman(nextUpcoming.target_date)}
              </span>
            )}
          </div>
          <p className="text-[11px] opacity-30 mt-2">
            {completedCount}/{milestones.length} complete
            {blocked.length > 0 && ` · ${blocked.length} blocked`}
          </p>
        </>
      ) : (
        <>
          <p className="stat-number-sm">{completedCount}</p>
          <p className="card-subtitle">all milestones complete</p>
        </>
      )}
    </div>
  );
}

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
          className="w-full py-3 mb-4 text-[14px] font-medium rounded-[14px] bg-black/15 hover:bg-black/22 transition-colors"
        >
          + Add milestone
        </button>
      )}

      {showForm && (
        <div className="mb-5 p-4 rounded-[14px] bg-black/5">
          <input
            value={form.name}
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            placeholder="Milestone name"
            className="w-full px-3 py-2.5 text-[15px] mb-2"
            autoFocus
          />
          <input
            type="date"
            value={form.target_date}
            onChange={(e) => setForm((f) => ({ ...f, target_date: e.target.value }))}
            className="w-full px-3 py-2.5 text-[14px] mb-2"
          />
          <div className="flex gap-1.5 flex-wrap mb-3">
            {STATUS_ORDER.map((s) => (
              <button
                key={s}
                onClick={() => setForm((f) => ({ ...f, status: s }))}
                className={`label-pill cursor-pointer ${form.status === s ? "bg-black/15" : "bg-black/5"}`}
              >
                {STATUS_LABELS[s]}
              </button>
            ))}
          </div>
          <div className="flex gap-2">
            <button
              onClick={addMilestone}
              disabled={!form.name.trim()}
              className="label-pill bg-black/22 cursor-pointer disabled:opacity-30 font-semibold"
            >
              Save
            </button>
            <button
              onClick={() => {
                setShowForm(false);
                setForm({ name: "", target_date: "", status: "not_started" });
              }}
              className="label-pill bg-black/5 cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      <div className="space-y-2">
        {milestones.map((m) => {
          const isPast = m.target_date
            ? new Date(m.target_date) < new Date() && m.status !== "completed"
            : false;
          const isEditing = editingId === m.id;

          return (
            <motion.div
              key={m.id}
              animate={m.status === "completed" ? { scale: [1, 1.02, 1] } : {}}
              transition={{ duration: 0.2 }}
              className={`p-4 rounded-[14px] ${
                m.status === "completed"
                  ? "bg-black/3 opacity-60"
                  : m.status === "blocked"
                    ? "bg-black/8"
                    : isPast
                      ? "bg-black/8"
                      : "bg-black/5"
              }`}
            >
              <div className="flex items-start gap-3">
                <span
                  className="w-3 h-3 rounded-full flex-shrink-0 mt-1.5"
                  style={{ backgroundColor: STATUS_COLORS[m.status] }}
                />
                <div className="flex-1 min-w-0">
                  {isEditing ? (
                    <div>
                      <input
                        value={editForm.name}
                        onChange={(e) => setEditForm((f) => ({ ...f, name: e.target.value }))}
                        className="w-full px-3 py-2 text-[15px] mb-2"
                        autoFocus
                      />
                      <input
                        type="date"
                        value={editForm.target_date}
                        onChange={(e) => setEditForm((f) => ({ ...f, target_date: e.target.value }))}
                        className="w-full px-3 py-2 text-[14px] mb-2"
                      />
                      <div className="flex gap-2">
                        <button
                          onClick={() => saveEdit(m.id)}
                          className="label-pill bg-black/22 cursor-pointer"
                        >
                          Save
                        </button>
                        <button
                          onClick={() => setEditingId(null)}
                          className="label-pill bg-black/5 cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <p
                        className={`text-[15px] font-medium ${m.status === "completed" ? "line-through" : ""}`}
                      >
                        {m.name}
                      </p>
                      <p className="text-[12px] opacity-40 mt-0.5">
                        {m.target_date ? formatDateHuman(m.target_date) : "No date"}
                        {isPast && " (overdue)"}
                      </p>
                      {m.status === "blocked" && blockedNoteFor !== m.id && m.blocked_note && (
                        <p className="text-[13px] mt-2 p-2 rounded-[8px] bg-[#E85D3A]/15 opacity-85">
                          <span className="opacity-60">Blocked:</span> {m.blocked_note}
                        </p>
                      )}
                      {blockedNoteFor === m.id && (
                        <div className="mt-2">
                          <textarea
                            value={blockedNoteText}
                            onChange={(e) => setBlockedNoteText(e.target.value)}
                            placeholder="Why is this blocked?"
                            className="w-full px-3 py-2 text-[13px] min-h-[60px] resize-none"
                            autoFocus
                          />
                          <div className="flex gap-2 mt-2">
                            <button
                              onClick={() => confirmBlockedNote(m)}
                              className="label-pill bg-black/22 cursor-pointer"
                            >
                              Save
                            </button>
                            <button
                              onClick={() => {
                                setBlockedNoteFor(null);
                                setBlockedNoteText("");
                              }}
                              className="label-pill bg-black/5 cursor-pointer"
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
                  <div className="flex gap-1 flex-shrink-0">
                    <button
                      onClick={() => {
                        setEditingId(m.id);
                        setEditForm({ name: m.name, target_date: m.target_date || "" });
                      }}
                      className="w-8 h-8 flex items-center justify-center text-[12px] opacity-25 hover:opacity-60 transition-opacity rounded-[8px] hover:bg-black/8"
                      aria-label="Edit"
                    >
                      ✎
                    </button>
                    <button
                      onClick={() => deleteMilestone(m.id)}
                      className="w-8 h-8 flex items-center justify-center text-[16px] opacity-20 hover:opacity-50 rounded-[8px] hover:bg-black/8"
                    >
                      x
                    </button>
                  </div>
                )}
              </div>

              {!isEditing && blockedNoteFor !== m.id && (
                <div className="flex gap-1.5 flex-wrap mt-3 ml-6">
                  {STATUS_ORDER.filter((s) => s !== m.status).map((s) => (
                    <button
                      key={s}
                      onClick={() => handleStatusClick(m, s)}
                      className="label-pill bg-black/15 cursor-pointer hover:bg-black/22 transition-colors text-[10px]"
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
        <p className="text-[14px] opacity-35 text-center mt-4">
          No milestones yet. Add your first one.
        </p>
      )}
    </div>
  );
}
