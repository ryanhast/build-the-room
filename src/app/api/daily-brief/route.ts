import { NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { createServerSupabaseClient } from "@/lib/supabase-server";
import { formatDateISO } from "@/lib/dates";
import { fetchEventsForUser, accountLabel } from "@/lib/google-calendar";

export interface BriefEvent {
  title: string;
  start: string;
  /** ISO string for the event's end, or null if the source didn't provide one. */
  end: string | null;
  allDay: boolean;
  accountLabel: string;
  /**
   * Total span in days the event covers, rounded up. 1 for a normal same-day
   * timed meeting or a single-day all-day block; >1 for multi-day all-day
   * events. Used to separate today's actual fires from ongoing background
   * blocks in the AI prompt.
   */
  spanDays: number;
}

export interface DailyBrief {
  synthesis: string | null;
  todayEvents: BriefEvent[];
  generatedAt: string;
}

export async function GET(request: Request) {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  // Client passes its IANA timezone so event times in the AI synthesis
  // render in the user's wall-clock instead of the server's UTC.
  const tz = new URL(request.url).searchParams.get("tz") || "UTC";
  const today = formatDateISO(new Date());

  const [tasksRes, tagsRes, doneTodayRes] = await Promise.all([
    // The open list, in the user's own drag order — position IS priority.
    supabase
      .from("tasks")
      .select("text, goal_id, sort_order, scheduled_at, all_day, created_at")
      .eq("user_id", user.id)
      .eq("completed", false)
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: false })
      .limit(30),
    supabase
      .from("goals")
      .select("id, title, short_name")
      .eq("user_id", user.id)
      .eq("active", true),
    supabase
      .from("tasks")
      .select("id")
      .eq("user_id", user.id)
      .eq("completed", true)
      .gte("completed_at", today + "T00:00:00"),
  ]);

  if (tasksRes.error) console.error("daily-brief tasks error:", tasksRes.error);
  if (tagsRes.error) console.error("daily-brief tags error:", tagsRes.error);

  const tagNameById = new Map<string, string>();
  for (const g of (tagsRes.data as { id: string; title: string; short_name: string | null }[]) || []) {
    tagNameById.set(g.id, g.short_name || g.title);
  }

  const tasks =
    (tasksRes.data as {
      text: string;
      goal_id: string | null;
      scheduled_at: string | null;
      all_day: boolean;
    }[]) || [];
  const doneToday = doneTodayRes.data?.length || 0;

  // Calendar events for the rest of today (local midnight as end boundary).
  const now = new Date();
  const endOfToday = new Date(now);
  endOfToday.setHours(23, 59, 59, 999);
  const perAccount = await fetchEventsForUser(supabase, user.id, now, endOfToday);
  const todayEvents: BriefEvent[] = perAccount
    .flatMap((a) =>
      a.events.map((ev) => {
        // Google treats the `end` of an all-day event as exclusive. A 2-day
        // block starting Mon has end = Wed, which is 2 full days. For a timed
        // meeting end is the actual stop time; diff gives <1 day → round up to 1.
        let spanDays = 1;
        if (ev.end) {
          const ms = new Date(ev.end).getTime() - new Date(ev.start).getTime();
          spanDays = Math.max(1, Math.ceil(ms / 86400000));
        }
        return {
          title: ev.title,
          start: ev.start,
          end: ev.end,
          allDay: ev.allDay,
          accountLabel: accountLabel(a.email),
          spanDays,
        };
      })
    )
    .sort((a, b) => a.start.localeCompare(b.start))
    .slice(0, 6);

  // Claude synthesis — a 2-3 sentence morning plan: what to tackle today
  // given the user's priority order, due dates, and how packed the calendar
  // is. Structured data never blocks on the AI call failing.
  let synthesis: string | null = null;
  try {
    if (process.env.ANTHROPIC_API_KEY) {
      const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
      const nowLabel = new Date().toLocaleDateString("en-US", {
        weekday: "long",
        month: "long",
        day: "numeric",
      });

      const scheduledToday = todayEvents
        .filter((ev) => !ev.allDay)
        .map((ev) => ({
          title: ev.title,
          when: new Date(ev.start).toLocaleTimeString("en-US", {
            hour: "numeric",
            minute: "2-digit",
            timeZone: tz,
          }),
          account: ev.accountLabel,
        }));

      const allDayToday = todayEvents
        .filter((ev) => ev.allDay && ev.spanDays === 1)
        .map((ev) => ({ title: ev.title, account: ev.accountLabel }));

      const ongoingBlocks = todayEvents
        .filter((ev) => ev.allDay && ev.spanDays > 1)
        .map((ev) => {
          const endIso = ev.end ? new Date(ev.end) : new Date(ev.start);
          // Google's all-day end is exclusive — subtract a day for the
          // user-facing "last day covered".
          endIso.setDate(endIso.getDate() - 1);
          const endLabel = endIso.toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            timeZone: tz,
          });
          return { title: ev.title, runsThrough: endLabel, account: ev.accountLabel };
        });

      const dataForClaude = {
        today: nowLabel,
        // Position in this list is the user's own priority order, top first.
        openTasks: tasks.map((t, i) => {
          const dueDate = t.scheduled_at ? t.scheduled_at.slice(0, 10) : null;
          return {
            position: i + 1,
            text: t.text,
            tag: t.goal_id ? tagNameById.get(t.goal_id) || null : null,
            due: dueDate,
            overdue: dueDate !== null && dueDate < today,
            dueToday: dueDate === today,
          };
        }),
        doneToday,
        scheduledToday,
        allDayToday,
        ongoingBlocks,
      };

      const hasAnything =
        dataForClaude.openTasks.length > 0 ||
        scheduledToday.length > 0 ||
        allDayToday.length > 0 ||
        ongoingBlocks.length > 0;

      if (hasAnything) {
        const response = await anthropic.messages.create({
          model: "claude-opus-5",
          max_tokens: 1000,
          system: `You write a short morning plan for one person managing a single task list. Two to three sentences, max 60 words. Your job: name the 2-4 specific tasks to tackle today and why now. Be direct. Name tasks and people exactly as written. No pep talk, no fluff, no hedging, no generic phrases like "stay focused". Do not use em dashes. Do not use emoji. Write like a trusted friend who has looked at their day and is telling them the truth.

How to choose what to surface, in order of weight:
1. Position in openTasks is the user's own priority order — position 1 is what they care about most. Respect it.
2. Due dates: anything overdue or dueToday gets named plainly and first. No guilt language, no "you're behind" — just "X was due Thursday, clear it first."
3. Feasibility from the calendar: count scheduledToday meetings. A packed day means pick fewer, smaller tasks and say so. An open morning means name the biggest task and tell them to take it before the day fills. If a task obviously needs a free block, point at the actual gap ("nothing until 2 PM").

If doneToday > 0 you may acknowledge it in four words or fewer at most.

Critical: do not invent connections between items. A meeting title and a task sharing a word does not mean they are related. Do not invent meeting agendas or imply a meeting will cover a task unless the event title says so. State what's scheduled and what needs doing as separate facts.

Calendar weighting: scheduledToday (timed meetings) are the day's real skeleton — use them for feasibility and call out times. allDayToday items rate one clause at most. ongoingBlocks are multi-day background work, never "due today" and never the opening of the brief; mention one only if the task list is thin, phrased as in-progress with its runsThrough date.`,
          messages: [
            {
              role: "user",
              content: `Here is today's raw data. Write the plan.\n\n${JSON.stringify(dataForClaude, null, 2)}`,
            },
          ],
        });
        const textBlock = response.content.find((b) => b.type === "text");
        synthesis = textBlock && textBlock.type === "text" ? textBlock.text.trim() : null;
      }
    }
  } catch (err) {
    // Swallow — the page is still useful without synthesis.
    console.error("daily-brief synthesis failed:", err);
  }

  const brief: DailyBrief = {
    synthesis,
    todayEvents,
    generatedAt: new Date().toISOString(),
  };

  return NextResponse.json(brief, {
    headers: {
      "Cache-Control": "private, max-age=300", // 5 min
    },
  });
}
