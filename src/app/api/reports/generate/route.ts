import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase-server";
import { computeMetrics } from "@/lib/metrics";
import Anthropic from "@anthropic-ai/sdk";
import {
  getISOWeekNumber,
  getISOWeekYear,
  getMonth,
  getQuarter,
} from "@/lib/dates";

function getPeriodLabel(type: string): string {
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

  if (!["weekly", "monthly", "quarterly", "yearly"].includes(type)) {
    return NextResponse.json({ error: "Invalid report type" }, { status: 400 });
  }

  const periodLabel = getPeriodLabel(type);

  try {
    const metrics = await computeMetrics(supabase, user.id, type, periodLabel);

    const anthropic = new Anthropic({
      apiKey: process.env.ANTHROPIC_API_KEY,
    });

    const response = await anthropic.messages.create({
      model: "claude-sonnet-4-20250514",
      max_tokens: 1500,
      system: `You are analyzing a personal goal-tracking journal for patterns. Be direct and honest. No encouragement fluff. Identify: what this person consistently avoids, what's actually working, what patterns repeat across weeks, and one concrete suggestion for next period. Keep it under 300 words. Write like a smart friend who respects this person too much to lie to them. Do not use em dashes. Do not use emoji.`,
      messages: [
        {
          role: "user",
          content: `Generate a ${type} analysis for period ${periodLabel}.\n\nData:\n${JSON.stringify(metrics, null, 2)}`,
        },
      ],
    });

    const synthesis =
      response.content[0].type === "text" ? response.content[0].text : "";

    const { data, error } = await supabase
      .from("reports")
      .insert({
        user_id: user.id,
        report_type: type,
        period_label: periodLabel,
        content: metrics,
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
