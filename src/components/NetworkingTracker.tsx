"use client";

import { useState, useEffect, useCallback } from "react";
import { createClient } from "@/lib/supabase";
import {
  formatDateISO,
  formatDateHuman,
  getISOWeekNumber,
  getISOWeekYear,
  getWeekRange,
} from "@/lib/dates";
import { getSetting } from "@/lib/card-settings";
import { getNextReachOut, getStatus, FREQ_LABELS, type ContactStatus } from "@/lib/contacts";
import { COLORS, RAMP } from "@/lib/type-scale";
import EditorialLabel from "./editorial/EditorialLabel";
import type {
  Contact,
  ContactInteraction,
  NetworkingMoment,
  MomentType,
  ReminderFrequency,
  Goal,
} from "@/lib/types";
import AnimatedNumber from "./AnimatedNumber";

// Editorial-keyed status indicators (replaces dark-theme palette from lib/contacts.ts)
const EDITORIAL_STATUS: Record<ContactStatus, { fill: string; opacity: number }> = {
  overdue: { fill: COLORS.blue, opacity: 1 },
  due_soon: { fill: COLORS.blue, opacity: 0.5 },
  good: { fill: "transparent", opacity: 1 },
};

function StatusDot({ status }: { status: ContactStatus }) {
  const s = EDITORIAL_STATUS[status];
  return (
    <span
      aria-hidden
      style={{
        display: "inline-block",
        width: 10,
        height: 10,
        flexShrink: 0,
        borderRadius: "50%",
        background: s.fill,
        border: s.fill === "transparent" ? `1.5px solid ${COLORS.blue}` : "none",
        opacity: s.opacity,
      }}
    />
  );
}

