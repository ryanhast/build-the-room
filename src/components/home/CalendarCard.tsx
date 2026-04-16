"use client";

import { useEffect, useState } from "react";
import type { CalendarEvent, UpcomingCalendarResponse } from "@/app/api/calendar/upcoming/route";
import { COLORS, RAMP } from "@/lib/type-scale";
import EditorialLabel from "@/components/editorial/EditorialLabel";

const FAINT = `1px solid rgba(0,55,255,0.2)`;

function sameYMD(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function formatEventTime(ev: CalendarEvent): string {
  const d = new Date(ev.start);
  const now = new Date();
  const tomorrow = new Date(now);
  tomorrow.setDate(now.getDate() + 1);
  const isToday = sameYMD(d, now);
  const isTomorrow = sameYMD(d, tomorrow);

  if (ev.allDay) {
    if (isToday) return "All day";
    if (isTomorrow) return "Tomorrow";
    return d.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });
  }
  const time = d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
  if (isToday) return time;
  if (isTomorrow) return `Tomorrow · ${time}`;
  return `${d.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" })} · ${time}`;
}

function EventRow({
  ev,
  labelByEmail,
  isLast,
}: {
  ev: CalendarEvent;
  labelByEmail: Map<string, string>;
  isLast: boolean;
}) {
  return (
    <a
      href={ev.htmlLink || "#"}
      target="_blank"
      rel="noopener noreferrer"
      style={{
        display: "block",
        padding: "10px 0",
        borderBottom: isLast ? "none" : FAINT,
        color: COLORS.blue,
        textDecoration: "none",
      }}
    >
      <p
        style={{
          fontSize: RAMP.sm,
          margin: 0,
          overflow: "hidden",
          textOverflow: "ellipsis",
          whiteSpace: "nowrap",
          color: COLORS.blue,
        }}
      >
        {ev.title}
      </p>
      <p style={{ fontSize: RAMP.xs, opacity: 0.6, margin: "2px 0 0", color: COLORS.blue }}>
        {formatEventTime(ev)}
        {" · "}
        {labelByEmail.get(ev.calendarEmail) || ev.calendarEmail}
      </p>
    </a>
  );
}

export default function CalendarCard() {
  const [data, setData] = useState<UpcomingCalendarResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [showManage, setShowManage] = useState(false);
  const [expanded, setExpanded] = useState(false);

  async function load() {
    setLoading(true);
    try {
      const res = await fetch("/api/calendar/upcoming", { cache: "no-store" });
      const json: UpcomingCalendarResponse = await res.json();
      setData(json);
    } catch {
      setData({ accounts: [], events: [], error: "fetch_failed" });
    }
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  async function disconnect(email: string) {
    await fetch("/api/auth/google/disconnect", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });
    load();
  }

  const accounts = data?.accounts || [];
  const events = data?.events || [];
  const labelByEmail = new Map(accounts.map((a) => [a.email, a.label]));

  const now = new Date();
  const todayEvents: CalendarEvent[] = [];
  const laterEvents: CalendarEvent[] = [];
  for (const ev of events) {
    if (sameYMD(new Date(ev.start), now)) todayEvents.push(ev);
    else laterEvents.push(ev);
  }

  const wrap: React.CSSProperties = { padding: "24px 0", color: COLORS.blue };

  if (!loading && accounts.length === 0) {
    return (
      <div style={wrap}>
        <EditorialLabel>Calendar</EditorialLabel>
        <p style={{ fontSize: RAMP.md, margin: "8px 0 4px" }}>Not connected</p>
        <p style={{ fontSize: RAMP.xs, opacity: 0.6, margin: "0 0 12px", maxWidth: 320 }}>
          Connect a Google account to see upcoming events here.
        </p>
        <a
          href="/api/auth/google/start"
          style={{
            display: "inline-block",
            padding: "8px 14px",
            fontSize: RAMP.xs,
            fontWeight: 500,
            border: `1px solid ${COLORS.blue}`,
            color: COLORS.blue,
            textDecoration: "none",
          }}
        >
          Connect Google Calendar
        </a>
      </div>
    );
  }

  const visibleEvents = expanded ? events : todayEvents;
  const sliced = visibleEvents.slice(0, expanded ? 20 : 6);
  const laterCount = laterEvents.length;

  return (
    <div style={wrap}>
      <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between" }}>
        <EditorialLabel>Calendar</EditorialLabel>
        <button
          onClick={() => setShowManage((v) => !v)}
          style={{
            fontSize: RAMP.xs,
            color: COLORS.blue,
            opacity: 0.7,
            background: "transparent",
            border: "none",
            padding: 0,
            cursor: "pointer",
          }}
        >
          {showManage ? "Done" : "Manage"}
        </button>
      </div>

      {loading ? (
        <p style={{ fontSize: RAMP.md, opacity: 0.5, margin: "8px 0 0" }}>Loading…</p>
      ) : sliced.length === 0 ? (
        <p style={{ fontSize: RAMP.md, opacity: 0.7, margin: "8px 0 0" }}>
          {expanded ? "Nothing in the next 7 days." : "Nothing today."}
        </p>
      ) : (
        <div style={{ marginTop: 8 }}>
          {sliced.map((ev, i) => (
            <EventRow
              key={`${ev.calendarEmail}-${ev.id}`}
              ev={ev}
              labelByEmail={labelByEmail}
              isLast={i === sliced.length - 1}
            />
          ))}
        </div>
      )}

      {!loading && (expanded || laterCount > 0) && (
        <button
          onClick={() => setExpanded((v) => !v)}
          style={{
            marginTop: 12,
            fontSize: RAMP.xs,
            color: COLORS.blue,
            opacity: 0.7,
            background: "transparent",
            border: "none",
            padding: 0,
            cursor: "pointer",
          }}
        >
          {expanded ? "Show today only" : `Show rest of week (${laterCount})`}
        </button>
      )}

      {showManage && (
        <div style={{ marginTop: 16, paddingTop: 12, borderTop: FAINT }}>
          {accounts.map((a) => (
            <div key={a.email} style={{ marginBottom: 8 }}>
              <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 12 }}>
                <span style={{ fontSize: RAMP.xs, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {a.email} <span style={{ opacity: 0.6 }}>({a.label})</span>
                </span>
                <button
                  onClick={() => disconnect(a.email)}
                  style={{
                    fontSize: RAMP.xs,
                    color: COLORS.blue,
                    opacity: 0.7,
                    background: "transparent",
                    border: "none",
                    padding: 0,
                    cursor: "pointer",
                    flexShrink: 0,
                  }}
                >
                  Disconnect
                </button>
              </div>
              {a.error && (
                <p style={{ fontSize: RAMP.xs, opacity: 0.6, marginTop: 4, wordBreak: "break-all" }}>
                  {a.error}
                </p>
              )}
            </div>
          ))}
          <a
            href="/api/auth/google/start"
            style={{
              display: "inline-block",
              marginTop: 8,
              fontSize: RAMP.xs,
              color: COLORS.blue,
              opacity: 0.7,
              textDecoration: "none",
            }}
          >
            + Add another account
          </a>
        </div>
      )}
    </div>
  );
}
