"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase";
import type { JobPosting, JobStatus, JobContact } from "@/lib/types";
import AnimatedNumber from "./AnimatedNumber";
import { CardLabel } from "./BentoCard";

const STATUS_LABELS: Record<JobStatus, string> = {
  not_started: "Not Started",
  in_progress: "In Progress",
  pending: "Pending",
  closed: "Closed",
};

const STATUS_ORDER: JobStatus[] = ["not_started", "in_progress", "pending", "closed"];

function StatusPill({ status }: { status: JobStatus }) {
  const opacity = status === "closed" ? "opacity-50" : "";
  return (
    <span className={`label-pill bg-black/8 ${opacity}`}>
      {STATUS_LABELS[status]}
    </span>
  );
}

export function JobTrackerCard({ jobs }: { jobs: JobPosting[] }) {
  const counts = STATUS_ORDER.map(
    (s) => jobs.filter((j) => j.status === s).length
  );
  const total = jobs.length;
  const TARGET = 15;

  return (
    <div>
      <CardLabel variant="job">Jobs</CardLabel>
      <div className="flex items-baseline gap-1 mb-2">
        <AnimatedNumber value={total} className="stat-number" />
        <span className="text-[14px] opacity-40">of {TARGET} applications</span>
      </div>
      {/* Progress bar */}
      <div className="w-full h-1.5 bg-black/8 rounded-full mb-3">
        <div
          className="h-full bg-[#1a1a1a] rounded-full transition-all duration-500"
          style={{ width: `${Math.min(100, (total / TARGET) * 100)}%` }}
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

export function JobTrackerDetail({
  userId,
  goalId,
}: {
  userId: string;
  goalId: string;
}) {
  const [jobs, setJobs] = useState<JobPosting[]>([]);
  const [filter, setFilter] = useState<JobStatus | "all">("all");
  const [showForm, setShowForm] = useState(false);
  const [editingJob, setEditingJob] = useState<JobPosting | null>(null);
  const [form, setForm] = useState({
    company: "",
    role: "",
    url: "",
    notes: "",
    status: "not_started" as JobStatus,
  });
  const [contacts, setContacts] = useState<Record<string, JobContact[]>>({});
  const [contactForm, setContactForm] = useState({ name: "", relationship: "recruiter", email: "", notes: "" });
  const [showContactsFor, setShowContactsFor] = useState<string | null>(null);
  const supabase = createClient();

  useEffect(() => {
    supabase
      .from("job_postings")
      .select("*")
      .eq("user_id", userId)
      .eq("goal_id", goalId)
      .order("created_at", { ascending: false })
      .then(({ data }: any) => {
        if (data) setJobs(data);
      });
  }, [supabase, userId, goalId]);

  async function loadContacts(jobId: string) {
    const { data } = await supabase
      .from("job_contacts")
      .select("*")
      .eq("job_id", jobId)
      .order("created_at");
    if (data) setContacts((prev) => ({ ...prev, [jobId]: data }));
  }

  async function addJob() {
    if (!form.company.trim() || !form.role.trim()) return;
    const optimistic: JobPosting = {
      id: crypto.randomUUID(),
      user_id: userId,
      goal_id: goalId,
      company: form.company,
      role: form.role,
      url: form.url || null,
      status: form.status,
      notes: form.notes || null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    setJobs((prev) => [optimistic, ...prev]);
    setForm({ company: "", role: "", url: "", notes: "", status: "not_started" });
    setShowForm(false);

    const { error } = await supabase.from("job_postings").insert({
      user_id: userId,
      goal_id: goalId,
      company: form.company,
      role: form.role,
      url: form.url || null,
      status: form.status,
      notes: form.notes || null,
    });
    if (error) setJobs((prev) => prev.filter((j) => j.id !== optimistic.id));
  }

  async function updateStatus(job: JobPosting, newStatus: JobStatus) {
    setJobs((prev) =>
      prev.map((j) => (j.id === job.id ? { ...j, status: newStatus } : j))
    );
    await supabase
      .from("job_postings")
      .update({ status: newStatus, updated_at: new Date().toISOString() })
      .eq("id", job.id);
  }

  async function addContact(jobId: string) {
    if (!contactForm.name.trim()) return;
    const optimistic: JobContact = {
      id: crypto.randomUUID(),
      user_id: userId,
      job_id: jobId,
      name: contactForm.name,
      relationship: contactForm.relationship,
      email: contactForm.email || null,
      notes: contactForm.notes || null,
      contacted: false,
      created_at: new Date().toISOString(),
    };
    setContacts((prev) => ({ ...prev, [jobId]: [...(prev[jobId] || []), optimistic] }));
    setContactForm({ name: "", relationship: "recruiter", email: "", notes: "" });

    await supabase.from("job_contacts").insert({
      user_id: userId,
      job_id: jobId,
      name: contactForm.name,
      relationship: contactForm.relationship,
      email: contactForm.email || null,
      notes: contactForm.notes || null,
    });
  }

  const filtered = filter === "all" ? jobs : jobs.filter((j) => j.status === filter);

  return (
    <div>
      {/* Filter pills */}
      <div className="flex gap-2 flex-wrap mb-4">
        <button
          onClick={() => setFilter("all")}
          className={`label-pill ${filter === "all" ? "bg-black/15" : "bg-black/5"}`}
        >
          All ({jobs.length})
        </button>
        {STATUS_ORDER.map((s) => {
          const count = jobs.filter((j) => j.status === s).length;
          return (
            <button
              key={s}
              onClick={() => setFilter(s)}
              className={`label-pill ${filter === s ? "bg-black/15" : "bg-black/5"}`}
            >
              {STATUS_LABELS[s]} ({count})
            </button>
          );
        })}
      </div>

      {/* Add button */}
      {!showForm && (
        <button
          onClick={() => setShowForm(true)}
          className="w-full py-3 mb-4 text-sm font-medium rounded-xl bg-black/8 transition-colors hover:bg-black/12"
        >
          + Add job
        </button>
      )}

      {/* Add form */}
      {showForm && (
        <div className="mb-4 p-4 rounded-xl bg-black/5">
          <input
            value={form.company}
            onChange={(e) => setForm((f) => ({ ...f, company: e.target.value }))}
            placeholder="Company"
            className="w-full px-3 py-2 text-sm mb-2"
          />
          <input
            value={form.role}
            onChange={(e) => setForm((f) => ({ ...f, role: e.target.value }))}
            placeholder="Role"
            className="w-full px-3 py-2 text-sm mb-2"
          />
          <input
            value={form.url}
            onChange={(e) => setForm((f) => ({ ...f, url: e.target.value }))}
            placeholder="Job posting URL"
            className="w-full px-3 py-2 text-sm mb-2"
          />
          <textarea
            value={form.notes}
            onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
            placeholder="Notes"
            className="w-full px-3 py-2 text-sm mb-3 min-h-[60px] resize-none"
          />
          <div className="flex gap-2">
            <button onClick={addJob} className="label-pill bg-black/15 cursor-pointer">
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

      {/* Job list */}
      <div className="space-y-3">
        {filtered.map((job) => (
          <div key={job.id} className="p-4 rounded-xl bg-black/5">
            <div className="flex items-start justify-between gap-2">
              <div className="flex-1 min-w-0">
                <p className="font-medium text-sm">{job.company}</p>
                <p className="text-sm opacity-70">{job.role}</p>
              </div>
              <StatusPill status={job.status as JobStatus} />
            </div>
            {job.url && (
              <a
                href={job.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs underline opacity-60 mt-1 inline-block"
              >
                View posting
              </a>
            )}
            {job.notes && (
              <p className="text-xs opacity-50 mt-1">{job.notes}</p>
            )}

            {/* Status change */}
            <div className="flex gap-1.5 mt-3 flex-wrap">
              {STATUS_ORDER.filter((s) => s !== job.status).map((s) => (
                <button
                  key={s}
                  onClick={() => updateStatus(job, s)}
                  className="label-pill bg-black/8 cursor-pointer hover:bg-black/12 transition-colors"
                >
                  {STATUS_LABELS[s]}
                </button>
              ))}
              <button
                onClick={() => {
                  if (showContactsFor === job.id) {
                    setShowContactsFor(null);
                  } else {
                    setShowContactsFor(job.id);
                    if (!contacts[job.id]) loadContacts(job.id);
                  }
                }}
                className="label-pill bg-black/8 cursor-pointer hover:bg-black/12 transition-colors"
              >
                Contacts
              </button>
            </div>

            {/* Contacts section */}
            {showContactsFor === job.id && (
              <div className="mt-3 pt-3 border-t border-black/10">
                {(contacts[job.id] || []).map((c) => (
                  <div key={c.id} className="flex items-center gap-2 mb-2">
                    <span className="text-xs font-medium">{c.name}</span>
                    <span className="label-pill bg-black/5 text-[10px]">
                      {c.relationship}
                    </span>
                    {c.email && (
                      <span className="text-[10px] opacity-50">{c.email}</span>
                    )}
                  </div>
                ))}
                <div className="flex gap-2 mt-2">
                  <input
                    value={contactForm.name}
                    onChange={(e) =>
                      setContactForm((f) => ({ ...f, name: e.target.value }))
                    }
                    placeholder="Name"
                    className="flex-1 px-2 py-1.5 text-xs"
                    onKeyDown={(e) => {
                      if (e.key === "Enter") addContact(job.id);
                    }}
                  />
                  <select
                    value={contactForm.relationship}
                    onChange={(e) =>
                      setContactForm((f) => ({
                        ...f,
                        relationship: e.target.value,
                      }))
                    }
                    className="px-2 py-1.5 text-xs"
                  >
                    <option value="recruiter">Recruiter</option>
                    <option value="friend">Friend</option>
                    <option value="hiring_manager">Hiring Manager</option>
                    <option value="referral">Referral</option>
                  </select>
                  <button
                    onClick={() => addContact(job.id)}
                    className="label-pill bg-black/10 cursor-pointer text-[10px]"
                  >
                    Add
                  </button>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
