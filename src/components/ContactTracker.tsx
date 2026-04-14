"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase";
import { formatDateISO, formatDateHuman } from "@/lib/dates";
import type { Contact, ContactInteraction, ReminderFrequency, FollowUp } from "@/lib/types";
import AnimatedNumber from "./AnimatedNumber";
import { CardLabel } from "./BentoCard";

function getNextReachOut(fromDate: string, freq: ReminderFrequency): string {
  const d = new Date(fromDate + "T00:00:00");
  switch (freq) {
    case "2_weeks": d.setDate(d.getDate() + 14); break;
    case "monthly": d.setMonth(d.getMonth() + 1); break;
    case "quarterly": d.setMonth(d.getMonth() + 3); break;
  }
  return formatDateISO(d);
}

function getStatus(nextReachOut: string | null): "overdue" | "due_soon" | "good" {
  if (!nextReachOut) return "good";
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const target = new Date(nextReachOut + "T00:00:00");
  const diffDays = Math.ceil((target.getTime() - today.getTime()) / 86400000);
  if (diffDays < 0) return "overdue";
  if (diffDays <= 3) return "due_soon";
  return "good";
}

const STATUS_COLORS = { overdue: "#E85D3A", due_soon: "#FFE500", good: "#4CAF50" };
const FREQ_LABELS: Record<ReminderFrequency, string> = { "2_weeks": "Every 2 weeks", monthly: "Monthly", quarterly: "Quarterly" };

export function ContactTrackerCard({
  contacts,
  pendingFollowUps,
}: {
  contacts: Contact[];
  pendingFollowUps: number;
}) {
  const overdue = contacts.filter((c) => getStatus(c.next_reach_out) === "overdue").length;
  const totalAction = overdue + pendingFollowUps;
  return (
    <div>
      <CardLabel variant="network">Network</CardLabel>
      {totalAction > 0 ? (
        <>
          <AnimatedNumber value={totalAction} className="stat-number" />
          <p className="card-subtitle">
            {overdue > 0 && `${overdue} overdue`}
            {overdue > 0 && pendingFollowUps > 0 && " + "}
            {pendingFollowUps > 0 && `${pendingFollowUps} follow-ups`}
          </p>
        </>
      ) : (
        <>
          <AnimatedNumber value={contacts.length} className="stat-number" />
          <p className="card-subtitle">{contacts.length === 0 ? "no contacts yet" : "all caught up"}</p>
        </>
      )}
      {contacts.length > 0 && (
        <div className="flex gap-1.5 mt-3">
          {[["overdue", STATUS_COLORS.overdue], ["due_soon", STATUS_COLORS.due_soon], ["good", STATUS_COLORS.good]].map(([s, color]) => {
            const count = contacts.filter((c) => getStatus(c.next_reach_out) === s).length;
            return count > 0 ? (
              <span key={s} className="flex items-center gap-1 text-[10px] opacity-60">
                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: color as string }} />{count}
              </span>
            ) : null;
          })}
        </div>
      )}
    </div>
  );
}

