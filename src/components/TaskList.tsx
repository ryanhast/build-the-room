"use client";

import { Fragment, useState, useEffect, useRef } from "react";
import { Reorder, useDragControls, motion } from "framer-motion";
import { createClient } from "@/lib/supabase";
import { COLORS, TYPE } from "@/lib/type-scale";
import EditorialLabel from "./editorial/EditorialLabel";
import CalendarPreview, {
  type CalendarPreviewValue,
} from "./tasks/CalendarPreview";
import { parseWithFallback, localIsoToUtcIso, toLocalInputString } from "@/lib/parse-datetime";
import { persistTaskOrder } from "@/lib/reorder-tasks";
import { useLongPressDrag } from "@/lib/use-long-press-drag";
import type { Task, Tag } from "@/lib/types";
import { IS_DEMO, DEMO_TASKS, DEMO_TAGS } from "@/lib/demo";

// After a task is checked it stays in place, struck through, for this long
// before moving to the Done list. Long enough to undo a mis-tap.
const GRACE_MS = 5000;

// A send-to-Claude run still marked working after this long is presumed
// dead (server timeout, crash) and shown as failed so it can be resent.
const CLAUDE_STALE_MS = 10 * 60 * 1000;

type ClaudeState = "working" | "ready" | "failed" | null;

function claudeState(task: Task): ClaudeState {
  if (!task.claude_status) return null;
  if (task.claude_status === "ready") return "ready";
  if (task.claude_status === "failed") return "failed";
  const started = task.claude_requested_at
    ? new Date(task.claude_requested_at).getTime()
    : 0;
  return Date.now() - started > CLAUDE_STALE_MS ? "failed" : "working";
}

// Claude results arrive as light markdown; render them as plain text with
// links and bold flattened to something readable.
function plainify(md: string): string {
  return md
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, "$1 ($2)")
    .replace(/\*\*([^*]+)\*\*/g, "$1");
}

const RULE = `1px solid ${COLORS.blue}`;

// Tag colors assigned in order as new tags are created. One warm family —
// shades of orange only — so no tag ever reads as a status (red = late,
// green = on track). Every shade holds ≥4.5:1 as text on white and as a
// filled chip behind white text.
const TAG_COLORS = ["#C2410C", "#7C2D12", "#B45309", "#A0522D", "#A34009", "#8F3B02"];

const inputStyle: React.CSSProperties = {
  width: "100%",
  padding: "10px 12px",
  ...TYPE.body,
};

function mondayOf(now: Date): Date {
  const d = new Date(now);
  const day = d.getDay();
  d.setDate(d.getDate() - day + (day === 0 ? -6 : 1));
  d.setHours(0, 0, 0, 0);
  return d;
}

