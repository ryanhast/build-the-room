"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase";
import { formatDateISO, formatDateHuman } from "@/lib/dates";
import { getSetting } from "@/lib/card-settings";
import type { Job, JobStatus, Goal } from "@/lib/types";
import AnimatedNumber from "./AnimatedNumber";
import { CardLabel } from "./BentoCard";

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

// Return the date label + value to show based on status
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

// Sort key: most recent meaningful date (reject > withdraw > latest interview > applied).
// Respect current status — a job flipped back to not_started should sort as undated
// even if applied_date is still on the row from a previous state.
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

export function JobTrackerCard({ jobs, goal }: { jobs: Job[]; goal: Goal }) {
  const applied = jobs.filter((j) => j.status !== "not_started").length;
  const target = getSetting<number>(goal, "jobs", "target", 15);
  const counts = STATUS_ORDER.map((s) => jobs.filter((j) => j.status === s).length);

  return (
    <div>
      <CardLabel variant="job">Jobs</CardLabel>
      <div className="flex items-baseline gap-1 mb-2">
        <AnimatedNumber value={applied} className="stat-number" />
        <span className="text-[14px] opacity-40">of {target} applications</span>
      </div>
      <div className="w-full h-1.5 bg-black/8 rounded-full mb-3">
        <div
          className="h-full bg-[#1a1a1a] rounded-full transition-all duration-500"
          style={{ width: `${Math.min(100, (applied / target) * 100)}%` }}
        />
      </div>
      <div className="flex gap-2 flex-wrap">
        {STATUS_ORDER.map((s, i) =>
          counts[i] > 0 ? (
            <span key={s} className="label-pill bg-black/7">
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
      // Sort by most recent meaningful date in JS (since Supabase can't sort by coalesce multiple cols)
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

    // Set the relevant date based on new status, but don't clobber existing dates
    if (newStatus === "applied" && !job.applied_date) {
      updates.applied_date = today;
    }
    if (newStatus === "rejected" && !job.rejected_date) {
      updates.rejected_date = today;
    }
    if (newStatus === "withdrawn" && !job.withdrawn_date) {
      updates.withdrawn_date = today;
    }
    if (newStatus === "interviewing") {
      // Append a new interview date if status is transitioning to interviewing and no dates yet
      const existing = job.interview_dates || [];
      if (existing.length === 0) {
        updates.interview_dates = [today];
      }
      // Also ensure applied_date is set
      if (!job.applied_date) updates.applied_date = today;
    }

    setJobs((prev) =>
      prev.map((j) => (j.id === job.id ? { ...j, ...updates } as Job : j))
    );
    await supabase.from("jobs").update(updates).eq("id", job.id);
    loadJobs(); // re-sort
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
      <div className="flex gap-2 flex-wrap mb-4">
        <button
          onClick={() => setFilter("all")}
          className={`label-pill ${filter === "all" ? "bg-black/15" : "bg-black/5"}`}
        >
          All ({jobs.length})
        </button>
        {ACTIVE_STATUSES.map((s) => {
          const count = jobs.filter((j) => j.status === s).length;
          return count > 0 ? (
            <button
              key={s}
              onClick={() => setFilter(s)}
              className={`label-pill ${filter === s ? "bg-black/15" : "bg-black/5"}`}
            >
              {STATUS_LABELS[s]} ({count})
            </button>
          ) : null;
        })}
      </div>

      {!showForm && (
        <button
          onClick={() => setShowForm(true)}
          className="w-full py-3 mb-4 text-[14px] font-medium rounded-[14px] bg-black/15 hover:bg-black/22 transition-colors"
        >
          + Add job
        </button>
      )}

      {showForm && (
        <div className="mb-4 p-4 rounded-[14px] bg-black/5">
          <input
            value={form.company}
            onChange={(e) => setForm((f) => ({ ...f, company: e.target.value }))}
            placeholder="Company"
            className="w-full px-3 py-2.5 text-[15px] mb-2"
            autoFocus
          />
          <input
            value={form.role_title}
            onChange={(e) => setForm((f) => ({ ...f, role_title: e.target.value }))}
            placeholder="Role"
            className="w-full px-3 py-2.5 text-[14px] mb-2"
          />
          <input
            value={form.url}
            onChange={(e) => setForm((f) => ({ ...f, url: e.target.value }))}
            placeholder="Job posting URL"
            className="w-full px-3 py-2.5 text-[14px] mb-2"
          />
          <div className="flex gap-2 mb-2">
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
              className="flex-1 px-3 py-2.5 text-[13px]"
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
                className="flex-1 px-3 py-2.5 text-[13px]"
              />
            )}
          </div>
          <textarea
            value={form.notes}
            onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
            placeholder="Notes"
            className="w-full px-3 py-2.5 text-[14px] mb-3 min-h-[60px] resize-none"
          />
          <div className="flex gap-2">
            <button
              onClick={addJob}
              disabled={!form.company.trim()}
              className="label-pill bg-black/22 cursor-pointer disabled:opacity-30 font-semibold"
            >
              Save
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

      <div className="space-y-3">
        {filtered.map((job) => {
          const isEditing = editingJobId === job.id;
          const { label: dateLabel, date: primaryDate } = getStatusDateLabel(job);
          const interviews = job.interview_dates || [];

          return (
            <div key={job.id} className="p-4 rounded-[14px] bg-black/10">
              {isEditing ? (
                <div>
                  <input
                    value={editForm.company}
                    onChange={(e) => setEditForm((f) => ({ ...f, company: e.target.value }))}
                    placeholder="Company"
                    className="w-full px-3 py-2 text-[15px] mb-2"
                    autoFocus
                  />
                  <input
                    value={editForm.role_title}
                    onChange={(e) => setEditForm((f) => ({ ...f, role_title: e.target.value }))}
                    placeholder="Role"
                    className="w-full px-3 py-2 text-[14px] mb-2"
                  />
                  <input
                    value={editForm.url}
                    onChange={(e) => setEditForm((f) => ({ ...f, url: e.target.value }))}
                    placeholder="URL"
                    className="w-full px-3 py-2 text-[14px] mb-2"
                  />
                  <textarea
                    value={editForm.notes}
                    onChange={(e) => setEditForm((f) => ({ ...f, notes: e.target.value }))}
                    placeholder="Notes"
                    className="w-full px-3 py-2 text-[14px] mb-3 min-h-[60px] resize-none"
                  />
                  <div className="flex gap-2">
                    <button onClick={() => saveJobEdit(job)} className="label-pill bg-black/22 cursor-pointer">Save</button>
                    <button onClick={() => setEditingJobId(null)} className="label-pill bg-black/5 cursor-pointer">Cancel</button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <p className="text-[15px] font-medium">{job.company}</p>
                      {job.role_title && <p className="text-[13px] opacity-55">{job.role_title}</p>}

                      {/* Primary status date */}
                      {editingDateField && editingDateField.jobId === job.id ? (
                        <input
                          type="date"
                          defaultValue={(job[editingDateField.field as keyof Job] as string) || ""}
                          onBlur={(e) => updateDate(job, editingDateField.field, e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") updateDate(job, editingDateField.field, (e.target as HTMLInputElement).value);
                          }}
                          autoFocus
                          className="text-[12px] mt-1 px-2 py-1"
                        />
                      ) : (
                        <button
                          onClick={() => {
                            // Determine which date field to edit based on status
                            const field =
                              job.status === "rejected" ? "rejected_date"
                                : job.status === "withdrawn" ? "withdrawn_date"
                                  : "applied_date";
                            setEditingDateField({ jobId: job.id, field });
                          }}
                          className="text-[12px] opacity-45 mt-1 hover:opacity-70 transition-opacity"
                        >
                          {primaryDate
                            ? `${dateLabel} ${formatDateHuman(primaryDate)}`
                            : dateLabel}
                        </button>
                      )}
                    </div>
                    <span
                      className={`label-pill bg-black/8 ${
                        job.status === "rejected" || job.status === "withdrawn" ? "opacity-50" : ""
                      }`}
                    >
                      {STATUS_LABELS[job.status]}
                    </span>
                  </div>

                  {/* Interview timeline (when interviewing or has past interviews) */}
                  {interviews.length > 0 && job.status === "interviewing" && (
                    <div className="mt-2 pt-2 border-t border-black/8">
                      <p className="text-[11px] opacity-45 mb-1.5">Interviews:</p>
                      <div className="space-y-1">
                        {interviews.map((d, i) => {
                          const isEdit = editingInterview?.jobId === job.id && editingInterview?.index === i;
                          return (
                            <div key={i} className="flex items-center gap-2">
                              {isEdit ? (
                                <input
                                  type="date"
                                  defaultValue={d}
                                  onBlur={(e) => updateInterview(job, i, e.target.value)}
                                  onKeyDown={(e) => {
                                    if (e.key === "Enter") updateInterview(job, i, (e.target as HTMLInputElement).value);
                                  }}
                                  autoFocus
                                  className="text-[12px] px-2 py-1"
                                />
                              ) : (
                                <button
                                  onClick={() => setEditingInterview({ jobId: job.id, index: i })}
                                  className="text-[12px] opacity-65 hover:opacity-90"
                                >
                                  #{i + 1} · {formatDateHuman(d)}
                                </button>
                              )}
                            </div>
                          );
                        })}
                      </div>
                      <button
                        onClick={() => addInterview(job)}
                        className="label-pill bg-black/8 cursor-pointer mt-2 text-[10px]"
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
                      className="text-[12px] underline opacity-50 mt-2 inline-block"
                    >
                      View posting
                    </a>
                  )}
                  {job.notes && <p className="text-[12px] opacity-40 mt-1">{job.notes}</p>}

                  <div className="flex gap-1.5 mt-3 flex-wrap">
                    {STATUS_ORDER.filter((s) => s !== job.status).map((s) => (
                      <button
                        key={s}
                        onClick={() => updateStatus(job, s)}
                        className="label-pill bg-black/15 cursor-pointer hover:bg-black/22 transition-colors"
                      >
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
                      className="label-pill bg-black/5 cursor-pointer hover:bg-black/10 transition-colors opacity-60"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => deleteJob(job.id)}
                      className="label-pill bg-black/5 cursor-pointer hover:bg-black/10 transition-colors opacity-40"
                    >
                      Delete
                    </button>
                  </div>
                </>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
