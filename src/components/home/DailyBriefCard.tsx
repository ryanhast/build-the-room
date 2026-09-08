"use client";

import { useCallback, useEffect, useState } from "react";
import type { DailyBrief } from "@/app/api/daily-brief/route";
import { COLORS, TYPE } from "@/lib/type-scale";
import EditorialLabel from "@/components/editorial/EditorialLabel";

const FAINT_RULE = `1px solid ${COLORS.blue}`;

function formatDate(now: Date): string {
  return now.toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  });
}

/**
 * The morning read: one synthesized plan for the day, plus today's all-day
 * and ongoing calendar blocks. Timed meetings live in Next Up (top of page)
 * and the Calendar card (bottom), so they're skipped here.
 */
export default function DailyBriefCard() {
  const [brief, setBrief] = useState<DailyBrief | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    // Pass the user's IANA timezone so the server-side synthesis formats
    // today's calendar times in local wall-clock, not UTC.
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    fetch(`/api/daily-brief?tz=${encodeURIComponent(tz)}`)
      .then((r) => r.json())
      .then((data) => {
        setBrief(data);
        setLoading(false);
      })
      .catch(() => {
        setBrief(null);
        setLoading(false);
      });
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const events = brief?.todayEvents || [];
  const allDaySingle = events.filter((e) => e.allDay && (e.spanDays ?? 1) === 1);
  const ongoing = events.filter((e) => e.allDay && (e.spanDays ?? 1) > 1);

  return (
    <section style={{ padding: "32px 0", borderBottom: FAINT_RULE }}>
      <EditorialLabel>Today · {formatDate(new Date())}</EditorialLabel>

      {loading ? (
        <p style={{ ...TYPE.body, color: COLORS.blue, margin: "12px 0 0" }}>
          Gathering your day…
        </p>
      ) : !brief || "error" in (brief as object) ? (
        <p style={{ ...TYPE.body, color: COLORS.blue, margin: "12px 0 0" }}>
          Brief unavailable.{" "}
          <button
            onClick={() => {
              setLoading(true);
              load();
            }}
            style={{
              ...TYPE.body,
              color: COLORS.blue,
              background: "transparent",
              border: "none",
              padding: 0,
              cursor: "pointer",
              textDecoration: "underline",
            }}
          >
            Retry
          </button>
        </p>
      ) : (
        <>
          {brief.synthesis ? (
            <p
              style={{
                ...TYPE.emphasis,
                color: COLORS.blue,
                margin: "16px 0 0",
                maxWidth: 780,
              }}
            >
              {brief.synthesis}
            </p>
          ) : (
            <p
              style={{
                ...TYPE.emphasis,
                color: COLORS.blue,
                margin: "16px 0 0",
                maxWidth: 720,
              }}
            >
              Clean slate today. Nothing overdue, no fires.
            </p>
          )}

          {allDaySingle.length > 0 && (
            <div style={{ marginTop: 28 }}>
              <EditorialLabel>All day</EditorialLabel>
              <div style={{ marginTop: 8 }}>
                {allDaySingle.map((ev, i) => (
                  <div
                    key={`allday-${i}`}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      gap: 12,
                      padding: "8px 0",
                      borderBottom: i === allDaySingle.length - 1 ? "none" : FAINT_RULE,
                      alignItems: "baseline",
                      ...TYPE.caption,
                      color: COLORS.blue,
                    }}
                  >
                    <span
                      style={{
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                        flex: 1,
                      }}
                    >
                      {ev.title}
                    </span>
                    <span style={{ ...TYPE.caption, whiteSpace: "nowrap" }}>
                      {ev.accountLabel}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {ongoing.length > 0 && (
            <div style={{ marginTop: allDaySingle.length > 0 ? 24 : 28 }}>
              <EditorialLabel>Ongoing</EditorialLabel>
              <div style={{ marginTop: 8 }}>
                {ongoing.map((ev, i) => (
                  <div
                    key={`ongoing-${i}`}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      gap: 12,
                      padding: "8px 0",
                      borderBottom: i === ongoing.length - 1 ? "none" : FAINT_RULE,
                      alignItems: "baseline",
                      ...TYPE.caption,
                      color: COLORS.blue,
                    }}
                  >
                    <span
                      style={{
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                        flex: 1,
                      }}
                    >
                      {ev.title}
                    </span>
                    <span style={{ ...TYPE.caption, whiteSpace: "nowrap" }}>
                      {ev.spanDays} days · {ev.accountLabel}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </section>
  );
}
