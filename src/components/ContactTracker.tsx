"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase";
import { formatDateISO, formatDateHuman } from "@/lib/dates";
import type {
  Contact,
  ContactInteraction,
  ReminderFrequency,
} from "@/lib/types";
import AnimatedNumber from "./AnimatedNumber";
import { CardLabel } from "./BentoCard";

function getNextReachOut(fromDate: string, freq: ReminderFrequency): string {
  const d = new Date(fromDate + "T00:00:00");
  switch (freq) {
    case "2_weeks":
      d.setDate(d.getDate() + 14);
      break;
    case "monthly":
      d.setMonth(d.getMonth() + 1);
      break;
    case "quarterly":
      d.setMonth(d.getMonth() + 3);
      break;
  }
  return formatDateISO(d);
}

function getStatus(
  nextReachOut: string | null
): "overdue" | "due_soon" | "good" {
  if (!nextReachOut) return "good";
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(nextReachOut + "T00:00:00");
  const diffDays = Math.ceil(
    (target.getTime() - today.getTime()) / 86400000
  );
  if (diffDays < 0) return "overdue";
  if (diffDays <= 3) return "due_soon";
  return "good";
}

const STATUS_COLORS = {
  overdue: "#E85D3A",
  due_soon: "#FFE500",
  good: "#4CAF50",
};

const FREQ_LABELS: Record<ReminderFrequency, string> = {
  "2_weeks": "Every 2 weeks",
  monthly: "Monthly",
  quarterly: "Quarterly",
};

export function ContactTrackerCard({
  contacts,
}: {
  contacts: Contact[];
}) {
  const overdue = contacts.filter(
    (c) => getStatus(c.next_reach_out) === "overdue"
  ).length;
  const dueSoon = contacts.filter(
    (c) => getStatus(c.next_reach_out) === "due_soon"
  ).length;
  const good = contacts.filter(
    (c) => getStatus(c.next_reach_out) === "good"
  ).length;

  return (
    <div>
      <CardLabel variant="network">Contacts</CardLabel>
      {overdue > 0 ? (
        <>
          <AnimatedNumber value={overdue} className="stat-number" />
          <p className="card-subtitle">overdue</p>
        </>
      ) : (
        <>
          <AnimatedNumber value={contacts.length} className="stat-number" />
          <p className="card-subtitle">
            {contacts.length === 0 ? "no contacts yet" : "all caught up"}
          </p>
        </>
      )}
      {contacts.length > 0 && (
        <div className="flex gap-1.5 mt-3">
          {overdue > 0 && (
            <span className="flex items-center gap-1 text-[10px] opacity-60">
              <span
                className="w-2 h-2 rounded-full"
                style={{ backgroundColor: STATUS_COLORS.overdue }}
              />
              {overdue}
            </span>
          )}
          {dueSoon > 0 && (
            <span className="flex items-center gap-1 text-[10px] opacity-60">
              <span
                className="w-2 h-2 rounded-full"
                style={{ backgroundColor: STATUS_COLORS.due_soon }}
              />
              {dueSoon}
            </span>
          )}
          {good > 0 && (
            <span className="flex items-center gap-1 text-[10px] opacity-60">
              <span
                className="w-2 h-2 rounded-full"
                style={{ backgroundColor: STATUS_COLORS.good }}
              />
              {good}
            </span>
          )}
        </div>
      )}
    </div>
  );
}