export function ContactTrackerDetail({ userId, goalId }: { userId: string; goalId: string }) {
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [followUps, setFollowUps] = useState<FollowUp[]>([]);
  const [followUpInput, setFollowUpInput] = useState("");
  const [interactions, setInteractions] = useState<Record<string, ContactInteraction[]>>({});
  const [showAdd, setShowAdd] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [logNote, setLogNote] = useState("");
  const [activeTab, setActiveTab] = useState<"contacts" | "followups">("contacts");
  const [form, setForm] = useState({ name: "", context_note: "", reminder_frequency: "monthly" as ReminderFrequency, note: "" });
  const supabase = createClient();

  useEffect(() => {
    supabase.from("follow_ups").select("*").eq("user_id", userId).eq("goal_id", goalId)
      .order("created_at", { ascending: false })
      .then(({ data }: any) => { if (data) setFollowUps(data); });

    // Fetch contacts for this goal + shared contacts (goal_id is null)
    supabase.from("contacts").select("*").eq("user_id", userId)
      .or(`goal_id.eq.${goalId},goal_id.is.null`)
      .order("next_reach_out", { ascending: true, nullsFirst: false })
      .then(({ data }: any) => { if (data) setContacts(data); });
  }, [supabase, userId, goalId]);

  async function addFollowUp() {
    const desc = followUpInput.trim();
    if (!desc) return;
    const optimistic: FollowUp = {
      id: crypto.randomUUID(), user_id: userId, goal_id: goalId,
      description: desc, person_name: null, due_date: null,
      completed: false, completed_at: null, created_at: new Date().toISOString(),
    };
    setFollowUps((prev) => [optimistic, ...prev]);
    setFollowUpInput("");
    await supabase.from("follow_ups").insert({ user_id: userId, goal_id: goalId, description: desc });
  }

  async function toggleFollowUp(id: string) {
    const item = followUps.find((f) => f.id === id);
    if (!item) return;
    const newCompleted = !item.completed;
    setFollowUps((prev) => prev.map((f) =>
      f.id === id ? { ...f, completed: newCompleted, completed_at: newCompleted ? new Date().toISOString() : null } : f
    ));
    await supabase.from("follow_ups").update({ completed: newCompleted, completed_at: newCompleted ? new Date().toISOString() : null }).eq("id", id);
  }

  async function deleteFollowUp(id: string) {
    setFollowUps((prev) => prev.filter((f) => f.id !== id));
    await supabase.from("follow_ups").delete().eq("id", id);
  }

  async function deleteContact(id: string) {
    setContacts((prev) => prev.filter((c) => c.id !== id));
    setExpandedId(null);
    await supabase.from("contacts").delete().eq("id", id);
  }

  async function loadInteractions(contactId: string) {
    const { data } = await supabase.from("contact_interactions").select("*")
      .eq("contact_id", contactId).order("interaction_date", { ascending: false });
    if (data) setInteractions((prev) => ({ ...prev, [contactId]: data }));
  }

  async function addContact() {
    if (!form.name.trim()) return;
    const today = formatDateISO(new Date());
    const nextReachOut = getNextReachOut(today, form.reminder_frequency);
    const optimistic: Contact = {
      id: crypto.randomUUID(), user_id: userId, goal_id: goalId,
      name: form.name, context_note: form.context_note || null,
      goal_category: null, reminder_frequency: form.reminder_frequency,
      next_reach_out: nextReachOut, created_at: new Date().toISOString(),
    };
    setContacts((prev) => [optimistic, ...prev]);
    setShowAdd(false);
    const { error } = await supabase.from("contacts").insert({
      user_id: userId, goal_id: goalId, name: form.name,
      context_note: form.context_note || null,
      reminder_frequency: form.reminder_frequency, next_reach_out: nextReachOut,
    });
    if (error) setContacts((prev) => prev.filter((c) => c.id !== optimistic.id));
    if (!error && form.note.trim()) {
      await supabase.from("contact_interactions").insert({
        contact_id: optimistic.id, user_id: userId,
        interaction_date: today, note: form.note,
      });
    }
    setForm({ name: "", context_note: "", reminder_frequency: "monthly", note: "" });
  }

  async function logInteraction(contact: Contact) {
    const today = formatDateISO(new Date());
    const nextReachOut = getNextReachOut(today, contact.reminder_frequency);
    const optimisticInteraction: ContactInteraction = {
      id: crypto.randomUUID(), contact_id: contact.id, user_id: userId,
      interaction_date: today, note: logNote || null,
      created_at: new Date().toISOString(),
    };
    setInteractions((prev) => ({ ...prev, [contact.id]: [optimisticInteraction, ...(prev[contact.id] || [])] }));
    setContacts((prev) => prev.map((c) => c.id === contact.id ? { ...c, next_reach_out: nextReachOut } : c));
    setLogNote("");
    await supabase.from("contact_interactions").insert({ contact_id: contact.id, user_id: userId, interaction_date: today, note: logNote || null });
    await supabase.from("contacts").update({ next_reach_out: nextReachOut }).eq("id", contact.id);
  }

  const sorted = [...contacts].sort((a, b) => {
    const order = { overdue: 0, due_soon: 1, good: 2 };
    return order[getStatus(a.next_reach_out)] - order[getStatus(b.next_reach_out)];
  });

  const pendingFU = followUps.filter((f) => !f.completed);
  const completedFU = followUps.filter((f) => f.completed);

  return (
    <div>
      {/* Tab switcher */}
      <div className="flex gap-2 mb-5">
        <button onClick={() => setActiveTab("contacts")}
          className={`label-pill cursor-pointer ${activeTab === "contacts" ? "bg-black/15" : "bg-black/5"}`}>
          Contacts ({contacts.length})
        </button>
        <button onClick={() => setActiveTab("followups")}
          className={`label-pill cursor-pointer ${activeTab === "followups" ? "bg-black/15" : "bg-black/5"}`}>
          Follow Ups ({pendingFU.length})
        </button>
      </div>

      {/* Follow Ups tab */}
      {activeTab === "followups" && (
        <div>
          <div className="mb-4">
            <input value={followUpInput} onChange={(e) => setFollowUpInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") addFollowUp(); }}
              placeholder="Follow up with..." className="w-full px-4 py-3 text-[15px] mb-3" autoFocus />
            <button onClick={addFollowUp} disabled={!followUpInput.trim()}
              className="w-full py-3 text-[15px] font-medium rounded-[14px] bg-black/10 disabled:opacity-30 transition-colors hover:bg-black/15">
              Add follow-up
            </button>
          </div>
          <div className="space-y-2">
            {pendingFU.map((f) => (
              <div key={f.id} className="flex items-start gap-3 p-4 rounded-[14px] bg-black/5">
                <button onClick={() => toggleFollowUp(f.id)}
                  className="mt-0.5 w-5 h-5 flex-shrink-0 rounded-[4px] border-2 border-black/20" />
                <p className="flex-1 text-[15px]">{f.description}</p>
                <button onClick={() => deleteFollowUp(f.id)}
                  className="text-[11px] opacity-20 hover:opacity-50 transition-opacity flex-shrink-0 mt-1">x</button>
              </div>
            ))}
          </div>
          {completedFU.length > 0 && (
            <div className="mt-4 space-y-2">
              {completedFU.map((f) => (
                <div key={f.id} className="flex items-start gap-3 p-4 rounded-[14px] bg-black/3 opacity-40">
                  <button onClick={() => toggleFollowUp(f.id)}
                    className="mt-0.5 w-5 h-5 flex-shrink-0 rounded-[4px] border-2 bg-[#1a1a1a] border-[#1a1a1a]" />
                  <p className="flex-1 text-[14px] line-through">{f.description}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Contacts tab */}
      {activeTab === "contacts" && (<>
      {!showAdd && (
        <button onClick={() => setShowAdd(true)}
          className="w-full py-3 mb-4 text-[14px] font-medium rounded-[14px] bg-black/8 transition-colors hover:bg-black/12">
          + Add contact
        </button>
      )}
      {showAdd && (
        <div className="mb-5 p-4 rounded-[14px] bg-black/5">
          <input value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} placeholder="Name" className="w-full px-3 py-2.5 text-[15px] mb-2" autoFocus />
          <input value={form.context_note} onChange={(e) => setForm((f) => ({ ...f, context_note: e.target.value }))} placeholder="Context (VP Design at Google, etc.)" className="w-full px-3 py-2.5 text-[14px] mb-2" />
          <select value={form.reminder_frequency} onChange={(e) => setForm((f) => ({ ...f, reminder_frequency: e.target.value as ReminderFrequency }))} className="w-full px-3 py-2.5 text-[13px] mb-2">
            <option value="2_weeks">Every 2 weeks</option>
            <option value="monthly">Monthly</option>
            <option value="quarterly">Quarterly</option>
          </select>
          <input value={form.note} onChange={(e) => setForm((f) => ({ ...f, note: e.target.value }))} placeholder="Initial note (optional)" className="w-full px-3 py-2.5 text-[14px] mb-3" />
          <div className="flex gap-2">
            <button onClick={addContact} disabled={!form.name.trim()} className="label-pill bg-black/12 cursor-pointer disabled:opacity-30">Save</button>
            <button onClick={() => setShowAdd(false)} className="label-pill bg-black/5 cursor-pointer">Cancel</button>
          </div>
        </div>
      )}
      <div className="space-y-2">
        {sorted.map((contact) => {
          const status = getStatus(contact.next_reach_out);
          const isExpanded = expandedId === contact.id;
          return (
            <div key={contact.id} className="rounded-[14px] bg-black/5 overflow-hidden">
              <button onClick={() => { if (isExpanded) { setExpandedId(null); } else { setExpandedId(contact.id); if (!interactions[contact.id]) loadInteractions(contact.id); } }} className="w-full p-4 text-left">
                <div className="flex items-center gap-3">
                  <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: STATUS_COLORS[status] }} />
                  <div className="flex-1 min-w-0">
                    <p className="text-[16px] font-medium">{contact.name}</p>
                    {contact.context_note && <p className="text-[13px] opacity-45 truncate">{contact.context_note}</p>}
                  </div>
                  {contact.next_reach_out && <span className="text-[11px] opacity-40 flex-shrink-0">{status === "overdue" ? "Overdue" : status === "due_soon" ? "Due soon" : formatDateHuman(contact.next_reach_out)}</span>}
                </div>
              </button>
              {isExpanded && (
                <div className="px-4 pb-4 border-t border-black/8">
                  <div className="flex gap-4 mt-3 mb-3 text-[12px] opacity-45">
                    <span>{FREQ_LABELS[contact.reminder_frequency]}</span>
                  </div>
                  <div className="flex gap-2 mb-4">
                    <input value={logNote} onChange={(e) => setLogNote(e.target.value)}
                      onKeyDown={(e) => { if (e.key === "Enter") logInteraction(contact); }}
                      placeholder="Had coffee, discussed..." className="flex-1 px-3 py-2 text-[13px]" />
                    <button onClick={() => logInteraction(contact)} className="label-pill bg-black/10 cursor-pointer flex-shrink-0">Log</button>
                  </div>
                  <div className="space-y-2">
                    {(interactions[contact.id] || []).map((i) => (
                      <div key={i.id} className="text-[13px]">
                        <span className="opacity-40">{formatDateHuman(i.interaction_date)}</span>
                        {i.note && <span className="ml-2 opacity-65">{i.note}</span>}
                      </div>
                    ))}
                    {(interactions[contact.id] || []).length === 0 && <p className="text-[12px] opacity-30">No interactions yet</p>}
                  </div>
                  <button onClick={() => deleteContact(contact.id)}
                    className="mt-3 text-[11px] opacity-25 hover:opacity-50 transition-opacity">
                    Remove contact
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
      {contacts.length === 0 && !showAdd && <p className="text-[14px] opacity-35 text-center mt-8">No contacts yet. Add someone to track.</p>}
      </>)}
    </div>
  );
}
