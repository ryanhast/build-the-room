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
   * events like a "finalize branding" block that runs 2 weeks. Used to
   * separate today's actual fires from ongoing milestones in the AI prompt.
   */
  spanDays: number;
}

export interface BriefGoalRef {
  id: string;
  shortName: string;
  color: string;
}

export interface BriefTask {
  id: string;
  text: string;
  goal: BriefGoalRef | null;
}

export interface BriefOverdueMoment {
  id: string;
  personName: string;
  plannedDate: string;
  goal: BriefGoalRef | null;
}

export interface BriefOverdueContact {
  id: string;
  name: string;
  nextReachOut: string;
  goal: BriefGoalRef | null;
}

export interface BriefGoalDeadline {
  id: string;
  title: string;
  color: string;
  daysLeft: number;
}

export interface DailyBrief {
  synthesis: string | null;
  summary: string;
  pills: { label: string; tone: "yellow" | "coral" | "gold" | "red" | "green" | "blue" }[];
  counts: {
    overdueMoments: number;
    tasksDueToday: number;
    overdueContacts: number;
    goalsNearDeadline: { title: string; daysLeft: number }[];
    nextUp: { title: string; subtitle: string; time: string | null } | null;
  };
  tasks: BriefTask[];
  overdueMomentsList: BriefOverdueMoment[];
  overdueContactsList: BriefOverdueContact[];
  goalsNearDeadlineList: BriefGoalDeadline[];
  todayEvents: BriefEvent[];
  generatedAt: string;
}