function sameYMD(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

/** "today", "today 3:00 PM", "tomorrow", "Thu Sep 11", "was Sep 4". */
function formatDue(task: Task): string | null {
  if (!task.scheduled_at) return null;
  const d = new Date(task.scheduled_at);
  if (Number.isNaN(d.getTime())) return null;
  // All-day tasks store midnight UTC; read the date part directly so the
  // label doesn't shift across timezones.
  const day = task.all_day
    ? new Date(task.scheduled_at.slice(0, 10) + "T00:00:00")
    : d;
  const now = new Date();
  const startOfToday = new Date(now);
  startOfToday.setHours(0, 0, 0, 0);
  const tomorrow = new Date(startOfToday);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const time = task.all_day
    ? ""
    : " " + d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
  if (day < startOfToday) {
    return "was " + day.toLocaleDateString(undefined, { month: "short", day: "numeric" });
  }
  if (sameYMD(day, now)) return "today" + time;
  if (sameYMD(day, tomorrow)) return "tomorrow" + time;
  return (
    day.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" }) + time
  );
}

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

/** 18px visual box inside a 44px hit area. */
function Checkbox({
  checked,
  onClick,
  label,
}: {
  checked: boolean;
  onClick: () => void;
  label: string;
}) {
  return (
    <button
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      aria-label={label}
      aria-pressed={checked}
      style={{
        width: 44,
        height: 44,
        margin: "-10px 0 -10px -13px",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "transparent",
        border: "none",
        cursor: "pointer",
        padding: 0,
        flexShrink: 0,
      }}
    >
      <span
        style={{
          width: 18,
          height: 18,
          border: `1.5px solid ${COLORS.blue}`,
          background: checked ? COLORS.blue : "transparent",
          color: COLORS.bg,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {checked && (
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
      </span>
    </button>
  );
}

function TagChips({
  tags,
  selectedId,
  onSelect,
  onCreate,
}: {
  tags: Tag[];
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  onCreate: (name: string) => Promise<void>;
}) {
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState("");

  // Tag identity lives in the text color itself — no dots, no boxes. The
  // chip borders and selected fill take the tag's own warm shade.
  const chip = (active: boolean, color: string = COLORS.blue): React.CSSProperties => ({
    display: "inline-flex",
    alignItems: "center",
    padding: "5px 12px",
    border: `1px solid ${color}`,
    background: active ? color : "transparent",
    color: active ? COLORS.bg : color,
    ...TYPE.caption,
    cursor: "pointer",
    borderRadius: 0,
    whiteSpace: "nowrap",
  });

  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 10 }}>
      {tags.map((t) => {
        const active = selectedId === t.id;
        return (
          <button key={t.id} onClick={() => onSelect(active ? null : t.id)} style={chip(active, t.color)}>
            {t.short_name || t.title}
          </button>
        );
      })}
      {creating ? (
        <span style={{ display: "inline-flex", gap: 8 }}>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={async (e) => {
              if (e.key === "Enter" && name.trim()) {
                await onCreate(name.trim());
                setName("");
                setCreating(false);
              }
              if (e.key === "Escape") setCreating(false);
            }}
            placeholder="Tag name"
            autoFocus
            style={{ ...TYPE.caption, padding: "5px 10px", width: 120 }}
          />
          <button
            onClick={async () => {
              if (!name.trim()) return setCreating(false);
              await onCreate(name.trim());
              setName("");
              setCreating(false);
            }}
            style={chip(false)}
          >
            Save
          </button>
        </span>
      ) : (
        <button onClick={() => setCreating(true)} style={chip(false)} aria-label="New tag">
          + tag
        </button>
      )}
    </div>
  );
}

interface EditForm {
  text: string;
  notes: string;
  tagId: string | null;
  preview: CalendarPreviewValue | null;
}

function PendingRow({
  task,
  tag,
  struck,
  isLast,
  isEditing,
  tags,
  editForm,
  onEditFormChange,
  onCreateTag,
  onStartEdit,
  onSaveEdit,
  onCancelEdit,
  onDeleteEditing,
  onToggle,
  onSendToClaude,
}: {
  task: Task;
  tag: Tag | null;
  struck: boolean;
  isLast: boolean;
  isEditing: boolean;
  tags: Tag[];
  editForm: EditForm;
  onEditFormChange: (next: EditForm) => void;
  onCreateTag: (name: string) => Promise<string | null>;
  onStartEdit: () => void;
  onSaveEdit: () => void;
  onCancelEdit: () => void;
  onDeleteEditing: () => void;
  onToggle: () => void;
  onSendToClaude: () => void;
}) {
  const controls = useDragControls();
  const [dragging, setDragging] = useState(false);
  const { ref, grabbed, pressHandlers, suppressClickIfPressed } =
    useLongPressDrag<HTMLDivElement>(controls);
  const active = grabbed || dragging;
  const due = formatDue(task);
  const claude = claudeState(task);

  const metaParts: React.ReactNode[] = [];
  if (tag) {
    metaParts.push(
      <span key="tag" style={{ color: tag.color }}>
        {tag.short_name || tag.title}
      </span>
    );
  }
  if (due) metaParts.push(<span key="due">{due}</span>);
  if (claude) {
    metaParts.push(
      <span key="claude">
        {claude === "working"
          ? "Claude · working…"
          : claude === "ready"
            ? "Claude · ready"
            : "Claude · failed"}
      </span>
    );
  }
  if (task.notes) {
    metaParts.push(
      <span
        key="notes"
        style={{
          overflow: "hidden",
          textOverflow: "ellipsis",
          whiteSpace: "nowrap",
          maxWidth: 220,
        }}
      >
        {task.notes}
      </span>
    );
  }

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
        padding: isEditing ? "16px 0" : "13px 0",
        borderBottom: isLast ? "none" : RULE,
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
            onChange={(e) => onEditFormChange({ ...editForm, text: e.target.value })}
            placeholder="Task"
            style={{ ...inputStyle, marginBottom: 8 }}
            autoFocus
          />
          <textarea
            value={editForm.notes}
            onChange={(e) => onEditFormChange({ ...editForm, notes: e.target.value })}
            placeholder="Notes"
            style={{ ...inputStyle, minHeight: 60, resize: "none" }}
          />
          <TagChips
            tags={tags}
            selectedId={editForm.tagId}
            onSelect={(id) => onEditFormChange({ ...editForm, tagId: id })}
            onCreate={async (name) => {
              const id = await onCreateTag(name);
              if (id) onEditFormChange({ ...editForm, tagId: id });
            }}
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
                  preview: { enabled: true, localIso: `${dateOnly}T09:00`, allDay: false },
                });
              }}
              style={{
                ...TYPE.caption,
                marginTop: 10,
                background: "transparent",
                color: COLORS.blue,
                border: RULE,
                padding: "6px 10px",
                cursor: "pointer",
                borderRadius: 0,
              }}
            >
              + Due date
            </button>
          )}
          {task.claude_result && claude !== "working" && (
            <div
              style={{
                marginTop: 10,
                padding: "12px 14px",
                border: RULE,
                maxHeight: 340,
                overflowY: "auto",
              }}
            >
              <p style={{ ...TYPE.caption, margin: "0 0 8px" }}>
                {claude === "failed" ? "Claude · failed" : "From Claude"}
              </p>
              <p
                style={{
                  ...TYPE.caption,
                  margin: 0,
                  whiteSpace: "pre-wrap",
                  overflowWrap: "break-word",
                }}
              >
                {plainify(task.claude_result)}
              </p>
            </div>
          )}
          <div style={{ display: "flex", gap: 8, marginTop: 12, alignItems: "center", flexWrap: "wrap" }}>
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
                border: RULE,
                cursor: "pointer",
                borderRadius: 0,
              }}
            >
              Cancel
            </button>
            {claude === "working" ? (
              <span style={{ ...TYPE.caption, color: COLORS.blue, padding: "8px 4px" }}>
                Claude · working…
              </span>
            ) : (
              <button
                onClick={onSendToClaude}
                style={{
                  padding: "8px 16px",
                  ...TYPE.caption,
                  background: "transparent",
                  color: COLORS.blue,
                  border: RULE,
                  cursor: "pointer",
                  borderRadius: 0,
                }}
              >
                {claude ? "Send to Claude again" : "Send to Claude"}
              </button>
            )}
            <button
              onClick={onDeleteEditing}
              aria-label="Delete task"
              style={{
                marginLeft: "auto",
                padding: "8px 12px",
                ...TYPE.caption,
                background: "transparent",
                color: COLORS.blue,
                border: "none",
                cursor: "pointer",
              }}
            >
              Delete
            </button>
          </div>
        </div>
      ) : (
        <div style={{ display: "flex", alignItems: "flex-start", gap: 10 }}>
          <Checkbox
            checked={struck}
            onClick={onToggle}
            label={struck ? "Mark incomplete" : "Complete task"}
          />
          <div
            ref={ref}
            onClick={(e) => {
              suppressClickIfPressed(e);
              if (e.defaultPrevented) return;
              onStartEdit();
            }}
            {...pressHandlers}
            style={{
              flex: 1,
              minWidth: 0,
              WebkitUserSelect: "none",
              userSelect: "none",
              WebkitTouchCallout: "none",
              WebkitTapHighlightColor: "transparent",
              cursor: active ? "grabbing" : "pointer",
              touchAction: "pan-y",
            }}
          >
            <p
              style={{
                ...TYPE.body,
                margin: 0,
                textDecoration: struck ? "line-through" : "none",
                textDecorationColor: COLORS.blue,
              }}
            >
              {task.text}
            </p>
            {metaParts.length > 0 && (
              <p
                style={{
                  ...TYPE.caption,
                  margin: "2px 0 0",
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                  flexWrap: "wrap",
                }}
              >
                {metaParts.map((node, i) => (
                  <Fragment key={i}>
                    {i > 0 && <span aria-hidden>·</span>}
                    {node}
                  </Fragment>
                ))}
              </p>
            )}
          </div>
        </div>
      )}
    </Reorder.Item>
  );
}

