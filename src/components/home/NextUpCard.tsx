"use client";

import { useEffect, useState } from "react";
import type {
  UpcomingCalendarResponse,
  CalendarEvent,
} from "@/app/api/calendar/upcoming/route";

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
  if (isToday) {
    return account;
  }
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

  // The events array returned by /api/calendar/upcoming is already sorted
  // by start time across all accounts — the first entry is "next up".
  const ev = data?.events?.[0];
  const labelByEmail = new Map((data?.accounts || []).map((a) => [a.email, a.label]));

  return (
    <div className="rounded-[20px] p-5 bg-[#1a1a1a]">
      <p className="text-[11px] font-semibold uppercase tracking-[0.1em] opacity-45 text-text mb-3">
        Next Up
      </p>
      {loading ? (
        <p className="text-[14px] opacity-45 text-text">Loading...</p>
      ) : ev ? (
        <a
          href={ev.htmlLink || "#"}
          target="_blank"
          rel="noopener noreferrer"
          className="block group"
        >
          <p
            className="text-[24px] font-bold leading-none group-hover:opacity-80 transition-opacity"
            style={{ fontFamily: "var(--font-display)", color: "#4285F4" }}
          >
            {formatBigDate(ev.start, ev.allDay)}
          </p>
          <p className="text-[14px] font-medium text-text mt-2 truncate">{ev.title}</p>
          <p className="text-[12px] opacity-45 text-text mt-0.5 truncate">
            {formatSubtitle(ev, labelByEmail)}
          </p>
        </a>
      ) : (
        <>
          <p className="text-[16px] font-medium text-text">All clear</p>
          <p className="text-[12px] opacity-45 text-text mt-0.5">Nothing on your calendar</p>
        </>
      )}
    </div>
  );
}
