"use client";

import { useEffect, useState } from "react";
import type { DailyBrief } from "@/app/api/daily-brief/route";
import { formatDateHuman } from "@/lib/dates";

function daysUntil(dateStr: string): number {
  const target = new Date(dateStr + "T00:00:00");
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  return Math.ceil((target.getTime() - now.getTime()) / 86400000);
}

export default function NextUpCard() {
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

  const nextUp = brief?.counts.nextUp;

  return (
    <div className="rounded-[20px] p-5 bg-[#1a1a1a]">
      <p className="text-[11px] font-semibold uppercase tracking-[0.1em] opacity-45 text-text mb-3">
        Next Up
      </p>
      {loading ? (
        <p className="text-[14px] opacity-45 text-text">Loading...</p>
      ) : nextUp && nextUp.time ? (
        <>
          <p
            className="text-[24px] font-bold leading-none"
            style={{ fontFamily: "var(--font-display)", color: "#4285F4" }}
          >
            {formatDateHuman(nextUp.time)}
          </p>
          <p className="text-[14px] font-medium text-text mt-2">{nextUp.title}</p>
          <p className="text-[12px] opacity-45 text-text mt-0.5">
            {nextUp.subtitle} ·{" "}
            {(() => {
              const d = daysUntil(nextUp.time);
              if (d === 0) return "today";
              if (d === 1) return "tomorrow";
              return `in ${d} days`;
            })()}
          </p>
        </>
      ) : (
        <>
          <p className="text-[16px] font-medium text-text">All clear</p>
          <p className="text-[12px] opacity-45 text-text mt-0.5">Nothing scheduled</p>
        </>
      )}
    </div>
  );
}
