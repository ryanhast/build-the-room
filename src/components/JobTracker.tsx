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
  const [editingDateId, setEditingDateId] = useState<string | null>(null);
  const [form, setForm] = useState({
    company: "",
    role_title: "",
    url: "",
    notes: "",
    status: "not_started" as JobStatus,
    applied_date: "",
  });
  const supabase = createClient();

  useEffect(() => {
    supabase
      .from("jobs")
      .select("*")
      .eq("user_id", userId)
      .eq("goal_id", goalId)
      .order("applied_date", { ascending: false, nullsFirst: false })
      .order("created_at", { ascending: false })
      .then(({ data }: any) => {
        if (data) setJobs(data);
      });
  }, [supabase, userId, goalId]);

  async function addJob() {
    if (!form.company.trim()) return;
    const today = formatDateISO(new Date());
    const appliedDate =
      form.status === "not_started"
        ? null
        : form.applied_date || today;

    const optimistic: Job = {
      id: crypto.randomUUID(),
      user_id: userId,
      goal_id: goalId,
      company: form.company,
      role_title: form.role_title || null,
      status: form.status,
      applied_date: appliedDate,
      notes: form.notes || null,
      url: form.url || null,
      created_at: new Date().toISOString(),
    };
    setJobs((prev) => [optimistic, ...prev]);
    setForm({ company: "", role_title: "", url: "", notes: "", status: "not_started", applied_date: "" });
    setShowForm(false);

    const { error } = await supabase.from("jobs").insert({
      user_id: userId,
      goal_id: goalId,
      company: form.company,
      role_title: form.role_title || null,
      status: form.status,
      applied_date: appliedDate,
      url: form.url || null,
      notes: form.notes || null,
    });
    if (error) setJobs((prev) => prev.filter((j) => j.id !== optimistic.id));
  }

  async function deleteJob(id: string) {
    setJobs((prev) => prev.filter((j) => j.id !== id));
    await supabase.from("jobs").delete().eq("id", id);
  }

  async function updateStatus(job: Job, newStatus: JobStatus) {
    const today = formatDateISO(new Date());
    // Auto-set applied_date when transitioning from not_started to any applied-or-later status
    const shouldSetDate =
      job.status === "not_started" &&
      newStatus !== "not_started" &&
      !job.applied_date;

    const updates: Partial<Job> = { status: newStatus };
    if (shouldSetDate) updates.applied_date = today;

    setJobs((prev) =>
      prev.map((j) =>
        j.id === job.id
          ? { ...j, ...updates }
          : j
      )
    );
    await supabase.from("jobs").update(updates).eq("id", job.id);
  }

  async function updateDate(jobId: string, newDate: string) {
    const dateValue = newDate || null;
    setJobs((prev) =>
      prev.map((j) => (j.id === jobId ? { ...j, applied_date: dateValue } : j))
    );
    setEditingDateId(null);
    await supabase.from("jobs").update({ applied_date: dateValue }).eq("id", jobId);
  }

  const filtered = filter === "all" ? jobs : jobs.filter((j) => j.status === filter);

  return (
    <div>
      <div className="flex gap-2 flex-wrap mb-4">
        <button onClick={() => setFilter("all")} className={`label-pill ${filter === "all" ? "bg-black/15" : "bg-black/5"}`}>All ({jobs.length})</button>
        {ACTIVE_STATUSES.map((s) => {
          const count = jobs.filter((j) => j.status === s).length;
          return count > 0 ? (
            <button key={s} onClick={() => setFilter(s)} className={`label-pill ${filter === s ? "bg-black/15" : "bg-black/5"}`}>{STATUS_LABELS[s]} ({count})</button>
          ) : null;
        })}
      </div>

      {!showForm && (
        <button onClick={() => setShowForm(true)} className="w-full py-3 mb-4 text-[14px] font-medium rounded-[14px] bg-black/8 hover:bg-black/12 transition-colors">+ Add job</button>
      )}

      {showForm && (
        <div className="mb-4 p-4 rounded-[14px] bg-black/5">
          <input value={form.company} onChange={(e) => setForm((f) => ({ ...f, company: e.target.value }))} placeholder="Company" className="w-full px-3 py-2.5 text-[15px] mb-2" autoFocus />
          <input value={form.role_title} onChange={(e) => setForm((f) => ({ ...f, role_title: e.target.value }))} placeholder="Role" className="w-full px-3 py-2.5 text-[14px] mb-2" />
          <input value={form.url} onChange={(e) => setForm((f) => ({ ...f, url: e.target.value }))} placeholder="Job posting URL" className="w-full px-3 py-2.5 text-[14px] mb-2" />
          <div className="flex gap-2 mb-2">
            <select
              value={form.status}
              onChange={(e) =>
                setForm((f) => ({
                  ...f,
                  status: e.target.value as JobStatus,
                  applied_date: e.target.value !== "not_started" && !f.applied_date ? formatDateISO(new Date()) : f.applied_date,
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
          <textarea value={form.notes} onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))} placeholder="Notes" className="w-full px-3 py-2.5 text-[14px] mb-3 min-h-[60px] resize-none" />
          <div className="flex gap-2">
            <button onClick={addJob} disabled={!form.company.trim()} className="label-pill bg-black/12 cursor-pointer disabled:opacity-30">Save</button>
            <button onClick={() => setShowForm(false)} className="label-pill bg-black/5 cursor-pointer">Cancel</button>
          </div>
        </div>
      )}

      <div className="space-y-3">
        {filtered.map((job) => (
          <div key={job.id} className="p-4 rounded-[14px] bg-black/5">
            <div className="flex items-start justify-between gap-2">
              <div className="flex-1 min-w-0">
                <p className="text-[15px] font-medium">{job.company}</p>
                {job.role_title && <p className="text-[13px] opacity-55">{job.role_title}</p>}
                {editingDateId === job.id ? (
                  <input
                    type="date"
                    defaultValue={job.applied_date || ""}
                    onBlur={(e) => updateDate(job.id, e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") updateDate(job.id, (e.target as HTMLInputElement).value);
                    }}
                    autoFocus
                    className="text-[12px] mt-1 px-2 py-1"
                  />
                ) : (
                  <button
                    onClick={() => setEditingDateId(job.id)}
                    className="text-[12px] opacity-45 mt-1 hover:opacity-70 transition-opacity"
                  >
                    {job.applied_date
                      ? `Applied ${formatDateHuman(job.applied_date)}`
                      : "Not yet applied"}
                  </button>
                )}
              </div>
              <span className={`label-pill bg-black/8 ${job.status === "rejected" || job.status === "withdrawn" ? "opacity-50" : ""}`}>{STATUS_LABELS[job.status]}</span>
            </div>
            {job.url && <a href={job.url} target="_blank" rel="noopener noreferrer" className="text-[12px] underline opacity-50 mt-1 inline-block">View posting</a>}
            {job.notes && <p className="text-[12px] opacity-40 mt-1">{job.notes}</p>}
            <div className="flex gap-1.5 mt-3 flex-wrap">
              {STATUS_ORDER.filter((s) => s !== job.status).map((s) => (
                <button key={s} onClick={() => updateStatus(job, s)}
                  className="label-pill bg-black/8 cursor-pointer hover:bg-black/12 transition-colors">{STATUS_LABELS[s]}</button>
              ))}
              <button onClick={() => deleteJob(job.id)}
                className="label-pill bg-black/5 cursor-pointer hover:bg-black/10 transition-colors opacity-40">Delete</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
