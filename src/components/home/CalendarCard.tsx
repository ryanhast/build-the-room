"use client";

import { useEffect, useState } from "react";
import type { CalendarEvent, UpcomingCalendarResponse } from "@/app/api/calendar/upcoming/route";

// Account color assignment is deterministic by email, ordered as they appear.
const ACCOUNT_COLORS = ["#6AA0F7", "#F59E0B", "#E85D3A", "#34A853", "#A78BFA"];
function colorFor(idx: number): string {
  return ACCOUNT_COLORS[idx % ACCOUNT_COLORS.length];
}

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
  colorByEmail,
}: {
  ev: CalendarEvent;
  labelByEmail: Map<string, string>;
  colorByEmail: Map<string, string>;
}) {
  return (
    <a
      href={ev.htmlLink || "#"}
      target="_blank"
      rel="noopener noreferrer"
      className="flex items-start gap-2.5 group"
    >
      <span
        className="w-1.5 h-1.5 rounded-full mt-[7px] flex-shrink-0"
        style={{ backgroundColor: colorByEmail.get(ev.calendarEmail) || "#6AA0F7" }}
      />
      <div className="flex-1 min-w-0">
        <p className="text-[13px] text-text truncate group-hover:opacity-100 opacity-90">
          {ev.title}
        </p>
        <p className="text-[11px] opacity-45 text-text">
          {formatEventTime(ev)}
          <span className="opacity-60">
            {" · "}
            {labelByEmail.get(ev.calendarEmail) || ev.calendarEmail}
          </span>
        </p>
      </div>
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
  const colorByEmail = new Map(accounts.map((a, i) => [a.email, colorFor(i)]));
  const labelByEmail = new Map(accounts.map((a) => [a.email, a.label]));

  // Split events into today vs the rest of the week (based on local date).
  const now = new Date();
  const todayEvents: CalendarEvent[] = [];
  const laterEvents: CalendarEvent[] = [];
  for (const ev of events) {
    if (sameYMD(new Date(ev.start), now)) todayEvents.push(ev);
    else laterEvents.push(ev);
  }

  // Not-connected state
  if (!loading && accounts.length === 0) {
    return (
      <div className="rounded-[20px] p-5 bg-[#1a1a1a]">
        <p
          className="text-[11px] font-semibold uppercase tracking-[0.1em] mb-3"
          style={{ color: "#6AA0F7" }}
        >
          Calendar
        </p>
        <p className="text-[14px] text-text mb-1">Not connected</p>
        <p className="text-[12px] opacity-45 text-text mb-4">
          Connect a Google account to see upcoming events here.
        </p>
        <a
          href="/api/auth/google/start"
          className="inline-block px-4 py-2 text-[12px] font-medium rounded-[10px] border border-white/20 text-text hover:bg-white/5 transition-colors"
        >
          Connect Google Calendar
        </a>
      </div>
    );
  }

  const visibleEvents = expanded ? events : todayEvents;
  const laterCount = laterEvents.length;

  return (
    <div className="rounded-[20px] p-5 bg-[#1a1a1a]">
      <div className="flex items-center justify-between mb-3">
        <p
          className="text-[11px] font-semibold uppercase tracking-[0.1em]"
          style={{ color: "#6AA0F7" }}
        >
          Calendar
        </p>
        <button
          onClick={() => setShowManage((v) => !v)}
          className="text-[10px] uppercase tracking-[0.1em] opacity-40 hover:opacity-70 transition-opacity"
        >
          {showManage ? "Done" : "Manage"}
        </button>
      </div>

      {loading ? (
        <p className="text-[14px] opacity-45 text-text">Loading...</p>
      ) : visibleEvents.length === 0 ? (
        <p className="text-[14px] opacity-60 text-text">
          {expanded ? "Nothing in the next 7 days." : "Nothing today."}
        </p>
      ) : (
        <div className="space-y-3">
          {visibleEvents.slice(0, expanded ? 20 : 6).map((ev) => (
            <EventRow
              key={`${ev.calendarEmail}-${ev.id}`}
              ev={ev}
              labelByEmail={labelByEmail}
              colorByEmail={colorByEmail}
            />
          ))}
        </div>
      )}

      {!loading && (expanded || laterCount > 0) && (
        <button
          onClick={() => setExpanded((v) => !v)}
          className="mt-3 text-[11px] uppercase tracking-[0.1em] opacity-45 hover:opacity-80 transition-opacity"
        >
          {expanded ? "Show today only" : `Show rest of week (${laterCount})`}
        </button>
      )}

      {showManage && (
        <div className="mt-4 pt-3 border-t border-white/8 space-y-1.5">
          {accounts.map((a) => (
            <div key={a.email}>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 min-w-0">
                  <span
                    className="w-1.5 h-1.5 rounded-full flex-shrink-0"
                    style={{ backgroundColor: colorByEmail.get(a.email) }}
                  />
                  <span className="text-[12px] text-text opacity-80 truncate">
                    {a.email}{" "}
                    <span className="opacity-50">({a.label})</span>
                  </span>
                </span>
                <button
                  onClick={() => disconnect(a.email)}
                  className="text-[10px] uppercase tracking-[0.1em] opacity-40 hover:opacity-80 hover:text-[#E85D3A] transition"
                >
                  Disconnect
                </button>
              </div>
              {a.error && (
                <p className="text-[10px] text-[#E85D3A] opacity-70 ml-3.5 mt-0.5 break-all whitespace-pre-wrap">
                  {a.error}
                </p>
              )}
            </div>
          ))}
          <a
            href="/api/auth/google/start"
            className="block mt-2 text-[11px] uppercase tracking-[0.1em] opacity-50 hover:opacity-80 transition-opacity"
          >
            + Add another account
          </a>
        </div>
      )}
    </div>
  );
}
