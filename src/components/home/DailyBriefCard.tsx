"use client";

import { useEffect, useRef, useState } from "react";
import type {
  DailyBrief,
  BriefTask,
  BriefGoalRef,
  BriefOverdueMoment,
  BriefOverdueContact,
  BriefGoalDeadline,
} from "@/app/api/daily-brief/route";
import { createClient } from "@/lib/supabase";
import { COLORS, TYPE } from "@/lib/type-scale";
import EditorialLabel from "@/components/editorial/EditorialLabel";
import EditorialDetail from "@/components/editorial/EditorialDetail";
import { TasksDetail } from "@/components/Tasks";

// After a task is checked, keep the line-through visible for this long before
// rotating it out and pulling the next queued task into its slot. Long enough
// to undo a mis-click; short enough that the list stays useful.
const ROTATE_OUT_MS = 5000;
const FAINT_RULE = `1px solid ${COLORS.blue}`;

function formatDate(now: Date): string {
  return now.toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  });
}

function daysSince(dateStr: string): number {
  const d = new Date(dateStr + "T00:00:00");
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  return Math.floor((now.getTime() - d.getTime()) / 86400000);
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

  const textStyle: React.CSSProperties = {
    flex: 1,
    ...TYPE.caption,
    color: COLORS.blue,
    minWidth: 0,
    textDecoration: completed ? "line-through" : "none",
    textDecorationColor: COLORS.blue,
  };

  return (
    <div style={{ display: "flex", alignItems: "flex-start", gap: 12 }}>
      <button
        onClick={handleCheck}
        aria-label={completed ? "Mark task incomplete" : "Complete task"}
        style={{
          width: 18,
          height: 18,
          marginTop: 2,
          border: `2px solid ${COLORS.blue}`,
          borderRadius: 3,
          background: completed ? COLORS.blue : "transparent",
          color: COLORS.bg,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          flexShrink: 0,
          cursor: "pointer",
          padding: 0,
          transition: "background-color 150ms",
        }}
      >
        {completed && (
          <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
            <polyline
              points="2 6 5 9 10 3"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        )}
      </button>
      {disabled ? (
        <span style={textStyle}>
          {task.text}
          <span
            style={{
              marginLeft: 10,
              ...TYPE.caption,
              color: COLORS.blue,
              verticalAlign: "baseline",
            }}
          >
            · General
          </span>
        </span>
      ) : (
        <a href={href} style={{ ...textStyle, color: COLORS.blue, textDecoration: completed ? "line-through" : "none" }}>
          {task.text}
          {task.goal && (
            <span
              style={{
                marginLeft: 10,
                ...TYPE.caption,
                color: COLORS.blue,
                verticalAlign: "baseline",
              }}
            >
              · {task.goal.shortName}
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
  completed,
  onComplete,
  ariaCompleteLabel,
}: {
  label: string;
  subtitle: string;
  goalHref: string | null;
  completed: boolean;
  onComplete: () => void;
  ariaCompleteLabel: string;
}) {
  function handleCheck(e: React.MouseEvent) {
    // Sit inside the row's <a> so without these the checkbox tap also
    // navigates to the goal page.
    e.preventDefault();
    e.stopPropagation();
    if (!completed) onComplete();
  }

  const textWrap: React.CSSProperties = {
    flex: 1,
    minWidth: 0,
    color: COLORS.blue,
    textDecoration: completed ? "line-through" : "none",
    textDecorationColor: COLORS.blue,
  };

  const inner = (
    <>
      <p style={{ ...TYPE.emphasis, color: COLORS.blue, margin: 0 }}>{label}</p>
      <p style={{ ...TYPE.caption, color: COLORS.blue, margin: "2px 0 0" }}>{subtitle}</p>
    </>
  );

  return (
    <div
      style={{
        display: "flex",
        alignItems: "flex-start",
        gap: 12,
        padding: "8px 0",
      }}
    >
      <button
        onClick={handleCheck}
        disabled={completed}
        aria-label={completed ? "Logged" : ariaCompleteLabel}
        style={{
          // marginTop nudges checkbox center to align with the emphasis-line
          // baseline (24px / 1.25 lh = 30px line; checkbox 18px → +6px).
          width: 18,
          height: 18,
          marginTop: 6,
          border: `2px solid ${COLORS.blue}`,
          borderRadius: 3,
          background: completed ? COLORS.blue : "transparent",
          color: COLORS.bg,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          flexShrink: 0,
          cursor: completed ? "default" : "pointer",
          padding: 0,
          transition: "background-color 150ms",
        }}
      >
        {completed && (
          <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
            <polyline
              points="2 6 5 9 10 3"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        )}
      </button>
      {goalHref ? (
        <a href={goalHref} style={{ ...textWrap, textDecoration: completed ? "line-through" : "none" }}>
          {inner}
        </a>
      ) : (
        <div style={textWrap}>{inner}</div>
      )}
    </div>
  );
}

export default function DailyBriefCard({ userId }: { userId: string }) {
  const [brief, setBrief] = useState<DailyBrief | null>(null);
  const [loading, setLoading] = useState(true);
  const [completedIds, setCompletedIds] = useState<Set<string>>(new Set());
  const [hiddenIds, setHiddenIds] = useState<Set<string>>(new Set());
  // Overdue rows track separately so checking a task can't collide with
  // checking a contact / moment that happens to share an id. Keys are
  // namespaced ("c-<contactId>", "m-<momentId>").
  const [completedOverdueKeys, setCompletedOverdueKeys] = useState<Set<string>>(new Set());
  const [hiddenOverdueKeys, setHiddenOverdueKeys] = useState<Set<string>>(new Set());
  const [addOpen, setAddOpen] = useState(false);
  const [tasksExpanded, setTasksExpanded] = useState(false);
  const [allTasks, setAllTasks] = useState<BriefTask[] | null>(null);
  const [allTasksCount, setAllTasksCount] = useState<number | null>(null);
  const rotateTimers = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());
  const supabase = createClient();

  useEffect(() => {
    // Pass the user's IANA timezone so the server-side AI synthesis can
    // format today's calendar times in local wall-clock, not UTC. Without
    // this, a 1:35 PM ET meeting reads as "5:35" in the brief.
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    fetch(`/api/daily-brief?tz=${encodeURIComponent(tz)}`)
      .then((r) => r.json())
      .then((data) => {
        setBrief(data);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  // Fetch the full cross-goal pending task list for the "Tasks" expand/
  // contract toggle. Sorted by [goal sort_order, task sort_order] so the
  // inline list honors the same priority as the brief's top 5.
  useEffect(() => {
    (async () => {
      const [tasksRes, goalsRes] = await Promise.all([
        supabase
          .from("tasks")
          .select("id, text, goal_id, sort_order, created_at")
          .eq("user_id", userId)
          .eq("completed", false),
        supabase
          .from("goals")
          .select("id, title, short_name, color, sort_order")
          .eq("user_id", userId)
          .eq("active", true),
      ]);
      const goalsData =
        (goalsRes.data as {
          id: string;
          title: string;
          short_name: string | null;
          color: string;
          sort_order: number;
        }[]) || [];
      const goalOrderById = new Map<string, number>();
      const goalRefById = new Map<string, BriefGoalRef>();
      for (const g of goalsData) {
        goalOrderById.set(g.id, g.sort_order);
        goalRefById.set(g.id, {
          id: g.id,
          shortName: g.short_name || g.title,
          color: g.color,
        });
      }
      const priorityOf = (goalId: string | null): number =>
        goalId ? goalOrderById.get(goalId) ?? Number.MAX_SAFE_INTEGER : Number.MAX_SAFE_INTEGER;

      const tasksData =
        (tasksRes.data as {
          id: string;
          text: string;
          goal_id: string | null;
          sort_order: number;
          created_at: string;
        }[]) || [];
      const sorted = tasksData.slice().sort((a, b) => {
        const p = priorityOf(a.goal_id) - priorityOf(b.goal_id);
        if (p !== 0) return p;
        const so = (a.sort_order ?? 0) - (b.sort_order ?? 0);
        if (so !== 0) return so;
        return (b.created_at || "").localeCompare(a.created_at || "");
      });
      const mapped: BriefTask[] = sorted.map((t) => ({
        id: t.id,
        text: t.text,
        goal: t.goal_id ? goalRefById.get(t.goal_id) || null : null,
      }));
      setAllTasks(mapped);
      setAllTasksCount(mapped.length);
    })();
  }, [supabase, userId]);

  useEffect(() => {
    const timers = rotateTimers.current;
    return () => {
      timers.forEach((t) => clearTimeout(t));
      timers.clear();
    };
  }, []);

  async function toggleTask(id: string, next: boolean) {
    setCompletedIds((prev) => {
      const out = new Set(prev);
      if (next) out.add(id);
      else out.delete(id);
      return out;
    });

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
      const pending = rotateTimers.current.get(id);
      if (pending) {
        clearTimeout(pending);
        rotateTimers.current.delete(id);
      }
    }
  }

  async function completeOverdueContact(id: string) {
    const key = `c-${id}`;
    setCompletedOverdueKeys((prev) => new Set(prev).add(key));
    try {
      const res = await fetch(`/api/contacts/${id}/log-interaction`, {
        method: "POST",
      });
      if (!res.ok) throw new Error(String(res.status));
      const timer = setTimeout(() => {
        setHiddenOverdueKeys((prev) => new Set(prev).add(key));
        rotateTimers.current.delete(key);
      }, ROTATE_OUT_MS);
      rotateTimers.current.set(key, timer);
    } catch {
      // Revert the optimistic check so the user can try again.
      setCompletedOverdueKeys((prev) => {
        const next = new Set(prev);
        next.delete(key);
        return next;
      });
    }
  }

  async function completeOverdueMoment(id: string) {
    const key = `m-${id}`;
    setCompletedOverdueKeys((prev) => new Set(prev).add(key));
    try {
      const res = await fetch(`/api/networking-moments/${id}/complete`, {
        method: "POST",
      });
      if (!res.ok) throw new Error(String(res.status));
      const timer = setTimeout(() => {
        setHiddenOverdueKeys((prev) => new Set(prev).add(key));
        rotateTimers.current.delete(key);
      }, ROTATE_OUT_MS);
      rotateTimers.current.set(key, timer);
    } catch {
      setCompletedOverdueKeys((prev) => {
        const next = new Set(prev);
        next.delete(key);
        return next;
      });
    }
  }

  const visibleAllTasks = (allTasks || []).filter((t) => !hiddenIds.has(t.id));
  const shownTasks = tasksExpanded ? visibleAllTasks : visibleAllTasks.slice(0, 5);
  const hasHiddenTasks = visibleAllTasks.length > shownTasks.length;
  const overdueMoments = (brief?.overdueMomentsList || []).filter(
    (m) => !hiddenOverdueKeys.has(`m-${m.id}`)
  );
  const overdueContacts = (brief?.overdueContactsList || []).filter(
    (c) => !hiddenOverdueKeys.has(`c-${c.id}`)
  );
  const deadlines = brief?.goalsNearDeadlineList || [];
  const events = brief?.todayEvents || [];

  const hasContent =
    (allTasksCount ?? 0) > 0 ||
    overdueMoments.length > 0 ||
    overdueContacts.length > 0 ||
    deadlines.length > 0 ||
    events.length > 0;

  return (
    <section style={{ padding: "32px 0", borderBottom: `1px solid ${COLORS.blue}` }}>
      <EditorialLabel>Today · {formatDate(new Date())}</EditorialLabel>

      {loading ? (
        <p style={{ ...TYPE.body, color: COLORS.blue, margin: "12px 0 0" }}>
          Gathering your day…
        </p>
      ) : !brief ? (
        <p style={{ ...TYPE.body, color: COLORS.blue, margin: "12px 0 0" }}>
          Brief unavailable.
        </p>
      ) : (
        <>
          {!hasContent && (
            <p
              style={{
                ...TYPE.emphasis,
                color: COLORS.blue,
                margin: "16px 0 32px",
                maxWidth: 720,
              }}
            >
              Clean slate today. Nothing overdue, no fires.
            </p>
          )}

          {hasContent && brief.synthesis && (
            <p
              style={{
                ...TYPE.emphasis,
                color: COLORS.blue,
                margin: "16px 0 32px",
                maxWidth: 780,
              }}
            >
              {brief.synthesis}
            </p>
          )}

          <div style={{ marginBottom: 24 }}>
            <div
              style={{
                display: "flex",
                alignItems: "baseline",
                justifyContent: "space-between",
                gap: 12,
              }}
            >
              <button
                onClick={() => setTasksExpanded((v) => !v)}
                aria-expanded={tasksExpanded}
                disabled={!hasHiddenTasks && !tasksExpanded}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  ...TYPE.caption,
                  
                  color: COLORS.blue,
                  background: "transparent",
                  border: "none",
                  padding: 0,
                  cursor:
                    hasHiddenTasks || tasksExpanded ? "pointer" : "default",
                }}
              >
                <span>
                  Tasks
                  {allTasksCount !== null && allTasksCount > 0 && (
                    <span style={{ marginLeft: 8 }}>{allTasksCount}</span>
                  )}
                </span>
                {(hasHiddenTasks || tasksExpanded) && (
                  <svg
                    width="10"
                    height="10"
                    viewBox="0 0 14 14"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    style={{
                      transform: tasksExpanded ? "rotate(90deg)" : "rotate(0deg)",
                      transition: "transform 180ms ease",
                    }}
                  >
                    <polyline points="5 2 10 7 5 12" />
                  </svg>
                )}
              </button>
              <button
                onClick={() => setAddOpen(true)}
                style={{
                  ...TYPE.caption,
                  
                  color: COLORS.blue,
                  background: "transparent",
                  border: "none",
                  padding: 0,
                  cursor: "pointer",
                }}
              >
                + add a task
              </button>
            </div>
            {shownTasks.length > 0 && (
              <div style={{ marginTop: 10 }}>
                {shownTasks.map((t, i) => (
                  <div
                    key={t.id}
                    style={{
                      padding: "4px 0",
                      borderBottom: i === shownTasks.length - 1 ? "none" : FAINT_RULE,
                    }}
                  >
                    <TaskRow
                      task={t}
                      completed={completedIds.has(t.id)}
                      onToggle={toggleTask}
                    />
                  </div>
                ))}
              </div>
            )}
            {allTasksCount === 0 && (
              <p style={{ ...TYPE.caption, color: COLORS.blue, margin: "10px 0 0" }}>
                No open tasks. Add one to get started.
              </p>
            )}
          </div>

          {(overdueMoments.length > 0 || overdueContacts.length > 0) && (
            <div style={{ marginBottom: 24 }}>
              <EditorialLabel>Overdue</EditorialLabel>
              <div style={{ marginTop: 8 }}>
                {overdueMoments.map((m: BriefOverdueMoment) => {
                  const days = daysSince(m.plannedDate);
                  return (
                    <OverdueRow
                      key={`m-${m.id}`}
                      label={m.personName}
                      subtitle={`${days}d late · ${m.goal?.shortName || "moment"}`}
                      goalHref={m.goal ? `/goal/${m.goal.id}` : null}
                      completed={completedOverdueKeys.has(`m-${m.id}`)}
                      onComplete={() => completeOverdueMoment(m.id)}
                      ariaCompleteLabel={`Mark ${m.personName} moment as done`}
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
                      completed={completedOverdueKeys.has(`c-${c.id}`)}
                      onComplete={() => completeOverdueContact(c.id)}
                      ariaCompleteLabel={`Logged outreach to ${c.name}`}
                    />
                  );
                })}
              </div>
            </div>
          )}

          {deadlines.length > 0 && (
            <div style={{ marginBottom: 24 }}>
              <EditorialLabel>Deadlines</EditorialLabel>
              <div style={{ marginTop: 8 }}>
                {deadlines.map((d: BriefGoalDeadline) => (
                  <a
                    key={d.id}
                    href={`/goal/${d.id}`}
                    style={{
                      display: "flex",
                      alignItems: "flex-start",
                      gap: 12,
                      padding: "8px 0",
                      color: COLORS.blue,
                      textDecoration: "none",
                    }}
                  >
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <p style={{ ...TYPE.emphasis, color: COLORS.blue, margin: 0 }}>{d.title}</p>
                      <p style={{ ...TYPE.caption, color: COLORS.blue, margin: "2px 0 0" }}>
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

          {(() => {
            // Timed events are already surfaced at the top (Next Up) and
            // in the full Calendar card at the bottom — skip them here.
            const allDaySingle = events.filter((e) => e.allDay && (e.spanDays ?? 1) === 1);
            const ongoing = events.filter((e) => e.allDay && (e.spanDays ?? 1) > 1);
            return (
              <>
                {allDaySingle.length > 0 && (
                  <div style={{ marginBottom: 24 }}>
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
                            borderBottom:
                              i === allDaySingle.length - 1 ? "none" : FAINT_RULE,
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
                  <div>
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
                            borderBottom:
                              i === ongoing.length - 1 ? "none" : FAINT_RULE,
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
            );
          })()}
        </>
      )}

      <EditorialDetail
        isOpen={addOpen}
        onClose={() => setAddOpen(false)}
        title="Tasks"
      >
        <TasksDetail userId={userId} goalId={null} scope="all" />
      </EditorialDetail>
    </section>
  );
}
