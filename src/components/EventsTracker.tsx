"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase";
import { formatDateISO, formatDateHuman } from "@/lib/dates";
import { COLORS, RAMP } from "@/lib/type-scale";
import EditorialLabel from "./editorial/EditorialLabel";
import type { Event as DonkeyEvent } from "@/lib/types";
import AnimatedNumber from "./AnimatedNumber";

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
      <EditorialLabel>Events</EditorialLabel>
      <div style={{ marginTop: 8 }}>
        <AnimatedNumber value={pastEvents.length} className="" style={summaryStat} />
      </div>
      <p style={{ fontSize: RAMP.xs, color: COLORS.blue, opacity: 0.6, margin: "6px 0 0" }}>
        hosted{avgAttendance > 0 ? ` · avg ${avgAttendance}` : ""}
      </p>
      {upcoming && (
        <p style={{ fontSize: RAMP.xs, color: COLORS.blue, opacity: 0.55, margin: "10px 0 0" }}>
          Next: {upcoming.name}
          {upcoming.event_date ? ` (${formatDateHuman(upcoming.event_date)})` : " (TBD)"}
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
          + Add event
        </button>
      )}

      {showForm && (
        <div
          style={{
            marginBottom: 24,
            padding: 16,
            border: `1px solid ${COLORS.blue}`,
          }}
        >
          <input
            value={form.name}
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            placeholder="Event name"
            style={{ ...inputStyle, marginBottom: 8 }}
            autoFocus
          />
          <input
            type="date"
            value={form.event_date}
            onChange={(e) => setForm((f) => ({ ...f, event_date: e.target.value }))}
            style={{ ...inputStyle, marginBottom: 8 }}
          />
          <div style={{ display: "flex", gap: 8, marginBottom: 8 }}>
            <input
              value={form.attendance}
              onChange={(e) => setForm((f) => ({ ...f, attendance: e.target.value }))}
              placeholder="Attendance"
              type="number"
              style={{ ...inputStyle, flex: 1 }}
            />
            <input
              value={form.organic_percentage}
              onChange={(e) => setForm((f) => ({ ...f, organic_percentage: e.target.value }))}
              placeholder="% organic"
              type="number"
              style={{ ...inputStyle, flex: 1 }}
            />
          </div>
          <textarea
            value={form.notes}
            onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
            placeholder="Notes"
            style={{ ...inputStyle, minHeight: 60, resize: "none", marginBottom: 12 }}
          />
          <div style={{ display: "flex", gap: 8 }}>
            <button
              onClick={addEvent}
              disabled={!form.name.trim()}
              style={{
                padding: "8px 16px",
                fontSize: RAMP.xs,
                fontWeight: 700,
                background: COLORS.blue,
                color: COLORS.bg,
                border: "none",
                cursor: form.name.trim() ? "pointer" : "not-allowed",
                opacity: form.name.trim() ? 1 : 0.3,
              }}
            >
              Save
            </button>
            <button
              onClick={() => setShowForm(false)}
              style={{
                padding: "8px 16px",
                fontSize: RAMP.xs,
                fontWeight: 500,
                background: "transparent",
                color: COLORS.blue,
                border: `1px solid ${COLORS.blue}`,
                cursor: "pointer",
              }}
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      <div>
        {events.map((event, i) => (
          <div
            key={event.id}
            style={{
              padding: "18px 0",
              borderBottom: i === events.length - 1 ? "none" : `1px solid ${COLORS.blue}`,
            }}
          >
            <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12 }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <p style={{ fontSize: RAMP.sm, fontWeight: 500, margin: 0, lineHeight: 1.35 }}>
                  {event.name}
                </p>
                <p style={{ fontSize: RAMP.xs, opacity: 0.55, margin: "4px 0 0", fontVariantNumeric: "tabular-nums" }}>
                  {event.event_date ? formatDateHuman(event.event_date) : ""}
                </p>
              </div>
              {event.attendance && (
                <div style={{ textAlign: "right", flexShrink: 0 }}>
                  <p style={{ fontSize: RAMP.md, fontWeight: 700, margin: 0, lineHeight: 1, fontVariantNumeric: "tabular-nums" }}>
                    {event.attendance}
                  </p>
                  <p style={{ fontSize: RAMP.xs, opacity: 0.5, margin: "4px 0 0" }}>attended</p>
                </div>
              )}
            </div>
            {event.organic_percentage != null && (
              <p style={{ fontSize: RAMP.xs, opacity: 0.5, margin: "6px 0 0", fontVariantNumeric: "tabular-nums" }}>
                {event.organic_percentage}% organic attendees
              </p>
            )}
            {event.notes && (
              <p style={{ fontSize: RAMP.xs, opacity: 0.6, margin: "8px 0 0", lineHeight: 1.4 }}>
                {event.notes}
              </p>
            )}
          </div>
        ))}
        {events.length === 0 && !showForm && (
          <p style={{ fontSize: RAMP.sm, opacity: 0.45, textAlign: "center", marginTop: 16 }}>
            No events yet. Add your first one.
          </p>
        )}
      </div>
    </div>
  );
}
