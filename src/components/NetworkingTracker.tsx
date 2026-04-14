"use client";

import { useState, useEffect, useCallback } from "react";
import { motion } from "framer-motion";
import { createClient } from "@/lib/supabase";
import {
  formatDateISO,
  formatDateHuman,
  getISOWeekNumber,
  getISOWeekYear,
  getWeekRange,
} from "@/lib/dates";
import { getSetting } from "@/lib/card-settings";
import {
  getNextReachOut,
  getStatus,
  STATUS_COLORS,
  FREQ_LABELS,
} from "@/lib/contacts";
import type {
  Contact,
  ContactInteraction,
  NetworkingMoment,
  MomentType,
  ReminderFrequency,
  Goal,
} from "@/lib/types";
import AnimatedNumber from "./AnimatedNumber";
import { CardLabel } from "./BentoCard";

const MOMENT_TYPES: { id: MomentType; label: string }[] = [
  { id: "in_person", label: "In-person" },
  { id: "call", label: "Call" },
  { id: "email", label: "Email" },
  { id: "text", label: "Text" },
  { id: "dm", label: "DM" },
  { id: "event", label: "Event" },
  { id: "other", label: "Other" },
];

export function NetworkingCard({
  moments,
  contacts,
  goal,
}: {
  moments: NetworkingMoment[];
  contacts: Contact[];
  goal: Goal;
}) {
  const target = getSetting<number>(goal, "networking", "weekly_target", 3);
  const now = new Date();
  const weekYear = getISOWeekNumber(now);
  const year = getISOWeekYear(now);

  const thisWeekCompleted = moments.filter(
    (m) => m.completed && m.week_year === weekYear && m.year === year
  ).length;

  const upcomingPlanned = moments
    .filter((m) => !m.completed && m.planned_date)
    .sort((a, b) => (a.planned_date || "").localeCompare(b.planned_date || ""))[0];

  const overdue = contacts.filter((c) => getStatus(c.next_reach_out) === "overdue").length;
  const pct = Math.min(100, Math.round((thisWeekCompleted / target) * 100));

  return (
    <div>
      <CardLabel variant="network">Network</CardLabel>
      <div className="flex items-baseline gap-1 mb-2">
        <AnimatedNumber value={thisWeekCompleted} className="stat-number" />
        <span className="text-[14px] opacity-40">/{target} this week</span>
      </div>
      <div className="w-full h-1.5 bg-black/8 rounded-full mb-3">
        <div
          className="h-full bg-[#1a1a1a] rounded-full transition-all duration-500"
          style={{ width: `${pct}%` }}
        />
      </div>
      {upcomingPlanned && (
        <p className="text-[11px] opacity-60">
          Next: {upcomingPlanned.person_name}
          {upcomingPlanned.planned_date && ` · ${formatDateHuman(upcomingPlanned.planned_date)}`}
        </p>
      )}
      {overdue > 0 && (
        <p className="text-[11px] mt-1">
          <span
            className="inline-block w-2 h-2 rounded-full mr-1 align-middle"
            style={{ backgroundColor: STATUS_COLORS.overdue }}
          />
          {overdue} contact{overdue > 1 ? "s" : ""} overdue
        </p>
      )}
    </div>
  );
}

type Tab = "week" | "contacts" | "history";