export function ContactTrackerDetail({ userId }: { userId: string }) {
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [interactions, setInteractions] = useState<
    Record<string, ContactInteraction[]>
  >({});
  const [showAdd, setShowAdd] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [logNote, setLogNote] = useState("");
  const [form, setForm] = useState({
    name: "",
    context_note: "",
    goal_category: "all",
    reminder_frequency: "monthly" as ReminderFrequency,
    note: "",
  });
  const supabase = createClient();

  useEffect(() => {
    supabase
      .from("contacts")
      .select("*")
      .eq("user_id", userId)
      .order("next_reach_out", { ascending: true, nullsFirst: false })
      .then(({ data }: any) => {
        if (data) setContacts(data);
      });
  }, [supabase, userId]);

  async function loadInteractions(contactId: string) {
    const { data } = await supabase
      .from("contact_interactions")
      .select("*")
      .eq("contact_id", contactId)
      .order("interaction_date", { ascending: false });
    if (data)
      setInteractions((prev) => ({ ...prev, [contactId]: data }));
  }

  async function addContact() {
    if (!form.name.trim()) return;
    const today = formatDateISO(new Date());
    const nextReachOut = getNextReachOut(today, form.reminder_frequency);

    const optimistic: Contact = {
      id: crypto.randomUUID(),
      user_id: userId,
      name: form.name,
      context_note: form.context_note || null,
      goal_category: form.goal_category,
      reminder_frequency: form.reminder_frequency,
      next_reach_out: nextReachOut,
      created_at: new Date().toISOString(),
    };
    setContacts((prev) => [optimistic, ...prev]);
    setShowAdd(false);

    const { error } = await supabase.from("contacts").insert({
      user_id: userId,
      name: form.name,
      context_note: form.context_note || null,
      goal_category: form.goal_category,
      reminder_frequency: form.reminder_frequency,
      next_reach_out: nextReachOut,
    });

    if (error) {
      setContacts((prev) => prev.filter((c) => c.id !== optimistic.id));
    }

    // Log initial note as first interaction if provided
    if (!error && form.note.trim()) {
      await supabase.from("contact_interactions").insert({
        contact_id: optimistic.id,
        user_id: userId,
        interaction_date: today,
        note: form.note,
      });
    }

    setForm({
      name: "",
      context_note: "",
      goal_category: "all",
      reminder_frequency: "monthly",
      note: "",
    });
  }

  async function logInteraction(contact: Contact) {
    const today = formatDateISO(new Date());
    const nextReachOut = getNextReachOut(today, contact.reminder_frequency);

    // Add interaction
    const optimisticInteraction: ContactInteraction = {
      id: crypto.randomUUID(),
      contact_id: contact.id,
      user_id: userId,
      interaction_date: today,
      note: logNote || null,
      created_at: new Date().toISOString(),
    };
    setInteractions((prev) => ({
      ...prev,
      [contact.id]: [
        optimisticInteraction,
        ...(prev[contact.id] || []),
      ],
    }));

    // Update contact's next reach out
    setContacts((prev) =>
      prev.map((c) =>
        c.id === contact.id ? { ...c, next_reach_out: nextReachOut } : c
      )
    );
    setLogNote("");

    await supabase.from("contact_interactions").insert({
      contact_id: contact.id,
      user_id: userId,
      interaction_date: today,
      note: logNote || null,
    });

    await supabase
      .from("contacts")
      .update({ next_reach_out: nextReachOut })
      .eq("id", contact.id);
  }

  // Sort: overdue first, then due_soon, then good
  const sorted = [...contacts].sort((a, b) => {
    const statusOrder = { overdue: 0, due_soon: 1, good: 2 };
    const sa = statusOrder[getStatus(a.next_reach_out)];
    const sb = statusOrder[getStatus(b.next_reach_out)];
    return sa - sb;
  });

  return (
    <div>
      {/* Add button */}
      {!showAdd && (
        <button
          onClick={() => setShowAdd(true)}
          className="w-full py-3 mb-4 text-[14px] font-medium rounded-[14px] bg-black/8 transition-colors hover:bg-black/12"
        >
          + Add contact
        </button>
      )}

      {/* Add form */}
      {showAdd && (
        <div className="mb-5 p-4 rounded-[14px] bg-black/5">
          <input
            value={form.name}
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            placeholder="Name"
            className="w-full px-3 py-2.5 text-[15px] mb-2"
            autoFocus
          />
          <input
            value={form.context_note}
            onChange={(e) =>
              setForm((f) => ({ ...f, context_note: e.target.value }))
            }
            placeholder="Context (VP Design at Google, etc.)"
            className="w-full px-3 py-2.5 text-[14px] mb-2"
          />
          <div className="flex gap-2 mb-2">
            <select
              value={form.goal_category}
              onChange={(e) =>
                setForm((f) => ({ ...f, goal_category: e.target.value }))
              }
              className="flex-1 px-3 py-2.5 text-[13px]"
            >
              <option value="all">All goals</option>
              <option value="career">Career</option>
              <option value="donkey">Donkey</option>
              <option value="casa_brulosa">Casa Brulosa</option>
            </select>
            <select
              value={form.reminder_frequency}
              onChange={(e) =>
                setForm((f) => ({
                  ...f,
                  reminder_frequency: e.target.value as ReminderFrequency,
                }))
              }
              className="flex-1 px-3 py-2.5 text-[13px]"
            >
              <option value="2_weeks">Every 2 weeks</option>
              <option value="monthly">Monthly</option>
              <option value="quarterly">Quarterly</option>
            </select>
          </div>
          <input
            value={form.note}
            onChange={(e) => setForm((f) => ({ ...f, note: e.target.value }))}
            placeholder="Initial note (optional)"
            className="w-full px-3 py-2.5 text-[14px] mb-3"
          />
          <div className="flex gap-2">
            <button
              onClick={addContact}
              disabled={!form.name.trim()}
              className="label-pill bg-black/12 cursor-pointer disabled:opacity-30"
            >
              Save
            </button>
            <button
              onClick={() => setShowAdd(false)}
              className="label-pill bg-black/5 cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Contact list */}
      <div className="space-y-2">
        {sorted.map((contact) => {
          const status = getStatus(contact.next_reach_out);
          const isExpanded = expandedId === contact.id;

          return (
            <div key={contact.id} className="rounded-[14px] bg-black/5 overflow-hidden">
              <button
                onClick={() => {
                  if (isExpanded) {
                    setExpandedId(null);
                  } else {
                    setExpandedId(contact.id);
                    if (!interactions[contact.id])
                      loadInteractions(contact.id);
                  }
                }}
                className="w-full p-4 text-left"
              >
                <div className="flex items-center gap-3">
                  <span
                    className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                    style={{ backgroundColor: STATUS_COLORS[status] }}
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-[16px] font-medium">{contact.name}</p>
                    {contact.context_note && (
                      <p className="text-[13px] opacity-45 truncate">
                        {contact.context_note}
                      </p>
                    )}
                  </div>
                  {contact.next_reach_out && (
                    <span className="text-[11px] opacity-40 flex-shrink-0">
                      {status === "overdue"
                        ? "Overdue"
                        : status === "due_soon"
                          ? "Due soon"
                          : formatDateHuman(contact.next_reach_out)}
                    </span>
                  )}
                </div>
              </button>

              {/* Expanded detail */}
              {isExpanded && (
                <div className="px-4 pb-4 border-t border-black/8">
                  <div className="flex gap-4 mt-3 mb-3 text-[12px] opacity-45">
                    <span>{FREQ_LABELS[contact.reminder_frequency]}</span>
                    {contact.goal_category && (
                      <span>{contact.goal_category}</span>
                    )}
                  </div>

                  {/* Log interaction */}
                  <div className="flex gap-2 mb-4">
                    <input
                      value={logNote}
                      onChange={(e) => setLogNote(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") logInteraction(contact);
                      }}
                      placeholder="Had coffee, discussed..."
                      className="flex-1 px-3 py-2 text-[13px]"
                    />
                    <button
                      onClick={() => logInteraction(contact)}
                      className="label-pill bg-black/10 cursor-pointer flex-shrink-0"
                    >
                      Log
                    </button>
                  </div>

                  {/* Interaction history */}
                  <div className="space-y-2">
                    {(interactions[contact.id] || []).map((i) => (
                      <div key={i.id} className="text-[13px]">
                        <span className="opacity-40">
                          {formatDateHuman(i.interaction_date)}
                        </span>
                        {i.note && (
                          <span className="ml-2 opacity-65">{i.note}</span>
                        )}
                      </div>
                    ))}
                    {(interactions[contact.id] || []).length === 0 && (
                      <p className="text-[12px] opacity-30">
                        No interactions yet
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {contacts.length === 0 && !showAdd && (
        <p className="text-[14px] opacity-35 text-center mt-8">
          No contacts yet. Add someone to track.
        </p>
      )}
    </div>
  );
}
