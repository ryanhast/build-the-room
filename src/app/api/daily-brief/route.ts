import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase-server";
import { formatDateISO } from "@/lib/dates";
import { fetchEventsForUser, accountLabel } from "@/lib/google-calendar";

export interface BriefEvent {
  title: string;
  start: string;
  allDay: boolean;
  accountLabel: string;
}

export interface DailyBrief {
  summary: string;
  pills: { label: string; tone: "yellow" | "coral" | "gold" | "red" | "green" | "blue" }[];
  counts: {
    overdueMoments: number;
    tasksDueToday: number;
    overdueContacts: number;
    goalsNearDeadline: { title: string; daysLeft: number }[];
    nextUp: { title: string; subtitle: string; time: string | null } | null;
  };
  todayEvents: BriefEvent[];
  generatedAt: string;
}

function daysUntil(dateStr: string): number {
  const target = new Date(dateStr + "T00:00:00");
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  return Math.ceil((target.getTime() - now.getTime()) / 86400000);
}

export async function GET() {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const today = formatDateISO(new Date());

  const [momentsRes, tasksRes, contactsRes, goalsRes, milestonesRes] = await Promise.all([
    // Overdue networking moments (planned in past, still incomplete)
    supabase
      .from("networking_moments")
      .select("id, person_name, planned_date")
      .eq("user_id", user.id)
      .eq("completed", false)
      .not("planned_date", "is", null)
      .lt("planned_date", today),
    // Tasks due today or overdue (we don't track due_date on tasks; use pending count + name if few)
    supabase
      .from("tasks")
      .select("id, text")
      .eq("user_id", user.id)
      .eq("completed", false)
      .limit(10),
    // Contacts overdue for reach-out
    supabase
      .from("contacts")
      .select("id, name, next_reach_out")
      .eq("user_id", user.id)
      .not("next_reach_out", "is", null)
      .lt("next_reach_out", today),
    // Active goals with deadline in next 7 days
    supabase
      .from("goals")
      .select("id, title, short_name, deadline")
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

  const overdueMoments = ((momentsRes.data as any[]) || []).length;
  const pendingTasks = ((tasksRes.data as any[]) || []).length;
  const overdueContacts = ((contactsRes.data as any[]) || []).length;

  const goalsAll: any[] = (goalsRes.data as any[]) || [];
  const goalsNearDeadline = goalsAll
    .map((g) => ({ title: g.short_name || g.title, daysLeft: daysUntil(g.deadline) }))
    .filter((g) => g.daysLeft >= 0 && g.daysLeft <= 7)
    .sort((a, b) => a.daysLeft - b.daysLeft);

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

  const nextMoment = (nextMomentData as any[])?.[0];
  const nextMilestone = (milestonesRes.data as any[])?.[0];

  // Calendar events for the rest of today (local midnight as end boundary).
  const now = new Date();
  const endOfToday = new Date(now);
  endOfToday.setHours(23, 59, 59, 999);
  const perAccount = await fetchEventsForUser(supabase, user.id, now, endOfToday);
  const todayEvents: BriefEvent[] = perAccount
    .flatMap((a) =>
      a.events.map((ev) => ({
        title: ev.title,
        start: ev.start,
        allDay: ev.allDay,
        accountLabel: accountLabel(a.email),
      }))
    )
    .sort((a, b) => a.start.localeCompare(b.start))
    .slice(0, 6);

  // Pick the single "next up" item by date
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

  // Build summary text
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

  const brief: DailyBrief = {
    summary,
    pills,
    counts: {
      overdueMoments,
      tasksDueToday: pendingTasks,
      overdueContacts,
      goalsNearDeadline,
      nextUp,
    },
    todayEvents,
    generatedAt: new Date().toISOString(),
  };

  return NextResponse.json(brief, {
    headers: {
      "Cache-Control": "private, max-age=300", // 5 min
    },
  });
}
