"use client";

import { useEffect, useRef, useState } from "react";
import type {
  DailyBrief,
  BriefEvent,
  BriefTask,
  BriefOverdueMoment,
  BriefOverdueContact,
  BriefGoalDeadline,
} from "@/app/api/daily-brief/route";
import { createClient } from "@/lib/supabase";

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

function daysSince(dateStr: string): number {
  const d = new Date(dateStr + "T00:00:00");
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  return Math.floor((now.getTime() - d.getTime()) / 86400000);
}

function SectionHeader({ label }: { label: string }) {
  return (
    <p className="text-[10px] font-semibold uppercase tracking-[0.12em] opacity-40 text-text mb-1.5">
      {label}
    </p>
  );
}

function TaskRow({
  task,
  completed,
  onToggle,
}: {
  task: BriefTask;
  completed: boolean;
  onToggle: (id: string, next: boolean) => void;
}) {
  function handleCheck(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    onToggle(task.id, !completed);
  }

  const href = task.goal ? `/goal/${task.goal.id}` : "#";
  const disabled = !task.goal;

  const textClass = `flex-1 text-[13px] text-text min-w-0 break-words transition-opacity ${
    completed ? "line-through opacity-40" : ""
  }`;

  return (
    <div className="flex items-start gap-2.5">
      <button
        onClick={handleCheck}
        aria-label={completed ? "Mark task incomplete" : "Complete task"}
        className={`w-4 h-4 mt-0.5 rounded-[4px] border flex-shrink-0 flex items-center justify-center transition-colors ${
          completed
            ? "bg-white/80 border-white/80 text-[#1a1a1a]"
            : "border-white/30 hover:border-white/70"
        }`}
      >
        {completed && (
          <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
            <polyline points="2 5 4 7 8 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        )}
      </button>
      {disabled ? (
        <p className={textClass}>{task.text}</p>
      ) : (
        <a href={href} className={`${textClass} hover:opacity-80`}>
          {task.text}
          {task.goal && (
            <span className="ml-2 inline-flex items-center gap-1 text-[10px] uppercase tracking-[0.08em] opacity-50">
              <span
                className="w-1 h-1 rounded-full"
                style={{ backgroundColor: task.goal.color }}
              />
              {task.goal.shortName}
            </span>
          )}
        </a>
      )}
    </div>
  );
}

function OverdueRow({
  label,
  subtitle,
  goalHref,
  dotColor,
}: {
  label: string;
  subtitle: string;
  goalHref: string | null;
  dotColor: string;
}) {
  const content = (
    <>
      <span
        className="w-1.5 h-1.5 rounded-full mt-[7px] flex-shrink-0"
        style={{ backgroundColor: dotColor }}
      />
      <div className="flex-1 min-w-0">
        <p className="text-[13px] text-text truncate">{label}</p>
        <p className="text-[11px] opacity-45 text-text">{subtitle}</p>
      </div>
    </>
  );
  if (goalHref) {
    return (
      <a href={goalHref} className="flex items-start gap-2.5 hover:opacity-80 transition-opacity">
        {content}
      </a>
    );
  }
  return <div className="flex items-start gap-2.5">{content}</div>;
}

// After a task is marked done, keep it line-through for this long before
// rotating it out and pulling in the next pending task. Long enough to
// undo a mis-click; short enough that the list stays useful.
const ROTATE_OUT_MS = 5000;

export default function DailyBriefCard() {
  const [brief, setBrief] = useState<DailyBrief | null>(null);
  const [loading, setLoading] = useState(true);
  const [completedIds, setCompletedIds] = useState<Set<string>>(new Set());
  const [hiddenIds, setHiddenIds] = useState<Set<string>>(new Set());
  const rotateTimers = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());
  const supabase = createClient();

  useEffect(() => {
    fetch("/api/daily-brief")
      .then((r) => r.json())
      .then((data) => {
        setBrief(data);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  // Clear any pending rotate-out timers on unmount.
  useEffect(() => {
    const timers = rotateTimers.current;
    return () => {
      timers.forEach((t) => clearTimeout(t));
      timers.clear();
    };
  }, []);

  async function toggleTask(id: string, next: boolean) {
    // Optimistic — flip in local set, write to DB. Revert on failure.
    setCompletedIds((prev) => {
      const out = new Set(prev);
      if (next) out.add(id);
      else out.delete(id);
      return out;
    });

    // Cancel any pending rotate-out for this id — both when un-checking a
    // done task and when re-checking one that was about to rotate out.
    const existing = rotateTimers.current.get(id);
    if (existing) {
      clearTimeout(existing);
      rotateTimers.current.delete(id);
    }
    if (next) {
      const timer = setTimeout(() => {
        setHiddenIds((prev) => new Set(prev).add(id));
        rotateTimers.current.delete(id);
      }, ROTATE_OUT_MS);
      rotateTimers.current.set(id, timer);
    }

    const { error } = await supabase
      .from("tasks")
      .update({
        completed: next,
        completed_at: next ? new Date().toISOString() : null,
      })
      .eq("id", id);
    if (error) {
      setCompletedIds((prev) => {
        const out = new Set(prev);
        if (next) out.delete(id);
        else out.add(id);
        return out;
      });
      // Also roll back the rotate-out schedule if the write failed.
      const pending = rotateTimers.current.get(id);
      if (pending) {
        clearTimeout(pending);
        rotateTimers.current.delete(id);
      }
    }
  }

  // Show the first 5 non-hidden open tasks. The server sends up to 15,
  // so rotating out reveals queued ones below.
  const tasks = (brief?.tasks || []).filter((t) => !hiddenIds.has(t.id)).slice(0, 5);
  const overdueMoments = brief?.overdueMomentsList || [];
  const overdueContacts = brief?.overdueContactsList || [];
  const deadlines = brief?.goalsNearDeadlineList || [];
  const events = brief?.todayEvents || [];

  const hasContent =
    tasks.length > 0 ||
    overdueMoments.length > 0 ||
    overdueContacts.length > 0 ||
    deadlines.length > 0 ||
    events.length > 0;

  return (
    <div className="rounded-[20px] p-5 bg-[#1a1a1a]">
      <p
        className="text-[11px] font-semibold uppercase tracking-[0.12em] mb-3"
        style={{ color: "#c4a46c" }}
      >
        Today · {formatDate(new Date())}
      </p>

      {loading ? (
        <p className="text-[15px] opacity-45 text-text">Gathering your day...</p>
      ) : !brief ? (
        <p className="text-[14px] opacity-45 text-text">Brief unavailable.</p>
      ) : !hasContent ? (
        <p className="text-[15px] text-text opacity-80">
          Clean slate today. Nothing overdue, no fires.
        </p>
      ) : (
        <div className="space-y-4">
          {brief.synthesis && (
            <p className="text-[15px] leading-relaxed text-text">
              {brief.synthesis}
            </p>
          )}
          {tasks.length > 0 && (
            <div>
              <SectionHeader label="Tasks" />
              <div className="space-y-1.5">
                {tasks.map((t) => (
                  <TaskRow
                    key={t.id}
                    task={t}
                    completed={completedIds.has(t.id)}
                    onToggle={toggleTask}
                  />
                ))}
              </div>
            </div>
          )}

          {(overdueMoments.length > 0 || overdueContacts.length > 0) && (
            <div>
              <SectionHeader label="Overdue" />
              <div className="space-y-1.5">
                {overdueMoments.map((m: BriefOverdueMoment) => {
                  const days = daysSince(m.plannedDate);
                  return (
                    <OverdueRow
                      key={`m-${m.id}`}
                      label={m.personName}
                      subtitle={`${days}d late · ${m.goal?.shortName || "moment"}`}
                      goalHref={m.goal ? `/goal/${m.goal.id}` : null}
                      dotColor="#E85D3A"
                    />
                  );
                })}
                {overdueContacts.map((c: BriefOverdueContact) => {
                  const days = daysSince(c.nextReachOut);
                  return (
                    <OverdueRow
                      key={`c-${c.id}`}
                      label={c.name}
                      subtitle={`${days}d late · reach-out${c.goal ? ` · ${c.goal.shortName}` : ""}`}
                      goalHref={c.goal ? `/goal/${c.goal.id}` : null}
                      dotColor="#E85D3A"
                    />
                  );
                })}
              </div>
            </div>
          )}

          {deadlines.length > 0 && (
            <div>
              <SectionHeader label="Deadlines" />
              <div className="space-y-1.5">
                {deadlines.map((d: BriefGoalDeadline) => (
                  <a
                    key={d.id}
                    href={`/goal/${d.id}`}
                    className="flex items-start gap-2.5 hover:opacity-80 transition-opacity"
                  >
                    <span
                      className="w-1.5 h-1.5 rounded-full mt-[7px] flex-shrink-0"
                      style={{ backgroundColor: d.color }}
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-[13px] text-text truncate">{d.title}</p>
                      <p className="text-[11px] opacity-45 text-text">
                        {d.daysLeft === 0
                          ? "due today"
                          : d.daysLeft === 1
                            ? "1 day left"
                            : `${d.daysLeft} days left`}
                      </p>
                    </div>
                  </a>
                ))}
              </div>
            </div>
          )}

          {events.length > 0 && (
            <div>
              <SectionHeader label="On your calendar" />
              <div className="space-y-1.5">
                {events.map((ev, i) => (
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
            </div>
          )}
        </div>
      )}

      {brief && (
        <p className="text-[10px] opacity-25 text-text mt-3">
          Updated {formatRelativeTime(brief.generatedAt)}
        </p>
      )}
    </div>
  );
}