export function NetworkingDetail({
  userId,
  goal,
}: {
  userId: string;
  goal: Goal;
}) {
  const [tab, setTab] = useState<Tab>("week");
  const [moments, setMoments] = useState<NetworkingMoment[]>([]);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [interactions, setInteractions] = useState<Record<string, ContactInteraction[]>>({});
  const [expandedContactId, setExpandedContactId] = useState<string | null>(null);
  const [showMomentForm, setShowMomentForm] = useState(false);
  const [showContactForm, setShowContactForm] = useState(false);
  const [historyLimit, setHistoryLimit] = useState(12);
  const [editingMomentId, setEditingMomentId] = useState<string | null>(null);
  const today = formatDateISO(new Date());
  const supabase = createClient();
  const target = getSetting<number>(goal, "networking", "weekly_target", 3);

  const [momentForm, setMomentForm] = useState({
    person_name: "",
    contact_id: "",
    moment_type: "in_person" as MomentType,
    planned_date: today,
    note: "",
    next_action: "",
    next_action_date: "",
    completed: true,
  });

  const [contactForm, setContactForm] = useState({
    name: "",
    context_note: "",
    reminder_frequency: "monthly" as ReminderFrequency,
  });

  const loadAll = useCallback(async () => {
    const [momentsRes, contactsRes] = await Promise.all([
      supabase
        .from("networking_moments")
        .select("*")
        .eq("user_id", userId)
        .eq("goal_id", goal.id)
        .order("completed_date", { ascending: false, nullsFirst: true })
        .order("planned_date", { ascending: true, nullsFirst: false })
        .limit(200),
      supabase
        .from("contacts")
        .select("*")
        .eq("user_id", userId)
        .or(`goal_id.eq.${goal.id},goal_id.is.null`)
        .order("next_reach_out", { ascending: true, nullsFirst: false }),
    ]);
    if (momentsRes.data) setMoments(momentsRes.data as NetworkingMoment[]);
    if (contactsRes.data) setContacts(contactsRes.data as Contact[]);
  }, [supabase, userId, goal.id]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  async function loadInteractions(contactId: string) {
    const { data } = await supabase
      .from("contact_interactions")
      .select("*")
      .eq("contact_id", contactId)
      .order("interaction_date", { ascending: false });
    if (data) setInteractions((prev) => ({ ...prev, [contactId]: data }));
  }

  async function addMoment() {
    const name = momentForm.person_name.trim();
    if (!name) return;
    const now = new Date();
    const plannedDate = momentForm.completed ? momentForm.planned_date : momentForm.planned_date;
    const completedDate = momentForm.completed ? (plannedDate || today) : null;
    const basedWeekDate = completedDate || plannedDate || today;
    const weekDate = new Date(basedWeekDate + "T00:00:00");
    const week_year = getISOWeekNumber(weekDate);
    const year = getISOWeekYear(weekDate);

    const optimistic: NetworkingMoment = {
      id: crypto.randomUUID(),
      user_id: userId,
      goal_id: goal.id,
      contact_id: momentForm.contact_id || null,
      person_name: name,
      moment_type: momentForm.moment_type,
      planned_date: plannedDate || null,
      completed: momentForm.completed,
      completed_date: completedDate,
      note: momentForm.note || null,
      next_action: momentForm.next_action || null,
      next_action_date: momentForm.next_action_date || null,
      week_year,
      year,
      created_at: now.toISOString(),
    };

    setMoments((prev) => [optimistic, ...prev]);

    const { data, error } = await supabase
      .from("networking_moments")
      .insert({
        user_id: userId,
        goal_id: goal.id,
        contact_id: momentForm.contact_id || null,
        person_name: name,
        moment_type: momentForm.moment_type,
        planned_date: plannedDate || null,
        completed: momentForm.completed,
        completed_date: completedDate,
        note: momentForm.note || null,
        next_action: momentForm.next_action || null,
        next_action_date: momentForm.next_action_date || null,
        week_year,
        year,
      })
      .select()
      .single();

    if (error || !data) {
      setMoments((prev) => prev.filter((m) => m.id !== optimistic.id));
      return;
    }

    // If completed + contact linked: create interaction and advance reach-out
    if (momentForm.completed && momentForm.contact_id) {
      const contact = contacts.find((c) => c.id === momentForm.contact_id);
      if (contact) {
        const nextReach = getNextReachOut(completedDate || today, contact.reminder_frequency);
        await supabase.from("contact_interactions").insert({
          contact_id: contact.id,
          user_id: userId,
          interaction_date: completedDate || today,
          note: momentForm.note || null,
        });
        await supabase.from("contacts").update({ next_reach_out: nextReach }).eq("id", contact.id);
        setContacts((prev) =>
          prev.map((c) => (c.id === contact.id ? { ...c, next_reach_out: nextReach } : c))
        );
      }
    }

    // If next_action + next_action_date set: create a planned follow-up moment
    if (momentForm.next_action && momentForm.next_action_date) {
      const followupDate = new Date(momentForm.next_action_date + "T00:00:00");
      await supabase.from("networking_moments").insert({
        user_id: userId,
        goal_id: goal.id,
        contact_id: momentForm.contact_id || null,
        person_name: name,
        moment_type: "other",
        planned_date: momentForm.next_action_date,
        completed: false,
        note: momentForm.next_action,
        week_year: getISOWeekNumber(followupDate),
        year: getISOWeekYear(followupDate),
      });
      loadAll();
    }

    setMomentForm({
      person_name: "",
      contact_id: "",
      moment_type: "in_person",
      planned_date: today,
      note: "",
      next_action: "",
      next_action_date: "",
      completed: true,
    });
    setShowMomentForm(false);
  }

  async function completeMoment(moment: NetworkingMoment) {
    const now = new Date();
    const completedDate = today;
    setMoments((prev) =>
      prev.map((m) =>
        m.id === moment.id
          ? { ...m, completed: true, completed_date: completedDate }
          : m
      )
    );
    await supabase
      .from("networking_moments")
      .update({ completed: true, completed_date: completedDate })
      .eq("id", moment.id);

    if (moment.contact_id) {
      const contact = contacts.find((c) => c.id === moment.contact_id);
      if (contact) {
        const nextReach = getNextReachOut(completedDate, contact.reminder_frequency);
        await supabase.from("contact_interactions").insert({
          contact_id: contact.id,
          user_id: userId,
          interaction_date: completedDate,
          note: moment.note,
        });
        await supabase.from("contacts").update({ next_reach_out: nextReach }).eq("id", contact.id);
        setContacts((prev) =>
          prev.map((c) => (c.id === contact.id ? { ...c, next_reach_out: nextReach } : c))
        );
      }
    }
  }

  async function deleteMoment(id: string) {
    setMoments((prev) => prev.filter((m) => m.id !== id));
    await supabase.from("networking_moments").delete().eq("id", id);
  }

  async function addContact() {
    const name = contactForm.name.trim();
    if (!name) return;
    const nextReach = getNextReachOut(today, contactForm.reminder_frequency);
    const optimistic: Contact = {
      id: crypto.randomUUID(),
      user_id: userId,
      goal_id: goal.id,
      name,
      context_note: contactForm.context_note || null,
      goal_category: null,
      reminder_frequency: contactForm.reminder_frequency,
      next_reach_out: nextReach,
      created_at: new Date().toISOString(),
    };
    setContacts((prev) => [optimistic, ...prev]);
    setShowContactForm(false);
    setContactForm({ name: "", context_note: "", reminder_frequency: "monthly" });

    const { error } = await supabase.from("contacts").insert({
      user_id: userId,
      goal_id: goal.id,
      name,
      context_note: contactForm.context_note || null,
      reminder_frequency: contactForm.reminder_frequency,
      next_reach_out: nextReach,
    });
    if (error) setContacts((prev) => prev.filter((c) => c.id !== optimistic.id));
  }

  async function deleteContact(id: string) {
    setContacts((prev) => prev.filter((c) => c.id !== id));
    setExpandedContactId(null);
    await supabase.from("contacts").delete().eq("id", id);
  }

  function prefillFromContact(c: Contact) {
    setMomentForm((f) => ({
      ...f,
      contact_id: c.id,
      person_name: c.name,
    }));
    setShowMomentForm(true);
    setTab("week");
  }

  // ---- Rendering ----
  const { start: weekStart, end: weekEnd } = getWeekRange(new Date());
  const thisWeekMoments = moments.filter((m) => {
    const d = m.completed ? m.completed_date : m.planned_date;
    return d && d >= weekStart && d <= weekEnd;
  });
  const thisWeekCompleted = thisWeekMoments.filter((m) => m.completed).length;
  const completedMoments = moments.filter((m) => m.completed);
  const momentsByWeek: Record<string, NetworkingMoment[]> = {};
  for (const m of completedMoments) {
    const key = `${m.year}-W${String(m.week_year).padStart(2, "0")}`;
    momentsByWeek[key] = momentsByWeek[key] || [];
    momentsByWeek[key].push(m);
  }
  const weekKeys = Object.keys(momentsByWeek).sort().reverse().slice(0, historyLimit);

  return (
    <div>
      {/* Tabs */}
      <div className="flex gap-2 mb-5">
        <button onClick={() => setTab("week")} className={`label-pill cursor-pointer ${tab === "week" ? "bg-black/15" : "bg-black/5"}`}>
          This Week ({thisWeekCompleted}/{target})
        </button>
        <button onClick={() => setTab("contacts")} className={`label-pill cursor-pointer ${tab === "contacts" ? "bg-black/15" : "bg-black/5"}`}>
          Contacts ({contacts.length})
        </button>
        <button onClick={() => setTab("history")} className={`label-pill cursor-pointer ${tab === "history" ? "bg-black/15" : "bg-black/5"}`}>
          History
        </button>
      </div>

      {/* This Week tab */}
      {tab === "week" && (
        <div>
          <p className="text-[13px] opacity-60 mb-4">
            Goal: {target} moments this week · {thisWeekCompleted} completed
          </p>

          {!showMomentForm && (
            <button
              onClick={() => setShowMomentForm(true)}
              className="w-full py-3 mb-4 text-[14px] font-medium rounded-[14px] bg-black/15 hover:bg-black/22 transition-colors"
            >
              + Log or plan a moment
            </button>
          )}

          {showMomentForm && (
            <div className="mb-5 p-4 rounded-[14px] bg-black/5">
              <input
                value={momentForm.person_name}
                onChange={(e) => {
                  const v = e.target.value;
                  const match = contacts.find((c) => c.name.toLowerCase() === v.toLowerCase());
                  setMomentForm((f) => ({
                    ...f,
                    person_name: v,
                    contact_id: match ? match.id : "",
                  }));
                }}
                placeholder="Person name"
                className="w-full px-3 py-2.5 text-[15px] mb-2"
                autoFocus
                list="contact-suggestions"
              />
              <datalist id="contact-suggestions">
                {contacts.map((c) => (
                  <option key={c.id} value={c.name} />
                ))}
              </datalist>

              <div className="flex gap-2 flex-wrap mb-2">
                {MOMENT_TYPES.map((t) => (
                  <button
                    key={t.id}
                    onClick={() => setMomentForm((f) => ({ ...f, moment_type: t.id }))}
                    className={`label-pill cursor-pointer ${momentForm.moment_type === t.id ? "bg-black/15" : "bg-black/5"}`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              <div className="flex gap-2 mb-2">
                <button
                  onClick={() => setMomentForm((f) => ({ ...f, completed: true }))}
                  className={`label-pill cursor-pointer flex-1 ${momentForm.completed ? "bg-black/15" : "bg-black/5"}`}
                >
                  Completed
                </button>
                <button
                  onClick={() => setMomentForm((f) => ({ ...f, completed: false }))}
                  className={`label-pill cursor-pointer flex-1 ${!momentForm.completed ? "bg-black/15" : "bg-black/5"}`}
                >
                  Planned
                </button>
              </div>

              <input
                type="date"
                value={momentForm.planned_date}
                onChange={(e) => setMomentForm((f) => ({ ...f, planned_date: e.target.value }))}
                className="w-full px-3 py-2.5 text-[14px] mb-2"
              />

              <textarea
                value={momentForm.note}
                onChange={(e) => setMomentForm((f) => ({ ...f, note: e.target.value }))}
                placeholder="Notes"
                className="w-full px-3 py-2.5 text-[14px] min-h-[60px] resize-none mb-2"
              />

              <input
                value={momentForm.next_action}
                onChange={(e) => setMomentForm((f) => ({ ...f, next_action: e.target.value }))}
                placeholder="Next action (optional)"
                className="w-full px-3 py-2.5 text-[14px] mb-2"
              />

              {momentForm.next_action && (
                <input
                  type="date"
                  value={momentForm.next_action_date}
                  onChange={(e) => setMomentForm((f) => ({ ...f, next_action_date: e.target.value }))}
                  className="w-full px-3 py-2.5 text-[14px] mb-3"
                  placeholder="When"
                />
              )}

              <div className="flex gap-2">
                <button
                  onClick={addMoment}
                  disabled={!momentForm.person_name.trim()}
                  className="label-pill bg-black/22 cursor-pointer disabled:opacity-30 font-semibold"
                >
                  Save
                </button>
                <button
                  onClick={() => setShowMomentForm(false)}
                  className="label-pill bg-black/5 cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          {/* This week's moments */}
          <div className="space-y-2">
            {thisWeekMoments.map((m) => (
              <div key={m.id} className={`p-4 rounded-[14px] ${m.completed ? "bg-black/5" : "bg-black/8"}`}>
                <div className="flex items-start gap-3">
                  <button
                    onClick={() => !m.completed && completeMoment(m)}
                    disabled={m.completed}
                    className={`mt-0.5 w-5 h-5 flex-shrink-0 rounded-[4px] border-2 transition-all duration-200 ${m.completed ? "bg-[#1a1a1a] border-[#1a1a1a]" : "border-black/25 hover:border-black/45"}`}
                  />
                  <div className="flex-1 min-w-0">
                    <p className={`text-[15px] ${m.completed ? "line-through opacity-60" : "font-medium"}`}>
                      {m.person_name}
                    </p>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="text-[11px] opacity-45">
                        {MOMENT_TYPES.find((t) => t.id === m.moment_type)?.label}
                      </span>
                      {(m.completed_date || m.planned_date) && (
                        <span className="text-[11px] opacity-35">
                          {formatDateHuman((m.completed_date || m.planned_date)!)}
                        </span>
                      )}
                    </div>
                    {m.note && <p className="text-[12px] opacity-55 mt-1">{m.note}</p>}
                    {m.next_action && (
                      <p className="text-[12px] opacity-55 mt-1">
                        → {m.next_action}
                        {m.next_action_date && ` (${formatDateHuman(m.next_action_date)})`}
                      </p>
                    )}
                  </div>
                  <button
                    onClick={() => deleteMoment(m.id)}
                    className="w-8 h-8 flex items-center justify-center text-[16px] opacity-25 hover:opacity-60 rounded-[8px] hover:bg-black/8"
                  >
                    x
                  </button>
                </div>
              </div>
            ))}
            {thisWeekMoments.length === 0 && !showMomentForm && (
              <p className="text-[14px] opacity-35 text-center">No moments this week yet.</p>
            )}
          </div>
        </div>
      )}

      {/* Contacts tab */}
      {tab === "contacts" && (
        <div>
          {!showContactForm && (
            <button
              onClick={() => setShowContactForm(true)}
              className="w-full py-3 mb-4 text-[14px] font-medium rounded-[14px] bg-black/15 hover:bg-black/22 transition-colors"
            >
              + Add contact
            </button>
          )}

          {showContactForm && (
            <div className="mb-5 p-4 rounded-[14px] bg-black/5">
              <input
                value={contactForm.name}
                onChange={(e) => setContactForm((f) => ({ ...f, name: e.target.value }))}
                placeholder="Name"
                className="w-full px-3 py-2.5 text-[15px] mb-2"
                autoFocus
              />
              <input
                value={contactForm.context_note}
                onChange={(e) => setContactForm((f) => ({ ...f, context_note: e.target.value }))}
                placeholder="Context (VP Design at Google, etc.)"
                className="w-full px-3 py-2.5 text-[14px] mb-2"
              />
              <select
                value={contactForm.reminder_frequency}
                onChange={(e) =>
                  setContactForm((f) => ({ ...f, reminder_frequency: e.target.value as ReminderFrequency }))
                }
                className="w-full px-3 py-2.5 text-[13px] mb-3"
              >
                <option value="2_weeks">Every 2 weeks</option>
                <option value="monthly">Monthly</option>
                <option value="quarterly">Quarterly</option>
              </select>
              <div className="flex gap-2">
                <button
                  onClick={addContact}
                  disabled={!contactForm.name.trim()}
                  className="label-pill bg-black/22 cursor-pointer disabled:opacity-30 font-semibold"
                >
                  Save
                </button>
                <button onClick={() => setShowContactForm(false)} className="label-pill bg-black/5 cursor-pointer">
                  Cancel
                </button>
              </div>
            </div>
          )}

          <div className="space-y-2">
            {contacts
              .slice()
              .sort((a, b) => {
                const order = { overdue: 0, due_soon: 1, good: 2 };
                return order[getStatus(a.next_reach_out)] - order[getStatus(b.next_reach_out)];
              })
              .map((contact) => {
                const status = getStatus(contact.next_reach_out);
                const isExpanded = expandedContactId === contact.id;
                return (
                  <div key={contact.id} className="rounded-[14px] bg-black/5 overflow-hidden">
                    <button
                      onClick={() => {
                        if (isExpanded) {
                          setExpandedContactId(null);
                        } else {
                          setExpandedContactId(contact.id);
                          if (!interactions[contact.id]) loadInteractions(contact.id);
                        }
                      }}
                      className="w-full p-4 text-left"
                    >
                      <div className="flex items-center gap-3">
                        <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: STATUS_COLORS[status] }} />
                        <div className="flex-1 min-w-0">
                          <p className="text-[16px] font-medium">{contact.name}</p>
                          {contact.context_note && <p className="text-[13px] opacity-45 truncate">{contact.context_note}</p>}
                        </div>
                        {contact.next_reach_out && (
                          <span className="text-[11px] opacity-40 flex-shrink-0">
                            {status === "overdue" ? "Overdue" : status === "due_soon" ? "Due soon" : formatDateHuman(contact.next_reach_out)}
                          </span>
                        )}
                      </div>
                    </button>
                    {isExpanded && (
                      <div className="px-4 pb-4 border-t border-black/8">
                        <div className="flex gap-3 mt-3 mb-3 text-[12px] opacity-45">
                          <span>{FREQ_LABELS[contact.reminder_frequency]}</span>
                        </div>
                        <button
                          onClick={() => prefillFromContact(contact)}
                          className="label-pill bg-black/10 cursor-pointer mb-3"
                        >
                          Log moment with {contact.name}
                        </button>
                        <div className="space-y-1.5 mb-3">
                          {(interactions[contact.id] || []).slice(0, 10).map((i) => (
                            <div key={i.id} className="text-[13px]">
                              <span className="opacity-40">{formatDateHuman(i.interaction_date)}</span>
                              {i.note && <span className="ml-2 opacity-65">{i.note}</span>}
                            </div>
                          ))}
                          {(interactions[contact.id] || []).length === 0 && (
                            <p className="text-[12px] opacity-30">No interactions yet</p>
                          )}
                        </div>
                        <button
                          onClick={() => deleteContact(contact.id)}
                          className="text-[11px] opacity-25 hover:opacity-50 transition-opacity"
                        >
                          Remove contact
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
          </div>

          {contacts.length === 0 && !showContactForm && (
            <p className="text-[14px] opacity-35 text-center mt-4">No contacts yet.</p>
          )}
        </div>
      )}

      {/* History tab */}
      {tab === "history" && (
        <div>
          {weekKeys.map((wk) => {
            const weekMoments = momentsByWeek[wk];
            return (
              <div key={wk} className="mb-5">
                <div className="flex items-baseline justify-between mb-2">
                  <p className="text-[13px] font-medium opacity-65">{wk}</p>
                  <p className="text-[11px] opacity-40">
                    {weekMoments.length} of {target} moments
                  </p>
                </div>
                <div className="space-y-1.5">
                  {weekMoments.map((m) => (
                    <div key={m.id} className="p-3 rounded-[12px] bg-black/8">
                      <div className="flex items-baseline gap-2">
                        <span className="text-[14px] font-medium">{m.person_name}</span>
                        <span className="text-[11px] opacity-45">
                          {MOMENT_TYPES.find((t) => t.id === m.moment_type)?.label}
                        </span>
                        <span className="text-[11px] opacity-35 ml-auto">
                          {m.completed_date ? formatDateHuman(m.completed_date) : ""}
                        </span>
                      </div>
                      {m.note && <p className="text-[12px] opacity-55 mt-0.5">{m.note}</p>}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
          {weekKeys.length === 0 && (
            <p className="text-[14px] opacity-35 text-center">No history yet.</p>
          )}
          {Object.keys(momentsByWeek).length > historyLimit && (
            <button
              onClick={() => setHistoryLimit((n) => n + 12)}
              className="w-full py-3 text-[13px] opacity-40 hover:opacity-60 transition-opacity text-center"
            >
              Load more
            </button>
          )}
        </div>
      )}
    </div>
  );
}
