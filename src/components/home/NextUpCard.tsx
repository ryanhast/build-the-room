"use client";

import { useEffect, useState } from "react";
import type {
  UpcomingCalendarResponse,
  CalendarEvent,
} from "@/app/api/calendar/upcoming/route";
import { COLORS, RAMP } from "@/lib/type-scale";
import EditorialLabel from "@/components/editorial/EditorialLabel";

function sameYMD(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function formatBigDate(iso: string, allDay: boolean): string {
  const d = new Date(iso);
  const now = new Date();
  const tomorrow = new Date(now);
  tomorrow.setDate(now.getDate() + 1);

  if (sameYMD(d, now)) {
    return allDay
      ? "Today"
      : d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
  }
  if (sameYMD(d, tomorrow)) return "Tomorrow";
  return d.toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

function formatSubtitle(ev: CalendarEvent, labelByEmail: Map<string, string>): string {
  const d = new Date(ev.start);
  const now = new Date();
  const isToday = sameYMD(d, now);
  const account = labelByEmail.get(ev.calendarEmail) || ev.calendarEmail;

  if (ev.allDay) return `All day · ${account}`;
  if (isToday) return account;
  const time = d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
  return `${time} · ${account}`;
}

export default function NextUpCard() {
  const [data, setData] = useState<UpcomingCalendarResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/calendar/upcoming", { cache: "no-store" })
      .then((r) => r.json())
      .then((d: UpcomingCalendarResponse) => {
        setData(d);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  // "Next up" is the next *timed* event only — all-day items get their
  // own callout in the Daily Brief section and belong in the full
  // Calendar card, but they shouldn't hijack the one big future-facing
  // prompt at the top of Home.
  const ev = data?.events?.find((e) => !e.allDay);
  const labelByEmail = new Map((data?.accounts || []).map((a) => [a.email, a.label]));

  const wrapper: React.CSSProperties = { padding: "24px 0", color: COLORS.blue };

  return (
    <div style={wrapper}>
      <EditorialLabel>Next up</EditorialLabel>
      {loading ? (
        <p style={{ fontSize: RAMP.body, fontWeight: 500, margin: "8px 0 0" }}>Loading…</p>
      ) : ev ? (
        <a
          href={ev.htmlLink || "#"}
          target="_blank"
          rel="noopener noreferrer"
          style={{ color: COLORS.blue, textDecoration: "none", display: "block" }}
        >
          <p
            style={{
              fontSize: RAMP.display,
              fontWeight: 700,
              lineHeight: 1,
              letterSpacing: "-0.02em",
              margin: "12px 0 0",
            }}
          >
            {formatBigDate(ev.start, ev.allDay)}
          </p>
          <p style={{ fontSize: RAMP.emphasis, fontWeight: 500, margin: "10px 0 0" }}>{ev.title}</p>
          <p style={{ fontSize: RAMP.caption, margin: "4px 0 0" }}>
            {formatSubtitle(ev, labelByEmail)}
          </p>
        </a>
      ) : (
        <>
          <p style={{ fontSize: RAMP.body, fontWeight: 500, margin: "8px 0 0" }}>All clear</p>
          <p style={{ fontSize: RAMP.caption, margin: "4px 0 0" }}>Nothing on your calendar</p>
        </>
      )}
    </div>
  );
}
