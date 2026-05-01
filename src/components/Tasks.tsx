"use client";

import { useState, useEffect, useRef } from "react";
import { motion, Reorder, useDragControls } from "framer-motion";
import { createClient } from "@/lib/supabase";
import { getDateFields } from "@/lib/dates";
import { COLORS, TYPE } from "@/lib/type-scale";
import EditorialLabel from "./editorial/EditorialLabel";
import type { Task } from "@/lib/types";
import AnimatedNumber from "./AnimatedNumber";
import CalendarPreview, {
  type CalendarPreviewValue,
} from "./tasks/CalendarPreview";
import { parseWithFallback, localIsoToUtcIso, toLocalInputString } from "@/lib/parse-datetime";
import { persistTaskOrder } from "@/lib/reorder-goals";
import { useLongPressDrag } from "@/lib/use-long-press-drag";

const summaryStat: React.CSSProperties = {
  ...TYPE.display,
  
  color: COLORS.blue,
  letterSpacing: "-0.02em",
  fontVariantNumeric: "tabular-nums",
  display: "inline-block",
};

const inputStyle: React.CSSProperties = {
  width: "100%",
  padding: "10px 12px",
  ...TYPE.body,
};

function initialPreviewFor(task: Task): CalendarPreviewValue | null {
  if (!task.scheduled_at) return null;
  if (task.all_day) {
    return {
      enabled: true,
      localIso: `${task.scheduled_at.slice(0, 10)}T00:00`,
      allDay: true,
    };
  }
  return {
    enabled: true,
    localIso: toLocalInputString(new Date(task.scheduled_at), true),
    allDay: false,
  };
}

interface EditTaskForm {
  text: string;
  notes: string;
  preview: CalendarPreviewValue | null;
}

interface PendingTaskRowProps {
  task: Task;
  goalTag: string | null;
  showTag: boolean;
  isLast: boolean;
  isEditing: boolean;
  editForm: EditTaskForm;
  onEditFormChange: (next: EditTaskForm) => void;
  onStartEdit: () => void;
  onSaveEdit: () => void;
  onCancelEdit: () => void;
  onToggle: () => void;
  onDelete: () => void;
}

function PendingTaskRow({
  task,
  goalTag,
  showTag,
  isLast,
  isEditing,
  editForm,
  onEditFormChange,
  onStartEdit,
  onSaveEdit,
  onCancelEdit,
  onToggle,
  onDelete,
}: PendingTaskRowProps) {
  const controls = useDragControls();
  const [dragging, setDragging] = useState(false);
  const { ref, grabbed, pressHandlers, suppressClickIfPressed } =
    useLongPressDrag<HTMLParagraphElement>(controls);
  const active = grabbed || dragging;

  return (
    <Reorder.Item
      value={task}
      as="div"
      dragListener={false}
      dragControls={controls}
      onDragStart={() => setDragging(true)}
      onDragEnd={() => setDragging(false)}
      animate={{
        scale: active ? 1.03 : 1,
        boxShadow: active
          ? "0 12px 28px rgba(0, 55, 255, 0.18)"
          : "0 0 0 rgba(0, 55, 255, 0)",
      }}
      transition={{ type: "spring", stiffness: 350, damping: 28 }}
      style={{
        display: isEditing ? "block" : "flex",
        alignItems: "flex-start",
        gap: 12,
        padding: isEditing ? "16px 0" : "14px 0",
        borderBottom: isLast ? "none" : `1px solid ${COLORS.blue}`,
        background: COLORS.bg,
        position: "relative",
        zIndex: active ? 5 : 1,
        touchAction: active ? "none" : "pan-y",
      }}
    >
      {isEditing ? (
        <div>
          <input
            value={editForm.text}
            onChange={(e) =>
              onEditFormChange({ ...editForm, text: e.target.value })
            }
            placeholder="Task"
            style={{ ...inputStyle, marginBottom: 8 }}
            autoFocus
          />
          <textarea
            value={editForm.notes}
            onChange={(e) =>
              onEditFormChange({ ...editForm, notes: e.target.value })
            }
            placeholder="Notes"
            style={{ ...inputStyle, minHeight: 60, resize: "none", marginBottom: 8 }}
          />
          {editForm.preview ? (
            <CalendarPreview
              value={editForm.preview}
              onChange={(p) => onEditFormChange({ ...editForm, preview: p })}
            />
          ) : (
            <button
              onClick={() => {
                const dateOnly = toLocalInputString(new Date(), false).slice(0, 10);
                onEditFormChange({
                  ...editForm,
                  preview: {
                    enabled: true,
                    localIso: `${dateOnly}T09:00`,
                    allDay: false,
                  },
                });
              }}
              style={{
                ...TYPE.caption,
                background: "transparent",
                color: COLORS.blue,
                border: `1px solid ${COLORS.blue}`,
                padding: "6px 10px",
                cursor: "pointer",
                borderRadius: 0,
              }}
            >
              + Schedule
            </button>
          )}
          <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
            <button
              onClick={onSaveEdit}
              disabled={!editForm.text.trim()}
              style={{
                padding: "8px 16px",
                ...TYPE.caption,
                background: COLORS.blue,
                color: COLORS.bg,
                border: "none",
                cursor: editForm.text.trim() ? "pointer" : "not-allowed",
              }}
            >
              Save
            </button>
            <button
              onClick={onCancelEdit}
              style={{
                padding: "8px 16px",
                ...TYPE.caption,
                background: "transparent",
                color: COLORS.blue,
                border: `1px solid ${COLORS.blue}`,
                cursor: "pointer",
                borderRadius: 0,
              }}
            >
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <>
          <Checkbox checked={false} onClick={onToggle} />
          <p
            ref={ref}
            onClick={(e) => {
              suppressClickIfPressed(e);
              if (e.defaultPrevented) return;
              onStartEdit();
            }}
            {...pressHandlers}
            style={{
              flex: 1,
              ...TYPE.caption,
              margin: 0,
              minWidth: 0,
              WebkitUserSelect: "none",
              userSelect: "none",
              WebkitTouchCallout: "none",
              WebkitTapHighlightColor: "transparent",
              cursor: active ? "grabbing" : "pointer",
              touchAction: "pan-y",
            }}
          >
            {task.text}
            {showTag && (
              <span
                style={{
                  ...TYPE.caption,
                  color: COLORS.blue,
                  marginLeft: 8,
                }}
              >
                · {goalTag ?? "General"}
              </span>
            )}
          </p>
          <button
            onClick={onDelete}
            aria-label="Delete"
            style={{
              width: 28,
              height: 28,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              ...TYPE.body,
              background: "transparent",
              color: COLORS.blue,
              border: "none",
              cursor: "pointer",
              flexShrink: 0,
            }}
          >
            ×
          </button>
        </>
      )}
    </Reorder.Item>
  );
}