function daysUntil(dateStr: string): number {
  const target = new Date(dateStr + "T00:00:00");
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  return Math.ceil((target.getTime() - now.getTime()) / 86400000);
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

  // Fetch all active goals so we can resolve goal_id → {short_name, color}
  // without repeated round-trips. sort_order drives how we surface tasks,
  // moments, and contacts in the brief — top goal's items first.
  const { data: goalRows } = await supabase
    .from("goals")
    .select("id, title, short_name, color, sort_order")
    .eq("user_id", user.id)
    .eq("active", true);

  const goalById = new Map<string, BriefGoalRef>();
  const goalOrderById = new Map<string, number>();
  for (const g of (goalRows as { id: string; title: string; short_name: string | null; color: string; sort_order: number }[]) || []) {
    goalById.set(g.id, {
      id: g.id,
      shortName: g.short_name || g.title,
      color: g.color,
    });
    goalOrderById.set(g.id, g.sort_order);
  }
  // Tasks without a goal (Inbox) sort after all goal-linked items.
  const priorityOf = (goalId: string | null): number =>
    goalId ? (goalOrderById.get(goalId) ?? Number.MAX_SAFE_INTEGER) : Number.MAX_SAFE_INTEGER;

  const [momentsRes, tasksRes, contactsRes, goalsRes, milestonesRes] = await Promise.all([
    // Overdue networking moments (planned in past, still incomplete)
    supabase
      .from("networking_moments")
      .select("id, person_name, planned_date, goal_id")
      .eq("user_id", user.id)
      .eq("completed", false)
      .not("planned_date", "is", null)
      .lt("planned_date", today)
      .order("planned_date", { ascending: true }),
    // Open tasks. Fetch more than we need, then sort by [goal priority,
    // task sort_order] in JS so the brief surfaces top-priority goals'
    // user-ordered tasks first.
    supabase
      .from("tasks")
      .select("id, text, goal_id, sort_order, created_at")
      .eq("user_id", user.id)
      .eq("completed", false)
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: false })
      .limit(40),
    // Contacts overdue for reach-out
    supabase
      .from("contacts")
      .select("id, name, next_reach_out, goal_id")
      .eq("user_id", user.id)
      .not("next_reach_out", "is", null)
      .lt("next_reach_out", today)
      .order("next_reach_out", { ascending: true }),
    // Active goals with deadline in next 7 days
    supabase
      .from("goals")
      .select("id, title, short_name, color, deadline")
      .eq("user_id", user.id)
      .eq("active", true)
      .not("deadline", "is", null),
    // Next upcoming milestones across goals
    supabase
      .from("milestones")
      .select("id, name, target_date, goal_id")
      .eq("user_id", user.id)
      .eq("completed", false)
      .not("target_date", "is", null)
      .gte("target_date", today)
      .order("target_date", { ascending: true })
      .limit(1),
  ]);

  // Surface any silent Supabase errors — these would otherwise drop entire
  // sections without explanation and look like "everything is empty".
  if (momentsRes.error) console.error("daily-brief moments error:", momentsRes.error);
  if (tasksRes.error) console.error("daily-brief tasks error:", tasksRes.error);
  if (contactsRes.error) console.error("daily-brief contacts error:", contactsRes.error);
  if (goalsRes.error) console.error("daily-brief goals error:", goalsRes.error);
  if (milestonesRes.error) console.error("daily-brief milestones error:", milestonesRes.error);

  const momentsAll = ((momentsRes.data as { id: string; person_name: string; planned_date: string; goal_id: string | null }[]) || [])
    .slice()
    .sort((a, b) => {
      const p = priorityOf(a.goal_id) - priorityOf(b.goal_id);
      if (p !== 0) return p;
      return a.planned_date.localeCompare(b.planned_date);
    });
  const tasksAll = ((tasksRes.data as { id: string; text: string; goal_id: string | null; sort_order: number; created_at?: string }[]) || [])
    .slice()
    .sort((a, b) => {
      const p = priorityOf(a.goal_id) - priorityOf(b.goal_id);
      if (p !== 0) return p;
      // Within the same goal, honor the user's drag-reorder priority.
      const so = (a.sort_order ?? 0) - (b.sort_order ?? 0);
      if (so !== 0) return so;
      // Newest first as final tiebreaker.
      return (b.created_at || "").localeCompare(a.created_at || "");
    });
  const contactsAll = ((contactsRes.data as { id: string; name: string; next_reach_out: string; goal_id: string | null }[]) || [])
    .slice()
    .sort((a, b) => {
      const p = priorityOf(a.goal_id) - priorityOf(b.goal_id);
      if (p !== 0) return p;
      return a.next_reach_out.localeCompare(b.next_reach_out);
    });

  const overdueMoments = momentsAll.length;
  const pendingTasks = tasksAll.length;
  const overdueContacts = contactsAll.length;

  const goalsAll: { id: string; title: string; short_name: string | null; color: string; deadline: string }[] =
    (goalsRes.data as { id: string; title: string; short_name: string | null; color: string; deadline: string }[]) || [];

  const goalsNearDeadlineList: BriefGoalDeadline[] = goalsAll
    .map((g) => ({
      id: g.id,
      title: g.short_name || g.title,
      color: g.color,
      daysLeft: daysUntil(g.deadline),
    }))
    .filter((g) => g.daysLeft >= 0 && g.daysLeft <= 7)
    .sort((a, b) => a.daysLeft - b.daysLeft);

  const goalsNearDeadline = goalsNearDeadlineList.map((g) => ({ title: g.title, daysLeft: g.daysLeft }));

  // Next upcoming planned networking moment (closest future date)
  const { data: nextMomentData } = await supabase
    .from("networking_moments")
    .select("person_name, planned_date, moment_type")
    .eq("user_id", user.id)
    .eq("completed", false)
    .not("planned_date", "is", null)
    .gte("planned_date", today)
    .order("planned_date", { ascending: true })
    .limit(1);

  const nextMoment = (nextMomentData as { person_name: string; planned_date: string; moment_type: string }[])?.[0];
  const nextMilestone = (milestonesRes.data as { name: string; target_date: string }[])?.[0];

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

  // Pick the single "next up" item by date (kept for backward compat)
  let nextUp: DailyBrief["counts"]["nextUp"] = null;
  const momentDate = nextMoment?.planned_date;
  const milestoneDate = nextMilestone?.target_date;
  if (momentDate && (!milestoneDate || momentDate <= milestoneDate)) {
    nextUp = {
      title: nextMoment.person_name,
      subtitle: `${nextMoment.moment_type.replace("_", " ")} networking`,
      time: momentDate,
    };
  } else if (milestoneDate) {
    nextUp = {
      title: nextMilestone.name,
      subtitle: "Milestone",
      time: milestoneDate,
    };
  }

  // Build summary text (kept for backward compat — new card ignores it)
  const fragments: string[] = [];
  if (overdueMoments > 0) {
    fragments.push(
      `${overdueMoments} networking moment${overdueMoments > 1 ? "s are" : " is"} overdue`
    );
  }
  if (overdueContacts > 0) {
    fragments.push(
      `${overdueContacts} contact${overdueContacts > 1 ? "s are" : " is"} overdue for reach-out`
    );
  }
  if (pendingTasks > 0) {
    fragments.push(
      `${pendingTasks} task${pendingTasks > 1 ? "s" : ""} open`
    );
  }
  if (goalsNearDeadline.length > 0) {
    const g = goalsNearDeadline[0];
    fragments.push(
      `${g.title} goal: ${g.daysLeft} day${g.daysLeft !== 1 ? "s" : ""} left`
    );
  }

  let summary: string;
  if (fragments.length === 0) {
    summary = "Clean slate today. Nothing overdue, no fires.";
  } else {
    summary = fragments.join(". ") + ".";
  }

  const pills: DailyBrief["pills"] = [];
  if (overdueMoments > 0)
    pills.push({ label: `${overdueMoments} overdue moment${overdueMoments > 1 ? "s" : ""}`, tone: "coral" });
  if (overdueContacts > 0)
    pills.push({ label: `${overdueContacts} overdue reach-out${overdueContacts > 1 ? "s" : ""}`, tone: "coral" });
  if (pendingTasks > 0)
    pills.push({ label: `${pendingTasks} task${pendingTasks > 1 ? "s" : ""} open`, tone: "gold" });
  for (const g of goalsNearDeadline.slice(0, 2))
    pills.push({ label: `${g.title}: ${g.daysLeft}d`, tone: "red" });

  // Return more than we display (5) so the client has a queue to rotate
  // from when tasks get marked complete. 15 covers most weeks.
  const tasks: BriefTask[] = tasksAll.slice(0, 15).map((t) => ({
    id: t.id,
    text: t.text,
    goal: t.goal_id ? goalById.get(t.goal_id) || null : null,
  }));

  const overdueMomentsList: BriefOverdueMoment[] = momentsAll.slice(0, 5).map((m) => ({
    id: m.id,
    personName: m.person_name,
    plannedDate: m.planned_date,
    goal: m.goal_id ? goalById.get(m.goal_id) || null : null,
  }));

  const overdueContactsList: BriefOverdueContact[] = contactsAll.slice(0, 5).map((c) => ({
    id: c.id,
    name: c.name,
    nextReachOut: c.next_reach_out,
    goal: c.goal_id ? goalById.get(c.goal_id) || null : null,
  }));

  // Claude synthesis — a 1-2 sentence morning briefing that prioritizes what
  // actually matters today. Kept separate from the deterministic summary/pills
  // so we never block the structured data on the AI call failing.
  let synthesis: string | null = null;
  try {
    if (process.env.ANTHROPIC_API_KEY) {
      const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
      const nowLabel = new Date().toLocaleDateString("en-US", {
        weekday: "long",
        month: "long",
        day: "numeric",
      });
      // Split calendar events into three buckets so the prompt can treat
      // them with the right weight:
      //   scheduledToday — timed meetings on the clock today
      //   allDayToday    — single-day all-day blocks (e.g. "Vacation")
      //   ongoingMilestones — multi-day all-day spans (e.g. a 2-week
      //     "finalize branding" block). These should read as background
      //     context, not today's top priority.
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
        .map((ev) => ({
          title: ev.title,
          account: ev.accountLabel,
        }));

      const ongoingMilestones = todayEvents
        .filter((ev) => ev.allDay && ev.spanDays > 1)
        .map((ev) => {
          // How many days until it ends (inclusive) so Claude can say
          // "running through Apr 28" naturally.
          const endIso = ev.end ? new Date(ev.end) : new Date(ev.start);
          // Google's all-day end is exclusive — subtract a day for the
          // user-facing "last day covered".
          endIso.setDate(endIso.getDate() - 1);
          const endLabel = endIso.toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            timeZone: tz,
          });
          return {
            title: ev.title,
            spansDays: ev.spanDays,
            runsThrough: endLabel,
            account: ev.accountLabel,
          };
        });

      const dataForClaude = {
        today: nowLabel,
        openTasks: tasks.map((t) => ({ text: t.text, goal: t.goal?.shortName || null })),
        overdueMoments: overdueMomentsList.map((m) => ({
          person: m.personName,
          daysLate: daysUntil(m.plannedDate) * -1,
          goal: m.goal?.shortName || null,
        })),
        overdueContacts: overdueContactsList.map((c) => ({
          name: c.name,
          daysLate: daysUntil(c.nextReachOut) * -1,
          goal: c.goal?.shortName || null,
        })),
        goalsNearDeadline: goalsNearDeadlineList.map((g) => ({
          goal: g.title,
          daysLeft: g.daysLeft,
        })),
        scheduledToday,
        allDayToday,
        ongoingMilestones,
      };
      const hasAnything =
        dataForClaude.openTasks.length > 0 ||
        dataForClaude.overdueMoments.length > 0 ||
        dataForClaude.overdueContacts.length > 0 ||
        dataForClaude.goalsNearDeadline.length > 0 ||
        scheduledToday.length > 0 ||
        allDayToday.length > 0 ||
        ongoingMilestones.length > 0;

      if (hasAnything) {
        const response = await anthropic.messages.create({
          model: "claude-sonnet-4-6",
          max_tokens: 300,
          system: `You write a short morning briefing for someone tracking personal goals. Two to three sentences, max 60 words. Prioritize: what actually matters today, what's falling behind, where to put energy first. Be direct and specific. Name people and goals. No pep talk, no fluff, no hedging, no generic phrases like "stay focused" or "you got this". Do not use em dashes. Do not use emoji. Write like a trusted friend who's looked at their day and is telling them the truth.

Critical: do not invent connections between items. If a meeting title and a task share a goal, that does not mean they are about each other. Do not invent meeting agendas, do not guess at the purpose of a calendar event beyond its title, and do not imply that a 1:1 with someone will cover a specific task unless the calendar event title says so. State what's scheduled and what needs doing as separate facts. Never fabricate the "why" of a meeting.

Calendar weighting: the data splits calendar items into three buckets and they do NOT carry the same weight.
- scheduledToday (timed meetings): these are the day's actual schedule and the highest-priority calendar items. Call them out by time and person.
- allDayToday (single-day all-day blocks): lesser weight. A one-line mention is fine.
- ongoingMilestones (multi-day all-day spans, e.g. a two-week "finalize branding" block): these are background/in-progress work, NOT today's fire.

Rules for ongoingMilestones — these are load-bearing, follow them exactly:
1. An ongoingMilestone is NOT "due today". Its deadline is its runsThrough date. Saying "due today" about an ongoingMilestone is factually wrong.
2. Do NOT open the brief with an ongoingMilestone. The first sentence must be about an openTask, an overdueMoment, an overdueContact, a scheduledToday meeting, or a goalsNearDeadline item. If none of those exist, then and only then can the brief open with an ongoingMilestone.
3. Banned framings for ongoingMilestones (do NOT use these or any paraphrase): "today's priority", "today's big priority", "full-day target", "due today", "needs to ship today", "wrap up today". A multi-day block is not a deadline.
4. When you mention an ongoingMilestone at all, phrase it as in-progress work with its runsThrough date. Examples of acceptable phrasing: "The Donkey branding block runs through Apr 28, chip away when you can." or "Donkey branding is ongoing through Apr 28 in the background."
5. Prefer to OMIT ongoingMilestones entirely if the open tasks and scheduled items already fill the brief. The UI shows ongoing items separately; your job is to highlight today's actual fires.

Bad example (do NOT write briefs like this):
  "Today's priority is the Donkey branding work: IG assets, website, and David's marketing assets are all due today."
This is wrong because (a) it leads with an ongoingMilestone, (b) it calls it "today's priority", and (c) it claims multi-day work is "due today". All three are banned.

Good example of handling the same data:
  "Knock out the gallery photo edits this morning. You have errands starting at 3 PM. Donkey branding block is ongoing through Apr 28 if you have energy left."`,
          messages: [
            {
              role: "user",
              content: `Here is today's raw data. Write the brief.\n\n${JSON.stringify(dataForClaude, null, 2)}`,
            },
          ],
        });
        synthesis = response.content[0].type === "text" ? response.content[0].text.trim() : null;
      }
    }
  } catch (err) {
    // Swallow — structured data is still useful without synthesis.
    console.error("daily-brief synthesis failed:", err);
  }

  const brief: DailyBrief = {
    synthesis,
    summary,
    pills,
    counts: {
      overdueMoments,
      tasksDueToday: pendingTasks,
      overdueContacts,
      goalsNearDeadline,
      nextUp,
    },
    tasks,
    overdueMomentsList,
    overdueContactsList,
    goalsNearDeadlineList,
    todayEvents,
    generatedAt: new Date().toISOString(),
  };

  return NextResponse.json(brief, {
    headers: {
      "Cache-Control": "private, max-age=300", // 5 min
    },
  });
}
