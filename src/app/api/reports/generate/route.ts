import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase-server";
import { computeMetrics, computeGoalMetrics } from "@/lib/metrics";
import Anthropic from "@anthropic-ai/sdk";
import {
  getISOWeekNumber,
  getISOWeekYear,
  getMonth,
  getQuarter,
  getPeriodLabel as getPeriodLabelFromEnum,
  type ReportPeriod,
} from "@/lib/dates";
import type { Goal } from "@/lib/types";

function legacyPeriodLabel(type: string): string {
  const now = new Date();
  const y = now.getFullYear();
  switch (type) {
    case "weekly":
      return `${getISOWeekYear(now)}-W${String(getISOWeekNumber(now)).padStart(2, "0")}`;
    case "monthly":
      return `${y}-${String(getMonth(now)).padStart(2, "0")}`;
    case "quarterly":
      return `${y}-Q${getQuarter(now)}`;
    case "yearly":
      return `${y}`;
    default:
      return `${y}`;
  }
}

export async function POST(request: Request) {
  const supabase = await createServerSupabaseClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const type = body.type as string;
  const goalId = body.goalId as string | undefined;
  const period = body.period as ReportPeriod | undefined;

  if (!["weekly", "monthly", "quarterly", "yearly"].includes(type)) {
    return NextResponse.json({ error: "Invalid report type" }, { status: 400 });
  }

  const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

  try {
    let metrics: unknown;
    let periodLabel: string;
    let goal: Goal | null = null;

    if (goalId && period) {
      // Goal-scoped report
      const { data: goalData } = await supabase
        .from("goals")
        .select("*")
        .eq("id", goalId)
        .eq("user_id", user.id)
        .maybeSingle();

      if (!goalData) {
        return NextResponse.json({ error: "Goal not found" }, { status: 404 });
      }
      goal = goalData as Goal;
      periodLabel = getPeriodLabelFromEnum(period);
      metrics = await computeGoalMetrics(supabase, user.id, goal, period);
    } else {
      // Legacy user-wide report
      periodLabel = legacyPeriodLabel(type);
      metrics = await computeMetrics(supabase, user.id, type, periodLabel);
    }

    const response = await anthropic.messages.create({
      model: "claude-sonnet-4-20250514",
      max_tokens: 1500,
      system: `You are analyzing a personal goal-tracking journal for patterns. Be direct and honest. No encouragement fluff. Identify: what this person consistently avoids, what's actually working, what patterns repeat across weeks, and one concrete suggestion for next period. Keep it under 300 words. Write like a smart friend who respects this person too much to lie to them. Do not use em dashes. Do not use emoji.`,
      messages: [
        {
          role: "user",
          content: `Generate a ${type} analysis${goal ? ` for the goal "${goal.title}"` : ""} for period ${periodLabel}.\n\nData:\n${JSON.stringify(metrics, null, 2)}`,
        },
      ],
    });

    const synthesis =
      response.content[0].type === "text" ? response.content[0].text : "";

    const content = goal
      ? { ...(metrics as object), goalId: goal.id, goalTitle: goal.title }
      : metrics;

    const { data, error } = await supabase
      .from("reports")
      .insert({
        user_id: user.id,
        report_type: type,
        period_label: periodLabel,
        content,
        ai_synthesis: synthesis,
      })
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(data);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Internal error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