const MOMENT_TYPES: { id: MomentType; label: string }[] = [
  { id: "in_person", label: "In-person" },
  { id: "call", label: "Call" },
  { id: "email", label: "Email" },
  { id: "text", label: "Text" },
  { id: "dm", label: "DM" },
  { id: "event", label: "Event" },
  { id: "other", label: "Other" },
];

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
      <EditorialLabel>Network</EditorialLabel>
      <div style={{ display: "flex", alignItems: "baseline", gap: 6, marginTop: 8, marginBottom: 10 }}>
        <AnimatedNumber value={thisWeekCompleted} className="" style={summaryStat} />
        <span style={{ fontSize: RAMP.sm, opacity: 0.5, fontVariantNumeric: "tabular-nums" }}>
          /{target} this week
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
            width: `${pct}%`,
            height: "100%",
            background: COLORS.blue,
            transition: "width 500ms",
          }}
        />
      </div>
      {upcomingPlanned && (
        <p style={{ fontSize: RAMP.xs, color: COLORS.blue, opacity: 0.7, margin: 0 }}>
          Next: {upcomingPlanned.person_name}
          {upcomingPlanned.planned_date && ` · ${formatDateHuman(upcomingPlanned.planned_date)}`}
        </p>
      )}
      {overdue > 0 && (
        <p style={{ fontSize: RAMP.xs, color: COLORS.blue, margin: "6px 0 0", display: "flex", alignItems: "center", gap: 6 }}>
          <StatusDot status="overdue" />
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
    const plannedDate = momentForm.planned_date;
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
      <div style={{ display: "flex", gap: 8, marginBottom: 20 }}>
        <button onClick={() => setTab("week")} style={pillButton(tab === "week")}>
          This Week ({thisWeekCompleted}/{target})
        </button>
        <button onClick={() => setTab("contacts")} style={pillButton(tab === "contacts")}>
          Contacts ({contacts.length})
        </button>
        <button onClick={() => setTab("history")} style={pillButton(tab === "history")}>
          History
        </button>
      </div>

      {/* This Week tab */}
      {tab === "week" && (
        <div>
          <p style={{ fontSize: RAMP.xs, opacity: 0.7, margin: "0 0 16px", fontVariantNumeric: "tabular-nums" }}>
            Goal: {target} moments this week · {thisWeekCompleted} completed
          </p>

          {!showMomentForm && (
            <button
              onClick={() => setShowMomentForm(true)}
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
              + Log or plan a moment
            </button>
          )}

          {showMomentForm && (
            <div style={{ marginBottom: 24, padding: 16, border: `1px solid ${COLORS.blue}` }}>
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
                style={{ ...inputStyle, marginBottom: 8 }}
                autoFocus
                list="contact-suggestions"
              />
              <datalist id="contact-suggestions">
                {contacts.map((c) => (
                  <option key={c.id} value={c.name} />
                ))}
              </datalist>

              <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 8 }}>
                {MOMENT_TYPES.map((t) => (
                  <button
                    key={t.id}
                    onClick={() => setMomentForm((f) => ({ ...f, moment_type: t.id }))}
                    style={pillButton(momentForm.moment_type === t.id)}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              <div style={{ display: "flex", gap: 6, marginBottom: 8 }}>
                <button
                  onClick={() => setMomentForm((f) => ({ ...f, completed: true }))}
                  style={pillButton(momentForm.completed, { flex: 1 })}
                >
                  Completed
                </button>
                <button
                  onClick={() => setMomentForm((f) => ({ ...f, completed: false }))}
                  style={pillButton(!momentForm.completed, { flex: 1 })}
                >
                  Planned
                </button>
              </div>

              <input
                type="date"
                value={momentForm.planned_date}
                onChange={(e) => setMomentForm((f) => ({ ...f, planned_date: e.target.value }))}
                style={{ ...inputStyle, marginBottom: 8 }}
              />

              <textarea
                value={momentForm.note}
                onChange={(e) => setMomentForm((f) => ({ ...f, note: e.target.value }))}
                placeholder="Notes"
                style={{ ...inputStyle, minHeight: 60, resize: "none", marginBottom: 8 }}
              />

              <input
                value={momentForm.next_action}
                onChange={(e) => setMomentForm((f) => ({ ...f, next_action: e.target.value }))}
                placeholder="Next action (optional)"
                style={{ ...inputStyle, marginBottom: 8 }}
              />

              {momentForm.next_action && (
                <input
                  type="date"
                  value={momentForm.next_action_date}
                  onChange={(e) => setMomentForm((f) => ({ ...f, next_action_date: e.target.value }))}
                  style={{ ...inputStyle, marginBottom: 12 }}
                />
              )}

              <div style={{ display: "flex", gap: 8 }}>
                <button
                  onClick={addMoment}
                  disabled={!momentForm.person_name.trim()}
                  style={{ ...primaryButton, opacity: momentForm.person_name.trim() ? 1 : 0.3, cursor: momentForm.person_name.trim() ? "pointer" : "not-allowed" }}
                >
                  Save
                </button>
                <button onClick={() => setShowMomentForm(false)} style={pillButton(false)}>
                  Cancel
                </button>
              </div>
            </div>
          )}

          <div>
            {thisWeekMoments.map((m, i) => (
              <div
                key={m.id}
                style={{
                  padding: "14px 0",
                  borderBottom: i === thisWeekMoments.length - 1 ? "none" : `1px solid ${COLORS.blue}`,
                  opacity: m.completed ? 0.65 : 1,
                }}
              >
                <div style={{ display: "flex", alignItems: "flex-start", gap: 12 }}>
                  <button
                    onClick={() => !m.completed && completeMoment(m)}
                    disabled={m.completed}
                    aria-label={m.completed ? "Completed" : "Mark completed"}
                    style={{
                      marginTop: 2,
                      width: 18,
                      height: 18,
                      flexShrink: 0,
                      border: `1.5px solid ${COLORS.blue}`,
                      background: m.completed ? COLORS.blue : "transparent",
                      cursor: m.completed ? "default" : "pointer",
                      padding: 0,
                      borderRadius: 0,
                    }}
                  />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p
                      style={{
                        fontSize: RAMP.sm,
                        margin: 0,
                        textDecoration: m.completed ? "line-through" : "none",
                        fontWeight: m.completed ? 400 : 500,
                        lineHeight: 1.35,
                      }}
                    >
                      {m.person_name}
                    </p>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 4 }}>
                      <span style={{ fontSize: RAMP.xs, opacity: 0.6 }}>
                        {MOMENT_TYPES.find((t) => t.id === m.moment_type)?.label}
                      </span>
                      {(m.completed_date || m.planned_date) && (
                        <span style={{ fontSize: RAMP.xs, opacity: 0.45, fontVariantNumeric: "tabular-nums" }}>
                          {formatDateHuman((m.completed_date || m.planned_date)!)}
                        </span>
                      )}
                    </div>
                    {m.note && (
                      <p style={{ fontSize: RAMP.xs, opacity: 0.65, margin: "6px 0 0", lineHeight: 1.4 }}>
                        {m.note}
                      </p>
                    )}
                    {m.next_action && (
                      <p style={{ fontSize: RAMP.xs, opacity: 0.65, margin: "4px 0 0" }}>
                        → {m.next_action}
                        {m.next_action_date && ` (${formatDateHuman(m.next_action_date)})`}
                      </p>
                    )}
                  </div>
                  <button
                    onClick={() => deleteMoment(m.id)}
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
                      flexShrink: 0,
                    }}
                    className="hover:opacity-100 transition-opacity"
                  >
                    ×
                  </button>
                </div>
              </div>
            ))}
            {thisWeekMoments.length === 0 && !showMomentForm && (
              <p style={{ fontSize: RAMP.sm, opacity: 0.45, textAlign: "center" }}>
                No moments this week yet.
              </p>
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
              + Add contact
            </button>
          )}

          {showContactForm && (
            <div style={{ marginBottom: 24, padding: 16, border: `1px solid ${COLORS.blue}` }}>
              <input
                value={contactForm.name}
                onChange={(e) => setContactForm((f) => ({ ...f, name: e.target.value }))}
                placeholder="Name"
                style={{ ...inputStyle, marginBottom: 8 }}
                autoFocus
              />
              <input
                value={contactForm.context_note}
                onChange={(e) => setContactForm((f) => ({ ...f, context_note: e.target.value }))}
                placeholder="Context (VP Design at Google, etc.)"
                style={{ ...inputStyle, marginBottom: 8 }}
              />
              <select
                value={contactForm.reminder_frequency}
                onChange={(e) =>
                  setContactForm((f) => ({ ...f, reminder_frequency: e.target.value as ReminderFrequency }))
                }
                style={{ ...inputStyle, marginBottom: 12 }}
              >
                <option value="2_weeks">Every 2 weeks</option>
                <option value="monthly">Monthly</option>
                <option value="quarterly">Quarterly</option>
              </select>
              <div style={{ display: "flex", gap: 8 }}>
                <button
                  onClick={addContact}
                  disabled={!contactForm.name.trim()}
                  style={{ ...primaryButton, opacity: contactForm.name.trim() ? 1 : 0.3, cursor: contactForm.name.trim() ? "pointer" : "not-allowed" }}
                >
                  Save
                </button>
                <button onClick={() => setShowContactForm(false)} style={pillButton(false)}>
                  Cancel
                </button>
              </div>
            </div>
          )}

          <div>
            {contacts
              .slice()
              .sort((a, b) => {
                const order = { overdue: 0, due_soon: 1, good: 2 };
                return order[getStatus(a.next_reach_out)] - order[getStatus(b.next_reach_out)];
              })
              .map((contact, i, arr) => {
                const status = getStatus(contact.next_reach_out);
                const isExpanded = expandedContactId === contact.id;
                return (
                  <div
                    key={contact.id}
                    style={{
                      borderBottom: i === arr.length - 1 ? "none" : `1px solid ${COLORS.blue}`,
                    }}
                  >
                    <button
                      onClick={() => {
                        if (isExpanded) {
                          setExpandedContactId(null);
                        } else {
                          setExpandedContactId(contact.id);
                          if (!interactions[contact.id]) loadInteractions(contact.id);
                        }
                      }}
                      style={{
                        width: "100%",
                        padding: "16px 0",
                        background: "transparent",
                        border: "none",
                        color: COLORS.blue,
                        cursor: "pointer",
                        textAlign: "left",
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                        <StatusDot status={status} />
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <p style={{ fontSize: RAMP.sm, fontWeight: 500, margin: 0 }}>
                            {contact.name}
                          </p>
                          {contact.context_note && (
                            <p
                              style={{
                                fontSize: RAMP.xs,
                                opacity: 0.55,
                                margin: "2px 0 0",
                                overflow: "hidden",
                                textOverflow: "ellipsis",
                                whiteSpace: "nowrap",
                              }}
                            >
                              {contact.context_note}
                            </p>
                          )}
                        </div>
                        {contact.next_reach_out && (
                          <span
                            style={{
                              fontSize: RAMP.xs,
                              opacity: 0.55,
                              flexShrink: 0,
                              fontVariantNumeric: "tabular-nums",
                            }}
                          >
                            {status === "overdue"
                              ? "Overdue"
                              : status === "due_soon"
                                ? "Due soon"
                                : formatDateHuman(contact.next_reach_out)}
                          </span>
                        )}
                      </div>
                    </button>
                    {isExpanded && (
                      <div style={{ paddingLeft: 22, paddingBottom: 16 }}>
                        <p style={{ fontSize: RAMP.xs, opacity: 0.55, margin: "0 0 10px" }}>
                          {FREQ_LABELS[contact.reminder_frequency]}
                        </p>
                        <button
                          onClick={() => prefillFromContact(contact)}
                          style={{ ...pillButton(false), marginBottom: 12 }}
                        >
                          Log moment with {contact.name}
                        </button>
                        <div>
                          {(interactions[contact.id] || []).slice(0, 10).map((it) => (
                            <div
                              key={it.id}
                              style={{ fontSize: RAMP.xs, opacity: 0.8, padding: "4px 0" }}
                            >
                              <span style={{ opacity: 0.55, fontVariantNumeric: "tabular-nums" }}>
                                {formatDateHuman(it.interaction_date)}
                              </span>
                              {it.note && <span style={{ marginLeft: 8 }}>{it.note}</span>}
                            </div>
                          ))}
                          {(interactions[contact.id] || []).length === 0 && (
                            <p style={{ fontSize: RAMP.xs, opacity: 0.4, margin: 0 }}>
                              No interactions yet
                            </p>
                          )}
                        </div>
                        <button
                          onClick={() => deleteContact(contact.id)}
                          style={{
                            marginTop: 12,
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
                          Remove contact
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
          </div>

          {contacts.length === 0 && !showContactForm && (
            <p style={{ fontSize: RAMP.sm, opacity: 0.45, textAlign: "center", marginTop: 16 }}>
              No contacts yet.
            </p>
          )}
        </div>
      )}

      {/* History tab */}
      {tab === "history" && (
        <div>
          {weekKeys.map((wk) => {
            const weekMoments = momentsByWeek[wk];
            return (
              <div key={wk} style={{ marginBottom: 24 }}>
                <div
                  style={{
                    display: "flex",
                    alignItems: "baseline",
                    justifyContent: "space-between",
                    marginBottom: 8,
                  }}
                >
                  <p style={{ fontSize: RAMP.xs, fontWeight: 500, opacity: 0.75, margin: 0, fontVariantNumeric: "tabular-nums" }}>
                    {wk}
                  </p>
                  <p style={{ fontSize: RAMP.xs, opacity: 0.5, margin: 0, fontVariantNumeric: "tabular-nums" }}>
                    {weekMoments.length} of {target} moments
                  </p>
                </div>
                <div>
                  {weekMoments.map((m, i) => (
                    <div
                      key={m.id}
                      style={{
                        padding: "8px 0",
                        borderBottom: i === weekMoments.length - 1 ? "none" : `1px solid ${COLORS.blue}`,
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
                        <span style={{ fontSize: RAMP.sm, fontWeight: 500 }}>{m.person_name}</span>
                        <span style={{ fontSize: RAMP.xs, opacity: 0.55 }}>
                          {MOMENT_TYPES.find((t) => t.id === m.moment_type)?.label}
                        </span>
                        <span style={{ fontSize: RAMP.xs, opacity: 0.45, marginLeft: "auto", fontVariantNumeric: "tabular-nums" }}>
                          {m.completed_date ? formatDateHuman(m.completed_date) : ""}
                        </span>
                      </div>
                      {m.note && (
                        <p style={{ fontSize: RAMP.xs, opacity: 0.65, margin: "4px 0 0", lineHeight: 1.4 }}>
                          {m.note}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
          {weekKeys.length === 0 && (
            <p style={{ fontSize: RAMP.sm, opacity: 0.45, textAlign: "center" }}>
              No history yet.
            </p>
          )}
          {Object.keys(momentsByWeek).length > historyLimit && (
            <button
              onClick={() => setHistoryLimit((n) => n + 12)}
              style={{
                width: "100%",
                padding: "12px 0",
                fontSize: RAMP.xs,
                color: COLORS.blue,
                opacity: 0.6,
                background: "transparent",
                border: "none",
                cursor: "pointer",
                textAlign: "center",
              }}
              className="hover:opacity-100 transition-opacity"
            >
              Load more
            </button>
          )}
        </div>
      )}
    </div>
  );
}
