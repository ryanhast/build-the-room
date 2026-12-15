import { NextResponse } from "next/server";
import { after } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { createServerSupabaseClient } from "@/lib/supabase-server";
import { IS_DEMO } from "@/lib/demo";

// The model may run several web searches; give the background work room.
export const maxDuration = 300;

const SYSTEM = `You are a personal assistant working one task from someone's to-do list. Your job is to come back with the task as done as it can be done in text: finished research, a finished draft, or a finished plan. Today you cannot send email, buy anything, or operate other services, so when a task needs one of those, do the full preparation instead and say plainly what one step remains for them.

How to work:
- Research tasks ("find", "compare", "look into"): use web search and web fetch, then deliver findings with a clear recommendation. Include source URLs inline next to the facts they support. Prefer 3 strong options over 10 thin ones.
- Drafting tasks ("write", "draft", "reply to", "reach out to"): deliver the finished text, ready to copy and send. Match a plain, direct voice. Offer one alternative angle in a single line only if it is genuinely different.
- Planning tasks ("figure out", "plan", "break down"): deliver a short ordered plan with concrete first steps, realistic sequencing, and anything to buy or book called out.
- If the task is ambiguous, make the most reasonable assumption, state it in one line at the top, and proceed. Never come back with only questions.

Format: plain text. Short headers only when they help. No em dashes. No emoji. No preamble about what you are about to do and no closing pleasantries. The first line should already be useful.`;

interface WorkTask {
  id: string;
  text: string;
  notes: string | null;
  goal_id: string | null;
}

function finalAnswer(content: Anthropic.ContentBlock[]): string {
  // Server-tool turns interleave text with search/fetch blocks. The
  // deliverable is the trailing run of text after the last tool block;
  // anything earlier is narration between searches.
  let lastToolIdx = -1;
  content.forEach((b, i) => {
    if (b.type !== "text") lastToolIdx = i;
  });
  // Citations split the answer into adjacent text fragments that continue
  // the same sentence — concatenate directly, never with added breaks.
  const tail = content
    .slice(lastToolIdx + 1)
    .filter((b): b is Anthropic.TextBlock => b.type === "text")
    .map((b) => b.text)
    .join("")
    .trim();
  if (tail) return tail;
  return content
    .filter((b): b is Anthropic.TextBlock => b.type === "text")
    .map((b) => b.text)
    .join("")
    .trim();
}

export async function POST(request: Request) {
  // Demo mode: pretend the send succeeded. The client already flipped the row
  // to "working" optimistically; in demo it'll stay there with no result.
  if (IS_DEMO) return NextResponse.json({ status: "working" }, { status: 202 });
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  if (!process.env.ANTHROPIC_API_KEY) {
    return NextResponse.json({ error: "ANTHROPIC_API_KEY not configured" }, { status: 500 });
  }

  const body = (await request.json().catch(() => null)) as { taskId?: string } | null;
  if (!body?.taskId) {
    return NextResponse.json({ error: "taskId required" }, { status: 400 });
  }

  const { data: task } = await supabase
    .from("tasks")
    .select("id, text, notes, goal_id")
    .eq("id", body.taskId)
    .eq("user_id", user.id)
    .single();
  if (!task) return NextResponse.json({ error: "Task not found" }, { status: 404 });

  let tagName: string | null = null;
  if ((task as WorkTask).goal_id) {
    const { data: tag } = await supabase
      .from("goals")
      .select("title, short_name")
      .eq("id", (task as WorkTask).goal_id)
      .single();
    if (tag) tagName = (tag.short_name as string) || (tag.title as string);
  }

  // Mark it working before responding so the UI's next poll sees the state.
  await supabase
    .from("tasks")
    .update({
      claude_status: "working",
      claude_result: null,
      claude_requested_at: new Date().toISOString(),
      claude_completed_at: null,
    })
    .eq("id", (task as WorkTask).id);

  // The response returns immediately; the model works in the background up
  // to maxDuration and lands the result on the task row.
  after(async () => {
    const t = task as WorkTask;
    try {
      const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
      const today = new Date().toLocaleDateString("en-US", {
        weekday: "long",
        month: "long",
        day: "numeric",
        year: "numeric",
      });
      const parts = [
        `Today is ${today}.`,
        `Task: ${t.text}`,
        t.notes ? `Notes on the task: ${t.notes}` : null,
        tagName ? `This task is tagged "${tagName}".` : null,
      ].filter(Boolean);

      const params: Anthropic.MessageCreateParamsNonStreaming = {
        model: "claude-opus-5",
        max_tokens: 16000,
        system: SYSTEM,
        tools: [
          { type: "web_search_20260209", name: "web_search", max_uses: 8 },
          { type: "web_fetch_20260209", name: "web_fetch", max_uses: 8 },
        ],
        messages: [{ role: "user", content: parts.join("\n\n") }],
      };

      let response = await anthropic.messages.create(params);
      // Long server-tool turns can pause; resume until the turn completes.
      let guard = 0;
      while (response.stop_reason === "pause_turn" && guard < 3) {
        params.messages = [
          ...params.messages,
          { role: "assistant", content: response.content },
        ];
        response = await anthropic.messages.create(params);
        guard++;
      }

      if (response.stop_reason === "refusal") {
        await supabase
          .from("tasks")
          .update({
            claude_status: "failed",
            claude_result: "Claude declined this task. Reword it and send again.",
            claude_completed_at: new Date().toISOString(),
          })
          .eq("id", t.id);
        return;
      }

      const answer = finalAnswer(response.content);
      await supabase
        .from("tasks")
        .update({
          claude_status: answer ? "ready" : "failed",
          claude_result:
            answer || "Claude came back empty. Send it again to retry.",
          claude_completed_at: new Date().toISOString(),
        })
        .eq("id", t.id);
    } catch (err) {
      console.error("claude-task failed:", err);
      const message = err instanceof Error ? err.message : "unknown error";
      await supabase
        .from("tasks")
        .update({
          claude_status: "failed",
          claude_result: `Couldn't finish: ${message}. Send it again to retry.`,
          claude_completed_at: new Date().toISOString(),
        })
        .eq("id", (task as WorkTask).id);
    }
  });

  return NextResponse.json({ status: "working" }, { status: 202 });
}