function Checkbox({ checked, onClick }: { checked: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      aria-label={checked ? "Mark incomplete" : "Mark complete"}
      aria-pressed={checked}
      style={{
        marginTop: 2,
        width: 18,
        height: 18,
        flexShrink: 0,
        border: `1.5px solid ${COLORS.blue}`,
        background: checked ? COLORS.blue : "transparent",
        cursor: "pointer",
        padding: 0,
        borderRadius: 0,
      }}
    />
  );
}

export function TasksCard({
  pendingCount,
  completedToday,
}: {
  pendingCount: number;
  completedToday: number;
}) {
  return (
    <div>
      <EditorialLabel>Tasks</EditorialLabel>
      <div style={{ marginTop: 8 }}>
        <AnimatedNumber value={pendingCount} className="" style={summaryStat} />
      </div>
      <p style={{ ...TYPE.caption, color: COLORS.blue, margin: "6px 0 0" }}>
        to do
      </p>
      {completedToday > 0 && (
        <p style={{ ...TYPE.caption, color: COLORS.blue, margin: "6px 0 0", fontVariantNumeric: "tabular-nums" }}>
          {completedToday} done today
        </p>
      )}
    </div>
  );
}

export function TasksDetail({
  userId,
  goalId,
  scope,
}: {
  userId: string;
  /** Target goal for new tasks added from this view. null = Inbox. */
  goalId: string | null;
  /** Fetch scope. "all" lists every task across the user; undefined scopes to goalId. */
  scope?: "all";
}) {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [input, setInput] = useState("");
  const [showCompleted, setShowCompleted] = useState(false);
  const [preview, setPreview] = useState<CalendarPreviewValue | null>(null);
  const [calendarNotice, setCalendarNotice] = useState<string | null>(null);
  const [goalTags, setGoalTags] = useState<Map<string, string>>(new Map());
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<EditTaskForm>({
    text: "",
    notes: "",
    preview: null,
  });
  const editOriginalTextRef = useRef("");
  const parseSeqRef = useRef(0);
  const editParseSeqRef = useRef(0);
  const supabase = createClient();

  useEffect(() => {
    const base = supabase.from("tasks").select("*").eq("user_id", userId);
    const scoped =
      scope === "all"
        ? base
        : goalId === null
          ? base.is("goal_id", null)
          : base.eq("goal_id", goalId);
    scoped
      .order("completed", { ascending: true })
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: false })
      .then(({ data }: any) => {
        if (data) setTasks(data);
      });
  }, [supabase, userId, goalId, scope]);

  // When showing all tasks, fetch a goal-id → short_name map for row tags.
  useEffect(() => {
    if (scope !== "all") return;
    supabase
      .from("goals")
      .select("id, short_name, title")
      .eq("user_id", userId)
      .then(({ data }: any) => {
        if (!data) return;
        const next = new Map<string, string>();
        for (const g of data as { id: string; short_name: string | null; title: string }[]) {
          next.set(g.id, g.short_name || g.title);
        }
        setGoalTags(next);
      });
  }, [supabase, userId, scope]);

  // Debounced NL date parsing: runs 250ms after the last keystroke.
  useEffect(() => {
    const text = input.trim();
    if (text.length < 3) {
      setPreview(null);
      return;
    }
    const seq = ++parseSeqRef.current;
    const handle = setTimeout(async () => {
      const parsed = await parseWithFallback(text);
      if (seq !== parseSeqRef.current) return;
      if (!parsed) {
        setPreview(null);
        return;
      }
      setPreview({
        enabled: true,
        localIso: parsed.localIso,
        allDay: parsed.allDay,
      });
    }, 250);
    return () => clearTimeout(handle);
  }, [input]);

  // NL parsing for the edit-form title — only fires when the user has changed
  // the title from its original value. Skips the initial render so we don't
  // overwrite an existing schedule with a false-positive parse of the original
  // text (e.g. "Send tomorrow's report").
  useEffect(() => {
    if (!editingTaskId) return;
    const text = editForm.text.trim();
    if (text === editOriginalTextRef.current.trim()) return;
    if (text.length < 3) return;
    const seq = ++editParseSeqRef.current;
    const handle = setTimeout(async () => {
      const parsed = await parseWithFallback(text);
      if (seq !== editParseSeqRef.current) return;
      if (!parsed) return;
      setEditForm((f) => ({
        ...f,
        preview: {
          enabled: true,
          localIso: parsed.localIso,
          allDay: parsed.allDay,
        },
      }));
    }, 250);
    return () => clearTimeout(handle);
  }, [editForm.text, editingTaskId]);

  async function addTask() {
    const text = input.trim();
    if (!text) return;

    const activePreview = preview?.enabled ? preview : null;
    const scheduledUtc = activePreview
      ? activePreview.allDay
        ? `${activePreview.localIso.slice(0, 10)}T00:00:00Z`
        : localIsoToUtcIso(activePreview.localIso)
      : null;

    setInput("");
    setPreview(null);

    const { data: inserted, error } = await supabase
      .from("tasks")
      .insert({
        user_id: userId,
        goal_id: goalId,
        text,
        scheduled_at: scheduledUtc,
        all_day: activePreview?.allDay ?? false,
      })
      .select()
      .single();

    if (error || !inserted) return;

    const newTask = inserted as Task;
    setTasks((prev) => [newTask, ...prev]);

    if (activePreview) {
      try {
        const res = await fetch("/api/calendar/events", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            summary: text,
            start: activePreview.allDay
              ? activePreview.localIso.slice(0, 10)
              : scheduledUtc,
            allDay: activePreview.allDay,
          }),
        });
        if (res.ok) {
          const body = (await res.json()) as {
            eventId: string;
            calendarId: string;
          };
          await supabase
            .from("tasks")
            .update({
              google_event_id: body.eventId,
              google_calendar_id: body.calendarId,
            })
            .eq("id", newTask.id);
          setTasks((prev) =>
            prev.map((t) =>
              t.id === newTask.id
                ? {
                    ...t,
                    google_event_id: body.eventId,
                    google_calendar_id: body.calendarId,
                  }
                : t
            )
          );
        } else {
          const bodyText = await res.text();
          console.warn("calendar create failed", bodyText);
          if (res.status === 412) {
            setCalendarNotice(
              "Calendar write permission not granted. Reconnect Google Calendar to enable event creation."
            );
          } else {
            setCalendarNotice("Couldn't create calendar event. Task saved.");
          }
        }
      } catch (e) {
        console.warn("calendar create error", e);
        setCalendarNotice("Couldn't reach calendar. Task saved.");
      }
    }
  }

  async function toggleTask(task: Task) {
    const newCompleted = !task.completed;
    const now = new Date();

    setTasks((prev) =>
      prev.map((t) =>
        t.id === task.id
          ? {
              ...t,
              completed: newCompleted,
              completed_at: newCompleted ? now.toISOString() : null,
            }
          : t
      )
    );

    await supabase
      .from("tasks")
      .update({
        completed: newCompleted,
        completed_at: newCompleted ? now.toISOString() : null,
      })
      .eq("id", task.id);

    if (newCompleted) {
      const { entry_date, week_year, month, quarter, year } = getDateFields(now);
      await supabase.from("daily_proofs").insert({
        user_id: userId,
        goal_id: goalId,
        text: task.text,
        entry_date,
        week_year,
        month,
        quarter,
        year,
      });
    }
  }

  function startEdit(task: Task) {
    editOriginalTextRef.current = task.text;
    setEditForm({
      text: task.text,
      notes: task.notes || "",
      preview: initialPreviewFor(task),
    });
    setEditingTaskId(task.id);
  }

  function cancelEdit() {
    setEditingTaskId(null);
  }

  async function saveTaskEdit(task: Task) {
    const newText = editForm.text.trim();
    if (!newText) return;

    const newPreview = editForm.preview?.enabled ? editForm.preview : null;
    const newScheduledUtc = newPreview
      ? newPreview.allDay
        ? `${newPreview.localIso.slice(0, 10)}T00:00:00Z`
        : localIsoToUtcIso(newPreview.localIso)
      : null;
    const newAllDay = newPreview?.allDay ?? false;
    const newNotes = editForm.notes.trim() || null;

    const oldTime = task.scheduled_at ? new Date(task.scheduled_at).getTime() : null;
    const newTime = newScheduledUtc ? new Date(newScheduledUtc).getTime() : null;
    const scheduleChanged = oldTime !== newTime || newAllDay !== task.all_day;

    const updates: Record<string, unknown> = {
      text: newText,
      notes: newNotes,
    };
    if (scheduleChanged) {
      updates.scheduled_at = newScheduledUtc;
      updates.all_day = newAllDay;
    }

    setTasks((prev) =>
      prev.map((t) =>
        t.id === task.id
          ? {
              ...t,
              text: newText,
              notes: newNotes,
              ...(scheduleChanged
                ? { scheduled_at: newScheduledUtc, all_day: newAllDay }
                : {}),
            }
          : t
      )
    );
    setEditingTaskId(null);

    await supabase.from("tasks").update(updates).eq("id", task.id);

    if (!scheduleChanged) return;

    // Calendar sync: delete old event, then create the new one.
    if (task.google_event_id) {
      const calendarId = task.google_calendar_id || "primary";
      fetch(
        `/api/calendar/events/${encodeURIComponent(task.google_event_id)}?calendarId=${encodeURIComponent(calendarId)}`,
        { method: "DELETE" }
      ).catch((e) => console.warn("calendar delete error", e));
      await supabase
        .from("tasks")
        .update({ google_event_id: null, google_calendar_id: null })
        .eq("id", task.id);
      setTasks((prev) =>
        prev.map((t) =>
          t.id === task.id
            ? { ...t, google_event_id: null, google_calendar_id: null }
            : t
        )
      );
    }

    if (newPreview && newScheduledUtc) {
      try {
        const res = await fetch("/api/calendar/events", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            summary: newText,
            start: newPreview.allDay
              ? newPreview.localIso.slice(0, 10)
              : newScheduledUtc,
            allDay: newPreview.allDay,
          }),
        });
        if (res.ok) {
          const body = (await res.json()) as { eventId: string; calendarId: string };
          await supabase
            .from("tasks")
            .update({
              google_event_id: body.eventId,
              google_calendar_id: body.calendarId,
            })
            .eq("id", task.id);
          setTasks((prev) =>
            prev.map((t) =>
              t.id === task.id
                ? { ...t, google_event_id: body.eventId, google_calendar_id: body.calendarId }
                : t
            )
          );
        } else if (res.status === 412) {
          setCalendarNotice(
            "Calendar write permission not granted. Reconnect Google Calendar to enable event creation."
          );
        } else {
          setCalendarNotice("Couldn't update calendar event. Task saved.");
        }
      } catch (e) {
        console.warn("calendar create error", e);
        setCalendarNotice("Couldn't reach calendar. Task saved.");
      }
    }
  }

  function handlePendingReorder(newPending: Task[]) {
    const completedTasks = tasks.filter((t) => t.completed);
    setTasks([...newPending, ...completedTasks]);
    persistTaskOrder(
      supabase,
      newPending.map((t) => t.id)
    );
  }

  async function deleteTask(id: string) {
    const target = tasks.find((t) => t.id === id);
    setTasks((prev) => prev.filter((t) => t.id !== id));
    if (target?.google_event_id) {
      const calendarId = target.google_calendar_id || "primary";
      // Fire-and-forget; swallow errors (calendar sync is best-effort).
      fetch(
        `/api/calendar/events/${encodeURIComponent(target.google_event_id)}?calendarId=${encodeURIComponent(calendarId)}`,
        { method: "DELETE" }
      ).catch((e) => console.warn("calendar delete error", e));
    }
    await supabase.from("tasks").delete().eq("id", id);
  }

  const pending = tasks.filter((t) => !t.completed);
  const completed = tasks.filter((t) => t.completed);

  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") addTask();
          }}
          placeholder="Add a task..."
          style={inputStyle}
          autoFocus
        />
        {preview && (
          <CalendarPreview value={preview} onChange={setPreview} />
        )}
        {calendarNotice && (
          <div
            role="status"
            style={{
              marginTop: 10,
              padding: "10px 12px",
              border: `1px solid ${COLORS.blue}`,
              ...TYPE.caption,
              color: COLORS.blue,
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 12,
            }}
          >
            <span>{calendarNotice}</span>
            <button
              onClick={() => setCalendarNotice(null)}
              aria-label="Dismiss"
              style={{
                background: "transparent",
                border: "none",
                color: COLORS.blue,
                cursor: "pointer",
                padding: 0,
                ...TYPE.body,
              }}
            >
              ×
            </button>
          </div>
        )}
        <button
          onClick={addTask}
          disabled={!input.trim()}
          style={{
            width: "100%",
            marginTop: 12,
            padding: "12px 16px",
            ...TYPE.body,
            
            background: COLORS.blue,
            color: COLORS.bg,
            border: "none",
            cursor: input.trim() ? "pointer" : "not-allowed",
          }}
        >
          Add task
        </button>
      </div>

      <Reorder.Group
        axis="y"
        values={pending}
        onReorder={handlePendingReorder}
        style={{ listStyle: "none", padding: 0, margin: 0 }}
      >
        {pending.map((task, i) => (
          <PendingTaskRow
            key={task.id}
            task={task}
            showTag={scope === "all"}
            goalTag={task.goal_id ? goalTags.get(task.goal_id) ?? null : null}
            isLast={i === pending.length - 1}
            isEditing={editingTaskId === task.id}
            editForm={editForm}
            onEditFormChange={setEditForm}
            onStartEdit={() => startEdit(task)}
            onSaveEdit={() => saveTaskEdit(task)}
            onCancelEdit={cancelEdit}
            onToggle={() => toggleTask(task)}
            onDelete={() => deleteTask(task.id)}
          />
        ))}
      </Reorder.Group>

      {pending.length === 0 && completed.length === 0 && (
        <p style={{ ...TYPE.body, textAlign: "center", marginTop: 16 }}>
          No tasks yet. Add something to work on.
        </p>
      )}

      {completed.length > 0 && (
        <div style={{ marginTop: 24 }}>
          <button
            onClick={() => setShowCompleted(!showCompleted)}
            style={{
              ...TYPE.caption,
              background: "transparent",
              color: COLORS.blue,
              border: "none",
              padding: 0,
              cursor: "pointer",
            }}
          >
            {showCompleted ? "Hide" : "Show"} completed ({completed.length})
          </button>
          {showCompleted && (
            <div style={{ marginTop: 12 }}>
              {completed.map((task, i) => (
                <motion.div
                  key={task.id}
                  layout
                  style={{
                    display: "flex",
                    alignItems: "flex-start",
                    gap: 12,
                    padding: "12px 0",
                    borderBottom: i === completed.length - 1 ? "none" : `1px solid ${COLORS.blue}`,
                  }}
                >
                  <Checkbox checked={true} onClick={() => toggleTask(task)} />
                  <p
                    style={{
                      flex: 1,
                      ...TYPE.caption,
                      margin: 0,
                      minWidth: 0,
                      textDecoration: "line-through",
                    }}
                  >
                    {task.text}
                  </p>
                  <button
                    onClick={() => deleteTask(task.id)}
                    aria-label="Delete"
                    style={{
                      width: 28,
                      height: 28,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      ...TYPE.body,
                      background: "transparent",
                      color: COLORS.blue,
                      border: "none",
                      cursor: "pointer",
                      flexShrink: 0,
                    }}
                  >
                    ×
                  </button>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
