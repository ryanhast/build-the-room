"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase";
import { formatDateISO, formatDateHuman } from "@/lib/dates";
import { getSetting } from "@/lib/card-settings";
import { COLORS, RAMP } from "@/lib/type-scale";
import EditorialLabel from "./editorial/EditorialLabel";
import type { Job, JobStatus, Goal } from "@/lib/types";
import AnimatedNumber from "./AnimatedNumber";

const STATUS_LABELS: Record<JobStatus, string> = {
  not_started: "Not Started",
  applied: "Applied",
  interviewing: "Interviewing",
  offer: "Offer",
  rejected: "Rejected",
  withdrawn: "Withdrawn",
};

const STATUS_ORDER: JobStatus[] = ["not_started", "applied", "interviewing", "offer", "rejected", "withdrawn"];
const ACTIVE_STATUSES: JobStatus[] = ["not_started", "applied", "interviewing", "offer"];

function getStatusDateLabel(job: Job): { label: string; date: string | null } {
  switch (job.status) {
    case "applied":
      return { label: "Applied", date: job.applied_date };
    case "interviewing": {
      const interviews = job.interview_dates || [];
      if (interviews.length === 0) return { label: "Interviewing since", date: job.applied_date };
      const latest = [...interviews].sort().reverse()[0];
      return {
        label: interviews.length > 1 ? `Interview ${interviews.length} of ${interviews.length}` : "Interview",
        date: latest,
      };
    }
    case "offer":
      return { label: "Offer", date: job.applied_date };
    case "rejected":
      return { label: "Rejected", date: job.rejected_date || job.applied_date };
    case "withdrawn":
      return { label: "Withdrawn", date: job.withdrawn_date || job.applied_date };
    case "not_started":
    default:
      return { label: "Not yet applied", date: null };
  }
}

function getSortDate(job: Job): string | null {
  if (job.status === "not_started") return null;
  if (job.rejected_date) return job.rejected_date;
  if (job.withdrawn_date) return job.withdrawn_date;
  const interviews = job.interview_dates || [];
  if (interviews.length > 0) {
    return [...interviews].sort().reverse()[0];
  }
  return job.applied_date;
}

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
  padding: "8px 16px",
  fontSize: RAMP.xs,
  fontWeight: 700,
  background: COLORS.blue,
  color: COLORS.bg,
  border: "none",
  cursor: "pointer",
};

// Status chip — semi-muted for terminal states, solid for active.
function statusChipStyle(status: JobStatus): React.CSSProperties {
  const terminal = status === "rejected" || status === "withdrawn";
  return {
    padding: "4px 10px",
    fontSize: RAMP.xs,
    fontWeight: 500,
    border: `1px solid ${COLORS.blue}`,
    background: terminal ? "transparent" : COLORS.blue,
    color: terminal ? COLORS.blue : COLORS.bg,
    opacity: terminal ? 0.6 : 1,
    borderRadius: 0,
    whiteSpace: "nowrap",
    flexShrink: 0,
  };
}

export function JobTrackerCard({ jobs, goal }: { jobs: Job[]; goal: Goal }) {
  const applied = jobs.filter((j) => j.status !== "not_started").length;
  const target = getSetting<number>(goal, "jobs", "target", 15);
  const counts = STATUS_ORDER.map((s) => jobs.filter((j) => j.status === s).length);

  return (
    <div>
      <EditorialLabel>Jobs</EditorialLabel>
      <div style={{ display: "flex", alignItems: "baseline", gap: 6, marginTop: 8, marginBottom: 10 }}>
        <AnimatedNumber value={applied} className="" style={summaryStat} />
        <span style={{ fontSize: RAMP.sm, opacity: 0.5, fontVariantNumeric: "tabular-nums" }}>
          of {target} applications
        </span>
      </div>
      <div
        style={{
          width: "100%",
          height: 2,
          background: `rgba(0,55,255,0.15)`,
          marginBottom: 10,
        }}
      >
        <div
          style={{
            width: `${Math.min(100, (applied / target) * 100)}%`,
            height: "100%",
            background: COLORS.blue,
            transition: "width 500ms",
          }}
        />
      </div>
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
        {STATUS_ORDER.map((s, i) =>
          counts[i] > 0 ? (
            <span
              key={s}
              style={{
                padding: "2px 8px",
                fontSize: RAMP.xs,
                border: `1px solid rgba(0,55,255,0.4)`,
                color: COLORS.blue,
                borderRadius: 0,
                fontVariantNumeric: "tabular-nums",
              }}
            >
              {counts[i]} {STATUS_LABELS[s]}
            </span>
          ) : null
        )}
      </div>
    </div>
  );
}