export default function TaskList({ userId }: { userId: string }) {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [tags, setTags] = useState<Tag[]>([]);
  const [input, setInput] = useState("");
  const [inputTagId, setInputTagId] = useState<string | null>(null);
  const [preview, setPreview] = useState<CalendarPreviewValue | null>(null);
  const [calendarNotice, setCalendarNotice] = useState<string | null>(null);
  const [doneOpen, setDoneOpen] = useState(false);
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<EditForm>({
    text: "",
    notes: "",
    tagId: null,
    preview: null,
  });
  // Checked-but-not-yet-moved tasks: id → timer.
  const graceTimers = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());
  const [graceIds, setGraceIds] = useState<Set<string>>(new Set());
  const editOriginalTextRef = useRef("");
  const parseSeqRef = useRef(0);
  const editParseSeqRef = useRef(0);
  const supabase = createClient();

  useEffect(() => {
    if (IS_DEMO) {
      setTasks(DEMO_TASKS as Task[]);
      setTags(DEMO_TAGS as unknown as Tag[]);
      // Demo-only escape hatch so documentation screenshots can open a row's
      // edit view directly, e.g. /?open=task-07 for the Claude deliverable.
      const params = new URLSearchParams(window.location.search);
      const openId = params.get("open");
      if (openId) {
        const t = (DEMO_TASKS as Task[]).find((x) => x.id === openId);
        if (t) {
          editOriginalTextRef.current = t.text;
          setEditForm({
            text: t.text,
            notes: t.notes || "",
            tagId: t.goal_id,
            preview: initialPreviewFor(t),
          });
          setEditingTaskId(t.id);
          // Let the edit view render, then pull it into frame.
          setTimeout(() => {
            const match = Array.from(document.querySelectorAll("input")).find(
              (el) => (el as HTMLInputElement).value === t.text
            );
            match?.scrollIntoView({ block: "center", behavior: "instant" as ScrollBehavior });
          }, 80);
        }
      }
      return;
    }
    supabase
      .from("tasks")
      .select("*")
      .eq("user_id", userId)
      .order("completed", { ascending: true })
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: false })
      .then(({ data }: { data: Task[] | null }) => {
        if (data) setTasks(data);
      });
    supabase
      .from("goals")
      .select("id, title, short_name, color, sort_order")
      .eq("user_id", userId)
      .eq("active", true)
      .order("sort_order", { ascending: true })
      .then(({ data }: { data: Tag[] | null }) => {
        if (data) setTags(data);
      });
  }, [supabase, userId]);

  useEffect(() => {
    const timers = graceTimers.current;
    return () => {
      timers.forEach((t) => clearTimeout(t));
      timers.clear();
    };
  }, []);

  // While any task is out with Claude, poll those rows until they land.
  const tasksRef = useRef<Task[]>(tasks);
  useEffect(() => {
    tasksRef.current = tasks;
  }, [tasks]);
  const hasClaudeWorking = tasks.some((t) => claudeState(t) === "working");
  useEffect(() => {
    if (!hasClaudeWorking || IS_DEMO) return;
    const iv = setInterval(async () => {
      const ids = tasksRef.current
        .filter((t) => claudeState(t) === "working")
        .map((t) => t.id);
      if (ids.length === 0) return;
      const { data } = await supabase
        .from("tasks")
        .select("id, claude_status, claude_result, claude_requested_at, claude_completed_at")
        .in("id", ids);
      if (!data) return;
      const byId = new Map(
        (data as Pick<
          Task,
          "id" | "claude_status" | "claude_result" | "claude_requested_at" | "claude_completed_at"
        >[]).map((d) => [d.id, d])
      );
      setTasks((prev) =>
        prev.map((t) => {
          const u = byId.get(t.id);
          return u ? { ...t, ...u } : t;
        })
      );
    }, 7000);
    return () => clearInterval(iv);
  }, [hasClaudeWorking, supabase]);

  // Debounced natural-language date parsing on the add input.
  useEffect(() => {
    const text = input.trim();
    const seq = ++parseSeqRef.current;
    const handle = setTimeout(async () => {
      if (text.length < 3) {
        setPreview(null);
        return;
      }
      const parsed = await parseWithFallback(text);
      if (seq !== parseSeqRef.current) return;
      if (!parsed) {
        setPreview(null);
        return;
      }
      setPreview({ enabled: true, localIso: parsed.localIso, allDay: parsed.allDay });
    }, 250);
    return () => clearTimeout(handle);
  }, [input]);

  // Same parsing on the edit form, only after the title actually changes.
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
        preview: { enabled: true, localIso: parsed.localIso, allDay: parsed.allDay },
      }));
    }, 250);
    return () => clearTimeout(handle);
  }, [editForm.text, editingTaskId]);

  async function createTag(name: string): Promise<string | null> {
    const used = new Set(tags.map((t) => t.color));
    const color = TAG_COLORS.find((c) => !used.has(c)) || TAG_COLORS[tags.length % TAG_COLORS.length];
    const maxOrder = tags.reduce((m, t) => Math.max(m, t.sort_order), -1);
    if (IS_DEMO) {
      const tag: Tag = {
        id: `demo-tag-${Date.now()}`,
        title: name,
        short_name: name,
        color,
        sort_order: maxOrder + 1,
      };
      setTags((prev) => [...prev, tag]);
      return tag.id;
    }
    const { data, error } = await supabase
      .from("goals")
      .insert({
        user_id: userId,
        title: name,
        short_name: name,
        color,
        sort_order: maxOrder + 1,
        active: true,
        enabled_cards: ["tasks"],
      })
      .select("id, title, short_name, color, sort_order")
      .single();
    if (error || !data) return null;
    const tag = data as Tag;
    setTags((prev) => [...prev, tag]);
    return tag.id;
  }

  async function syncCalendarCreate(taskId: string, text: string, p: CalendarPreviewValue) {
    const scheduledUtc = p.allDay
      ? `${p.localIso.slice(0, 10)}T00:00:00Z`
      : localIsoToUtcIso(p.localIso);
    try {
      const res = await fetch("/api/calendar/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          summary: text,
          start: p.allDay ? p.localIso.slice(0, 10) : scheduledUtc,
          allDay: p.allDay,
        }),
      });
      if (res.ok) {
        const body = (await res.json()) as { eventId: string; calendarId: string };
        await supabase
          .from("tasks")
          .update({ google_event_id: body.eventId, google_calendar_id: body.calendarId })
          .eq("id", taskId);
        setTasks((prev) =>
          prev.map((t) =>
            t.id === taskId
              ? { ...t, google_event_id: body.eventId, google_calendar_id: body.calendarId }
              : t
          )
        );
      } else if (res.status === 412) {
        setCalendarNotice(
          "Calendar write permission not granted. Reconnect Google Calendar to enable event creation."
        );
      } else {
        setCalendarNotice("Couldn't create calendar event. Task saved.");
      }
    } catch {
      setCalendarNotice("Couldn't reach calendar. Task saved.");
    }
  }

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

    // New tasks go to the top of the list.
    const minOrder = tasks.filter((t) => !t.completed).reduce((m, t) => Math.min(m, t.sort_order ?? 0), 0);

    if (IS_DEMO) {
      const newTask: Task = {
        id: `demo-task-${Date.now()}`,
        user_id: userId,
        goal_id: inputTagId,
        text,
        notes: null,
        completed: false,
        completed_at: null,
        sort_order: minOrder - 1,
        scheduled_at: scheduledUtc,
        all_day: activePreview?.allDay ?? false,
        google_event_id: null,
        google_calendar_id: null,
        claude_status: null,
        claude_result: null,
        claude_requested_at: null,
        claude_completed_at: null,
        created_at: new Date().toISOString(),
      };
      setTasks((prev) => [newTask, ...prev]);
      return;
    }

    const { data: inserted, error } = await supabase
      .from("tasks")
      .insert({
        user_id: userId,
        goal_id: inputTagId,
        text,
        scheduled_at: scheduledUtc,
        all_day: activePreview?.allDay ?? false,
        sort_order: minOrder - 1,
      })
      .select()
      .single();
    if (error || !inserted) return;
    const newTask = inserted as Task;
    setTasks((prev) => [newTask, ...prev]);
    if (activePreview) await syncCalendarCreate(newTask.id, text, activePreview);
  }

  async function toggleTask(task: Task) {
    const next = !task.completed;
    const now = new Date().toISOString();

    setTasks((prev) =>
      prev.map((t) =>
        t.id === task.id ? { ...t, completed: next, completed_at: next ? now : null } : t
      )
    );

    const existing = graceTimers.current.get(task.id);
    if (existing) {
      clearTimeout(existing);
      graceTimers.current.delete(task.id);
    }
    if (next) {
      // Hold the row in place, struck through, for the grace window.
      setGraceIds((prev) => new Set(prev).add(task.id));
      const timer = setTimeout(() => {
        setGraceIds((prev) => {
          const out = new Set(prev);
          out.delete(task.id);
          return out;
        });
        graceTimers.current.delete(task.id);
      }, GRACE_MS);
      graceTimers.current.set(task.id, timer);
    } else {
      setGraceIds((prev) => {
        const out = new Set(prev);
        out.delete(task.id);
        return out;
      });
    }

    if (IS_DEMO) return;

    const { error } = await supabase
      .from("tasks")
      .update({ completed: next, completed_at: next ? now : null })
      .eq("id", task.id);
    if (error) {
      setTasks((prev) =>
        prev.map((t) =>
          t.id === task.id
            ? { ...t, completed: task.completed, completed_at: task.completed_at }
            : t
        )
      );
    }
  }

  function startEdit(task: Task) {
    editOriginalTextRef.current = task.text;
    setEditForm({
      text: task.text,
      notes: task.notes || "",
      tagId: task.goal_id,
      preview: initialPreviewFor(task),
    });
    setEditingTaskId(task.id);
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
      goal_id: editForm.tagId,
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
              goal_id: editForm.tagId,
              ...(scheduleChanged ? { scheduled_at: newScheduledUtc, all_day: newAllDay } : {}),
            }
          : t
      )
    );
    setEditingTaskId(null);

    if (IS_DEMO) return;

    await supabase.from("tasks").update(updates).eq("id", task.id);

    if (!scheduleChanged) return;

    if (task.google_event_id) {
      const calendarId = task.google_calendar_id || "primary";
      fetch(
        `/api/calendar/events/${encodeURIComponent(task.google_event_id)}?calendarId=${encodeURIComponent(calendarId)}`,
        { method: "DELETE" }
      ).catch(() => {});
      await supabase
        .from("tasks")
        .update({ google_event_id: null, google_calendar_id: null })
        .eq("id", task.id);
    }
    if (newPreview && newScheduledUtc) {
      await syncCalendarCreate(task.id, newText, newPreview);
    }
  }

  function sendToClaude(task: Task) {
    // Optimistic: flip to working now; the route confirms and the poll
    // brings the result home. Fire-and-forget — the server keeps going
    // even if the phone locks.
    setTasks((prev) =>
      prev.map((t) =>
        t.id === task.id
          ? {
              ...t,
              claude_status: "working" as const,
              claude_result: null,
              claude_requested_at: new Date().toISOString(),
              claude_completed_at: null,
            }
          : t
      )
    );
    setEditingTaskId(null);
    fetch("/api/claude-task", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ taskId: task.id }),
    }).catch(() => {});
  }

  async function deleteTask(id: string) {
    const target = tasks.find((t) => t.id === id);
    setTasks((prev) => prev.filter((t) => t.id !== id));
    setEditingTaskId((cur) => (cur === id ? null : cur));
    if (IS_DEMO) return;
    if (target?.google_event_id) {
      const calendarId = target.google_calendar_id || "primary";
      fetch(
        `/api/calendar/events/${encodeURIComponent(target.google_event_id)}?calendarId=${encodeURIComponent(calendarId)}`,
        { method: "DELETE" }
      ).catch(() => {});
    }
    await supabase.from("tasks").delete().eq("id", id);
  }

  function handleReorder(newPending: Task[]) {
    const done = tasks.filter((t) => t.completed && !graceIds.has(t.id));
    setTasks([...newPending, ...done]);
    if (IS_DEMO) return;
    persistTaskOrder(
      supabase,
      newPending.filter((t) => !t.completed).map((t) => t.id)
    );
  }

  const tagById = new Map(tags.map((t) => [t.id, t]));
  // Freshly-checked tasks stay in the pending list until the grace expires.
  const pending = tasks.filter((t) => !t.completed || graceIds.has(t.id));
  const done = tasks
    .filter((t) => t.completed && !graceIds.has(t.id))
    .sort((a, b) => (b.completed_at || "").localeCompare(a.completed_at || ""));
  const monday = mondayOf(new Date());
  const doneThisWeek = done.filter(
    (t) => t.completed_at && new Date(t.completed_at) >= monday
  ).length;
  const openCount = tasks.filter((t) => !t.completed).length;

  return (
    <section style={{ padding: "32px 0", borderBottom: RULE }}>
      <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
        <EditorialLabel>Tasks</EditorialLabel>
        {openCount > 0 && (
          <span style={{ ...TYPE.caption, color: COLORS.blue, fontVariantNumeric: "tabular-nums" }}>
            {openCount}
          </span>
        )}
      </div>

      {/* Capture — always one tap away. Tag chips and the date preview
          appear only while composing, so the surface stays quiet at rest. */}
      <div style={{ marginTop: 14 }}>
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") addTask();
          }}
          placeholder="Add a task..."
          style={inputStyle}
        />
        {input.trim() && (
          <>
            <TagChips
              tags={tags}
              selectedId={inputTagId}
              onSelect={setInputTagId}
              onCreate={async (name) => {
                const id = await createTag(name);
                if (id) setInputTagId(id);
              }}
            />
            {preview && <CalendarPreview value={preview} onChange={setPreview} />}
            <button
              onClick={addTask}
              style={{
                width: "100%",
                marginTop: 12,
                padding: "12px 16px",
                ...TYPE.body,
                background: COLORS.blue,
                color: COLORS.bg,
                border: "none",
                cursor: "pointer",
              }}
            >
              Add task
            </button>
          </>
        )}
        {calendarNotice && (
          <div
            role="status"
            style={{
              marginTop: 10,
              padding: "10px 12px",
              border: RULE,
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
      </div>

      <Reorder.Group
        axis="y"
        values={pending}
        onReorder={handleReorder}
        style={{ listStyle: "none", padding: 0, margin: "10px 0 0" }}
      >
        {pending.map((task, i) => (
          <PendingRow
            key={task.id}
            task={task}
            tag={task.goal_id ? tagById.get(task.goal_id) || null : null}
            struck={task.completed}
            isLast={i === pending.length - 1}
            isEditing={editingTaskId === task.id}
            tags={tags}
            editForm={editForm}
            onEditFormChange={setEditForm}
            onCreateTag={createTag}
            onStartEdit={() => startEdit(task)}
            onSaveEdit={() => saveTaskEdit(task)}
            onCancelEdit={() => setEditingTaskId(null)}
            onDeleteEditing={() => deleteTask(task.id)}
            onToggle={() => toggleTask(task)}
            onSendToClaude={() => sendToClaude(task)}
          />
        ))}
      </Reorder.Group>

      {pending.length === 0 && (
        <p style={{ ...TYPE.body, color: COLORS.blue, margin: "16px 0 0" }}>
          Nothing to do. Add the first thing above.
        </p>
      )}

      {/* Done — the win column. What got finished, most recent first. */}
      {done.length > 0 && (
        <div style={{ marginTop: 28 }}>
          <button
            onClick={() => setDoneOpen((v) => !v)}
            aria-expanded={doneOpen}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              ...TYPE.caption,
              color: COLORS.blue,
              background: "transparent",
              border: "none",
              padding: 0,
              cursor: "pointer",
            }}
          >
            <span>
              Done
              <span style={{ marginLeft: 8, fontVariantNumeric: "tabular-nums" }}>
                {doneThisWeek > 0 ? `${doneThisWeek} this week` : done.length}
              </span>
            </span>
            <svg
              width="10"
              height="10"
              viewBox="0 0 14 14"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              style={{
                transform: doneOpen ? "rotate(90deg)" : "rotate(0deg)",
                transition: "transform 180ms ease",
              }}
            >
              <polyline points="5 2 10 7 5 12" />
            </svg>
          </button>
          {doneOpen && (
            <div style={{ marginTop: 10 }}>
              {done.slice(0, 30).map((task, i, arr) => {
                const tag = task.goal_id ? tagById.get(task.goal_id) || null : null;
                const when = task.completed_at
                  ? new Date(task.completed_at).toLocaleDateString(undefined, {
                      weekday: "short",
                      month: "short",
                      day: "numeric",
                    })
                  : "";
                return (
                  <motion.div
                    key={task.id}
                    layout
                    style={{
                      display: "flex",
                      alignItems: "flex-start",
                      gap: 10,
                      padding: "11px 0",
                      borderBottom: i === arr.length - 1 ? "none" : RULE,
                    }}
                  >
                    <Checkbox checked={true} onClick={() => toggleTask(task)} label="Mark incomplete" />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <p style={{ ...TYPE.caption, margin: 0 }}>{task.text}</p>
                      <p
                        style={{
                          ...TYPE.caption,
                          margin: "1px 0 0",
                          display: "flex",
                          alignItems: "center",
                          gap: 6,
                        }}
                      >
                        {tag && (
                          <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                            <span style={{ color: tag.color }}>{tag.short_name || tag.title}</span>
                            <span aria-hidden>·</span>
                          </span>
                        )}
                        {when}
                      </p>
                    </div>
                    <button
                      onClick={() => deleteTask(task.id)}
                      aria-label="Delete"
                      style={{
                        width: 44,
                        height: 44,
                        margin: "-10px -13px -10px 0",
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
                );
              })}
              {done.length > 30 && (
                <p style={{ ...TYPE.caption, margin: "10px 0 0" }}>
                  {done.length - 30} more in the archive.
                </p>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
