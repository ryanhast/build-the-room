"use client";

import { useEffect, useState } from "react";
import type { DailyBrief, BriefEvent } from "@/app/api/daily-brief/route";

const PILL_COLORS: Record<DailyBrief["pills"][number]["tone"], { bg: string; text: string }> = {
  yellow: { bg: "rgba(255,229,0,0.15)", text: "#FFE500" },
  coral: { bg: "rgba(232,93,58,0.18)", text: "#F08060" },
  gold: { bg: "rgba(196,164,108,0.18)", text: "#c4a46c" },
  red: { bg: "rgba(220,70,70,0.18)", text: "#E47070" },
  green: { bg: "rgba(76,175,80,0.18)", text: "#6FCF73" },
  blue: { bg: "rgba(66,133,244,0.18)", text: "#6AA0F7" },
};

function formatDate(now: Date): string {
  return now.toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  });
}

function formatRelativeTime(iso: string): string {
  const diff = (new Date().getTime() - new Date(iso).getTime()) / 60000;
  if (diff < 1) return "just now";
  if (diff < 60) return `${Math.floor(diff)}m ago`;
  return `${Math.floor(diff / 60)}h ago`;
}

function formatEventClock(ev: BriefEvent): string {
  if (ev.allDay) return "All day";
  return new Date(ev.start).toLocaleTimeString(undefined, {
    hour: "numeric",
    minute: "2-digit",
  });
}

export default function DailyBriefCard() {
  const [brief, setBrief] = useState<DailyBrief | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/daily-brief")
      .then((r) => r.json())
      .then((data) => {
        setBrief(data);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  return (
    <div
      className="rounded-[20px] p-5 bg-[#1a1a1a] border-l-[3px]"
      style={{ borderLeftColor: "#c4a46c" }}
    >
      <p className="text-[11px] font-semibold uppercase tracking-[0.12em] mb-2" style={{ color: "#c4a46c" }}>
        Today · {formatDate(new Date())}
      </p>
      {loading ? (
        <p className="text-[15px] opacity-45 text-text">Gathering your day...</p>
      ) : brief ? (
        <>
          <p className="text-[16px] leading-relaxed text-text mb-3">
            {brief.summary}
          </p>
          {brief.pills.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {brief.pills.map((p, i) => {
                const c = PILL_COLORS[p.tone];
                return (
                  <span
                    key={i}
                    className="px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.05em] rounded-full"
                    style={{ backgroundColor: c.bg, color: c.text }}
                  >
                    {p.label}
                  </span>
                );
              })}
            </div>
          )}
          {brief.todayEvents && brief.todayEvents.length > 0 && (
            <div className="mt-4 pt-3 border-t border-white/8 space-y-1.5">
              <p className="text-[10px] font-semibold uppercase tracking-[0.12em] opacity-40 text-text mb-1">
                On your calendar
              </p>
              {brief.todayEvents.map((ev, i) => (
                <div key={i} className="flex items-baseline gap-2 text-[13px]">
                  <span className="opacity-45 text-text tabular-nums whitespace-nowrap">
                    {formatEventClock(ev)}
                  </span>
                  <span className="text-text flex-1 truncate">{ev.title}</span>
                  <span className="text-[10px] opacity-30 text-text uppercase tracking-[0.08em]">
                    {ev.accountLabel}
                  </span>
                </div>
              ))}
            </div>
          )}
          <p className="text-[10px] opacity-25 text-text mt-3">
            Updated {formatRelativeTime(brief.generatedAt)}
          </p>
        </>
      ) : (
        <p className="text-[14px] opacity-45 text-text">Brief unavailable.</p>
      )}
    </div>
  );
}