export function JobTrackerDetail({ userId, goalId }: { userId: string; goalId: string }) {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [filter, setFilter] = useState<JobStatus | "all">("all");
  const [showForm, setShowForm] = useState(false);
  const [editingJobId, setEditingJobId] = useState<string | null>(null);
  const [editingDateField, setEditingDateField] = useState<{ jobId: string; field: "applied_date" | "rejected_date" | "withdrawn_date" } | null>(null);
  const [editingInterview, setEditingInterview] = useState<{ jobId: string; index: number } | null>(null);
  const [form, setForm] = useState({
    company: "",
    role_title: "",
    url: "",
    notes: "",
    status: "not_started" as JobStatus,
    applied_date: "",
  });
  const [editForm, setEditForm] = useState({
    company: "",
    role_title: "",
    url: "",
    notes: "",
  });
  const supabase = createClient();

  useEffect(() => {
    loadJobs();
  }, [userId, goalId]);

  async function loadJobs() {
    const { data } = await supabase
      .from("jobs")
      .select("*")
      .eq("user_id", userId)
      .eq("goal_id", goalId)
      .order("applied_date", { ascending: false, nullsFirst: false })
      .order("created_at", { ascending: false });

    if (data) {
      const sorted = [...(data as Job[])].sort((a, b) => {
        const da = getSortDate(a);
        const db = getSortDate(b);
        if (!da && !db) return 0;
        if (!da) return 1;
        if (!db) return -1;
        return db.localeCompare(da);
      });
      setJobs(sorted);
    }
  }

  async function addJob() {
    if (!form.company.trim()) return;
    const today = formatDateISO(new Date());
    const appliedDate =
      form.status === "not_started" ? null : form.applied_date || today;

    const insertPayload: Record<string, unknown> = {
      user_id: userId,
      goal_id: goalId,
      company: form.company,
      role_title: form.role_title || null,
      status: form.status,
      applied_date: appliedDate,
      url: form.url || null,
      notes: form.notes || null,
    };

    if (form.status === "rejected") insertPayload.rejected_date = today;
    if (form.status === "withdrawn") insertPayload.withdrawn_date = today;
    if (form.status === "interviewing") insertPayload.interview_dates = [today];

    const optimistic: Job = {
      id: crypto.randomUUID(),
      user_id: userId,
      goal_id: goalId,
      company: form.company,
      role_title: form.role_title || null,
      status: form.status,
      applied_date: appliedDate,
      rejected_date: (insertPayload.rejected_date as string) || null,
      withdrawn_date: (insertPayload.withdrawn_date as string) || null,
      interview_dates: (insertPayload.interview_dates as string[]) || null,
      notes: form.notes || null,
      url: form.url || null,
      created_at: new Date().toISOString(),
    };
    setJobs((prev) => [optimistic, ...prev]);
    setForm({ company: "", role_title: "", url: "", notes: "", status: "not_started", applied_date: "" });
    setShowForm(false);

    const { error } = await supabase.from("jobs").insert(insertPayload);
    if (error) setJobs((prev) => prev.filter((j) => j.id !== optimistic.id));
    else loadJobs();
  }

  async function deleteJob(id: string) {
    setJobs((prev) => prev.filter((j) => j.id !== id));
    await supabase.from("jobs").delete().eq("id", id);
  }

  async function updateStatus(job: Job, newStatus: JobStatus) {
    const today = formatDateISO(new Date());
    const updates: Record<string, unknown> = { status: newStatus };

    if (newStatus === "applied" && !job.applied_date) updates.applied_date = today;
    if (newStatus === "rejected" && !job.rejected_date) updates.rejected_date = today;
    if (newStatus === "withdrawn" && !job.withdrawn_date) updates.withdrawn_date = today;
    if (newStatus === "interviewing") {
      const existing = job.interview_dates || [];
      if (existing.length === 0) updates.interview_dates = [today];
      if (!job.applied_date) updates.applied_date = today;
    }

    setJobs((prev) =>
      prev.map((j) => (j.id === job.id ? { ...j, ...updates } as Job : j))
    );
    await supabase.from("jobs").update(updates).eq("id", job.id);
    loadJobs();
  }

  async function addInterview(job: Job) {
    const today = formatDateISO(new Date());
    const existing = job.interview_dates || [];
    const updated = [...existing, today];
    setJobs((prev) =>
      prev.map((j) => (j.id === job.id ? { ...j, interview_dates: updated } : j))
    );
    await supabase.from("jobs").update({ interview_dates: updated }).eq("id", job.id);
  }

  async function updateInterview(job: Job, index: number, newDate: string) {
    const updated = [...(job.interview_dates || [])];
    if (newDate) updated[index] = newDate;
    else updated.splice(index, 1);
    setJobs((prev) =>
      prev.map((j) => (j.id === job.id ? { ...j, interview_dates: updated } : j))
    );
    setEditingInterview(null);
    await supabase.from("jobs").update({ interview_dates: updated }).eq("id", job.id);
  }

  async function updateDate(job: Job, field: "applied_date" | "rejected_date" | "withdrawn_date", newDate: string) {
    const dateValue = newDate || null;
    setJobs((prev) =>
      prev.map((j) => (j.id === job.id ? { ...j, [field]: dateValue } : j))
    );
    setEditingDateField(null);
    await supabase.from("jobs").update({ [field]: dateValue }).eq("id", job.id);
    loadJobs();
  }

  async function saveJobEdit(job: Job) {
    const updates = {
      company: editForm.company.trim() || job.company,
      role_title: editForm.role_title.trim() || null,
      url: editForm.url.trim() || null,
      notes: editForm.notes.trim() || null,
    };
    setJobs((prev) =>
      prev.map((j) => (j.id === job.id ? { ...j, ...updates } : j))
    );
    setEditingJobId(null);
    await supabase.from("jobs").update(updates).eq("id", job.id);
  }

  const filtered = filter === "all" ? jobs : jobs.filter((j) => j.status === filter);

  return (
    <div>
      {/* Filters */}
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 16 }}>
        <button onClick={() => setFilter("all")} style={pillButton(filter === "all")}>
          All ({jobs.length})
        </button>
        {ACTIVE_STATUSES.map((s) => {
          const count = jobs.filter((j) => j.status === s).length;
          return count > 0 ? (
            <button key={s} onClick={() => setFilter(s)} style={pillButton(filter === s)}>
              {STATUS_LABELS[s]} ({count})
            </button>
          ) : null;
        })}
      </div>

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
          + Add job
        </button>
      )}

      {showForm && (
        <div style={{ marginBottom: 20, padding: 16, border: `1px solid ${COLORS.blue}` }}>
          <input
            value={form.company}
            onChange={(e) => setForm((f) => ({ ...f, company: e.target.value }))}
            placeholder="Company"
            style={{ ...inputStyle, marginBottom: 8 }}
            autoFocus
          />
          <input
            value={form.role_title}
            onChange={(e) => setForm((f) => ({ ...f, role_title: e.target.value }))}
            placeholder="Role"
            style={{ ...inputStyle, marginBottom: 8 }}
          />
          <input
            value={form.url}
            onChange={(e) => setForm((f) => ({ ...f, url: e.target.value }))}
            placeholder="Job posting URL"
            style={{ ...inputStyle, marginBottom: 8 }}
          />
          <div style={{ display: "flex", gap: 8, marginBottom: 8 }}>
            <select
              value={form.status}
              onChange={(e) =>
                setForm((f) => ({
                  ...f,
                  status: e.target.value as JobStatus,
                  applied_date:
                    e.target.value !== "not_started" && !f.applied_date
                      ? formatDateISO(new Date())
                      : f.applied_date,
                }))
              }
              style={{ ...inputStyle, flex: 1 }}
            >
              {STATUS_ORDER.map((s) => (
                <option key={s} value={s}>{STATUS_LABELS[s]}</option>
              ))}
            </select>
            {form.status !== "not_started" && (
              <input
                type="date"
                value={form.applied_date}
                onChange={(e) => setForm((f) => ({ ...f, applied_date: e.target.value }))}
                style={{ ...inputStyle, flex: 1 }}
              />
            )}
          </div>
          <textarea
            value={form.notes}
            onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
            placeholder="Notes"
            style={{ ...inputStyle, minHeight: 60, resize: "none", marginBottom: 12 }}
          />
          <div style={{ display: "flex", gap: 8 }}>
            <button
              onClick={addJob}
              disabled={!form.company.trim()}
              style={{ ...primaryButton, opacity: form.company.trim() ? 1 : 0.3, cursor: form.company.trim() ? "pointer" : "not-allowed" }}
            >
              Save
            </button>
            <button onClick={() => setShowForm(false)} style={pillButton(false)}>
              Cancel
            </button>
          </div>
        </div>
      )}

      <div>
        {filtered.map((job, i) => {
          const isEditing = editingJobId === job.id;
          const { label: dateLabel, date: primaryDate } = getStatusDateLabel(job);
          const interviews = job.interview_dates || [];

          return (
            <div
              key={job.id}
              style={{
                padding: "18px 0",
                borderBottom: i === filtered.length - 1 ? "none" : `1px solid ${COLORS.blue}`,
              }}
            >
              {isEditing ? (
                <div>
                  <input
                    value={editForm.company}
                    onChange={(e) => setEditForm((f) => ({ ...f, company: e.target.value }))}
                    placeholder="Company"
                    style={{ ...inputStyle, marginBottom: 8 }}
                    autoFocus
                  />
                  <input
                    value={editForm.role_title}
                    onChange={(e) => setEditForm((f) => ({ ...f, role_title: e.target.value }))}
                    placeholder="Role"
                    style={{ ...inputStyle, marginBottom: 8 }}
                  />
                  <input
                    value={editForm.url}
                    onChange={(e) => setEditForm((f) => ({ ...f, url: e.target.value }))}
                    placeholder="URL"
                    style={{ ...inputStyle, marginBottom: 8 }}
                  />
                  <textarea
                    value={editForm.notes}
                    onChange={(e) => setEditForm((f) => ({ ...f, notes: e.target.value }))}
                    placeholder="Notes"
                    style={{ ...inputStyle, minHeight: 60, resize: "none", marginBottom: 12 }}
                  />
                  <div style={{ display: "flex", gap: 8 }}>
                    <button onClick={() => saveJobEdit(job)} style={primaryButton}>Save</button>
                    <button onClick={() => setEditingJobId(null)} style={pillButton(false)}>Cancel</button>
                  </div>
                </div>
              ) : (
                <>
                  <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 10 }}>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <p style={{ fontSize: RAMP.sm, fontWeight: 500, margin: 0, lineHeight: 1.35 }}>
                        {job.company}
                      </p>
                      {job.role_title && (
                        <p style={{ fontSize: RAMP.xs, opacity: 0.6, margin: "2px 0 0" }}>
                          {job.role_title}
                        </p>
                      )}

                      {editingDateField && editingDateField.jobId === job.id ? (
                        <input
                          type="date"
                          defaultValue={(job[editingDateField.field as keyof Job] as string) || ""}
                          onBlur={(e) => updateDate(job, editingDateField.field, e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") updateDate(job, editingDateField.field, (e.target as HTMLInputElement).value);
                          }}
                          autoFocus
                          style={{ ...inputStyle, marginTop: 6, padding: "4px 8px", fontSize: RAMP.xs, width: "auto" }}
                        />
                      ) : (
                        <button
                          onClick={() => {
                            const field =
                              job.status === "rejected" ? "rejected_date"
                                : job.status === "withdrawn" ? "withdrawn_date"
                                  : "applied_date";
                            setEditingDateField({ jobId: job.id, field });
                          }}
                          style={{
                            fontSize: RAMP.xs,
                            opacity: 0.55,
                            marginTop: 6,
                            background: "transparent",
                            color: COLORS.blue,
                            border: "none",
                            padding: 0,
                            cursor: "pointer",
                            textAlign: "left",
                            fontVariantNumeric: "tabular-nums",
                          }}
                          className="hover:opacity-100 transition-opacity"
                        >
                          {primaryDate
                            ? `${dateLabel} ${formatDateHuman(primaryDate)}`
                            : dateLabel}
                        </button>
                      )}
                    </div>
                    <span style={statusChipStyle(job.status)}>
                      {STATUS_LABELS[job.status]}
                    </span>
                  </div>

                  {interviews.length > 0 && job.status === "interviewing" && (
                    <div
                      style={{
                        marginTop: 10,
                        paddingTop: 10,
                        borderTop: `1px solid rgba(0,55,255,0.3)`,
                      }}
                    >
                      <p style={{ fontSize: RAMP.xs, opacity: 0.55, margin: "0 0 8px" }}>
                        Interviews:
                      </p>
                      <div>
                        {interviews.map((d, j) => {
                          const isEdit = editingInterview?.jobId === job.id && editingInterview?.index === j;
                          return (
                            <div key={j} style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 4 }}>
                              {isEdit ? (
                                <input
                                  type="date"
                                  defaultValue={d}
                                  onBlur={(e) => updateInterview(job, j, e.target.value)}
                                  onKeyDown={(e) => {
                                    if (e.key === "Enter") updateInterview(job, j, (e.target as HTMLInputElement).value);
                                  }}
                                  autoFocus
                                  style={{ ...inputStyle, padding: "4px 8px", fontSize: RAMP.xs, width: "auto" }}
                                />
                              ) : (
                                <button
                                  onClick={() => setEditingInterview({ jobId: job.id, index: j })}
                                  style={{
                                    fontSize: RAMP.xs,
                                    opacity: 0.75,
                                    background: "transparent",
                                    color: COLORS.blue,
                                    border: "none",
                                    padding: 0,
                                    cursor: "pointer",
                                    fontVariantNumeric: "tabular-nums",
                                  }}
                                  className="hover:opacity-100 transition-opacity"
                                >
                                  #{j + 1} · {formatDateHuman(d)}
                                </button>
                              )}
                            </div>
                          );
                        })}
                      </div>
                      <button
                        onClick={() => addInterview(job)}
                        style={{ ...pillButton(false), marginTop: 8, padding: "3px 8px", fontSize: 10 }}
                      >
                        + Log interview
                      </button>
                    </div>
                  )}

                  {job.url && (
                    <a
                      href={job.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{
                        fontSize: RAMP.xs,
                        color: COLORS.blue,
                        opacity: 0.7,
                        marginTop: 8,
                        display: "inline-block",
                        textDecoration: "underline",
                      }}
                    >
                      View posting
                    </a>
                  )}
                  {job.notes && (
                    <p style={{ fontSize: RAMP.xs, opacity: 0.55, margin: "8px 0 0", lineHeight: 1.4 }}>
                      {job.notes}
                    </p>
                  )}

                  <div style={{ display: "flex", gap: 6, marginTop: 12, flexWrap: "wrap" }}>
                    {STATUS_ORDER.filter((s) => s !== job.status).map((s) => (
                      <button key={s} onClick={() => updateStatus(job, s)} style={pillButton(false)}>
                        {STATUS_LABELS[s]}
                      </button>
                    ))}
                    <button
                      onClick={() => {
                        setEditingJobId(job.id);
                        setEditForm({
                          company: job.company,
                          role_title: job.role_title || "",
                          url: job.url || "",
                          notes: job.notes || "",
                        });
                      }}
                      style={{ ...pillButton(false), opacity: 0.7 }}
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => deleteJob(job.id)}
                      style={{ ...pillButton(false), opacity: 0.5 }}
                    >
                      Delete
                    </button>
                  </div>
                </>
              )}
            </div>
          );
        })}
        {filtered.length === 0 && !showForm && (
          <p style={{ fontSize: RAMP.sm, opacity: 0.45, textAlign: "center", marginTop: 16 }}>
            No jobs yet.
          </p>
        )}
      </div>
    </div>
  );
}
