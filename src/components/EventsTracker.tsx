"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase";
import { formatDateISO, formatDateHuman } from "@/lib/dates";
import type { Event as DonkeyEvent } from "@/lib/types";
import AnimatedNumber from "./AnimatedNumber";
import { CardLabel } from "./BentoCard";

export function EventsCard({ events }: { events: DonkeyEvent[] }) {
  const pastEvents = events.filter(
    (e) => e.event_date && new Date(e.event_date) <= new Date()
  );
  const upcoming = events.find((e) => e.event_date && new Date(e.event_date) > new Date());
  const avgAttendance =
    pastEvents.length > 0
      ? Math.round(
          pastEvents.reduce((sum, e) => sum + (e.attendance || 0), 0) /
            pastEvents.length
        )
      : 0;

  return (
    <div>
      <CardLabel variant="job">Events</CardLabel>
      <AnimatedNumber value={pastEvents.length} className="stat-number" />
      <p className="card-subtitle">
        hosted{avgAttendance > 0 ? ` / avg ${avgAttendance}` : ""}
      </p>
      {upcoming && (
        <p className="text-[11px] opacity-40 mt-2">
          Next: {upcoming.name} ({upcoming.event_date ? formatDateHuman(upcoming.event_date) : "TBD"})
        </p>
      )}
    </div>
  );
}

export function EventsDetail({
  userId,
  goalId,
}: {
  userId: string;
  goalId: string;
}) {
  const [events, setEvents] = useState<DonkeyEvent[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    name: "",
    event_date: formatDateISO(new Date()),
    attendance: "",
    organic_percentage: "",
    notes: "",
  });
  const supabase = createClient();

  useEffect(() => {
    supabase
      .from("events")
      .select("*")
      .eq("user_id", userId)
      .eq("goal_id", goalId)
      .order("event_date", { ascending: false })
      .then(({ data }: any) => {
        if (data) setEvents(data);
      });
  }, [supabase, userId, goalId]);

  async function addEvent() {
    if (!form.name.trim()) return;
    const optimistic: DonkeyEvent = {
      id: crypto.randomUUID(),
      user_id: userId,
      goal_id: goalId,
      name: form.name,
      event_date: form.event_date,
      attendance: form.attendance ? parseInt(form.attendance) : null,
      organic_percentage: form.organic_percentage ? parseInt(form.organic_percentage) : null,
      notes: form.notes || null,
      created_at: new Date().toISOString(),
    };
    setEvents((prev) => [optimistic, ...prev]);
    setShowForm(false);
    setForm({ name: "", event_date: formatDateISO(new Date()), attendance: "", organic_percentage: "", notes: "" });

    await supabase.from("events").insert({
      user_id: userId,
      goal_id: goalId,
      name: form.name,
      event_date: form.event_date,
      attendance: form.attendance ? parseInt(form.attendance) : null,
      organic_percentage: form.organic_percentage ? parseInt(form.organic_percentage) : null,
      notes: form.notes || null,
    });
  }

  return (
    <div>
      {!showForm && (
        <button
          onClick={() => setShowForm(true)}
          className="w-full py-3 mb-4 text-[14px] font-medium rounded-[14px] bg-black/15 hover:bg-black/22 transition-colors"
        >
          + Add event
        </button>
      )}

      {showForm && (
        <div className="mb-5 p-4 rounded-[14px] bg-black/5">
          <input value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} placeholder="Event name" className="w-full px-3 py-2.5 text-[15px] mb-2" autoFocus />
          <input type="date" value={form.event_date} onChange={(e) => setForm((f) => ({ ...f, event_date: e.target.value }))} className="w-full px-3 py-2.5 text-[14px] mb-2" />
          <div className="flex gap-2 mb-2">
            <input value={form.attendance} onChange={(e) => setForm((f) => ({ ...f, attendance: e.target.value }))} placeholder="Attendance" type="number" className="flex-1 px-3 py-2.5 text-[14px]" />
            <input value={form.organic_percentage} onChange={(e) => setForm((f) => ({ ...f, organic_percentage: e.target.value }))} placeholder="% organic" type="number" className="flex-1 px-3 py-2.5 text-[14px]" />
          </div>
          <textarea value={form.notes} onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))} placeholder="Notes" className="w-full px-3 py-2.5 text-[14px] min-h-[60px] resize-none mb-3" />
          <div className="flex gap-2">
            <button onClick={addEvent} disabled={!form.name.trim()} className="label-pill bg-black/22 cursor-pointer disabled:opacity-30 font-semibold">Save</button>
            <button onClick={() => setShowForm(false)} className="label-pill bg-black/5 cursor-pointer">Cancel</button>
          </div>
        </div>
      )}

      <div className="space-y-3">
        {events.map((event) => (
          <div key={event.id} className="p-4 rounded-[14px] bg-black/10">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-[15px] font-medium">{event.name}</p>
                <p className="text-[12px] opacity-45 mt-0.5">{event.event_date ? formatDateHuman(event.event_date) : ""}</p>
              </div>
              {event.attendance && (
                <div className="text-right">
                  <p className="text-[20px] font-bold" style={{ fontFamily: "var(--font-display)" }}>{event.attendance}</p>
                  <p className="text-[10px] opacity-40">attended</p>
                </div>
              )}
            </div>
            {event.organic_percentage != null && (
              <p className="text-[11px] opacity-40 mt-1">{event.organic_percentage}% organic attendees</p>
            )}
            {event.notes && <p className="text-[13px] opacity-50 mt-1">{event.notes}</p>}
          </div>
        ))}
      </div>
    </div>
  );
}
