import { NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { IS_DEMO } from "@/lib/demo";

export interface ParseDatetimeResult {
  iso_datetime: string | null;
  all_day: boolean;
}

export async function POST(req: Request) {
  const { text, nowIso } = (await req.json()) as { text?: string; nowIso?: string };
  if (!text || typeof text !== "string") {
    return NextResponse.json({ error: "invalid_input" }, { status: 400 });
  }

  // Demo mode has no Anthropic key; parseWithFallback() in the client falls
  // back to chrono-node for local parsing, which is good enough for a demo.
  if (IS_DEMO) {
    return NextResponse.json({ iso_datetime: null, all_day: false } as ParseDatetimeResult);
  }

  const reference = nowIso || new Date().toISOString();
  const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

  try {
    const response = await anthropic.messages.create({
      model: "claude-haiku-4-5-20251001",
      max_tokens: 200,
      system: `You extract a single date or date-time from short task text. Respond with ONLY a JSON object and nothing else, no markdown fence, no commentary.

Schema:
{"iso_datetime": string | null, "all_day": boolean}

Rules:
- iso_datetime is an ISO 8601 string. For all-day, use midnight local ("YYYY-MM-DDT00:00:00"). For timed, include the time.
- If no clear date/time is present, return {"iso_datetime": null, "all_day": false}.
- "Next <weekday>" means the next occurrence strictly after today.
- Bare weekday ("Wednesday") means the next occurrence (including today if reference is early morning same-weekday; otherwise next week).
- Do not invent dates when text is vague ("eventually", "later"). Return null.
- Reference "now" is provided; interpret relative phrases ("tomorrow", "tonight") against it.`,
      messages: [
        {
          role: "user",
          content: `Reference now: ${reference}\nTask text: ${text}`,
        },
      ],
    });

    const content = response.content[0];
    if (!content || content.type !== "text") {
      return NextResponse.json({ iso_datetime: null, all_day: false } as ParseDatetimeResult);
    }
    const raw = content.text.trim();
    const parsed = JSON.parse(raw) as ParseDatetimeResult;
    if (typeof parsed.iso_datetime !== "string" && parsed.iso_datetime !== null) {
      return NextResponse.json({ iso_datetime: null, all_day: false } as ParseDatetimeResult);
    }
    return NextResponse.json({
      iso_datetime: parsed.iso_datetime,
      all_day: Boolean(parsed.all_day),
    } as ParseDatetimeResult);
  } catch (e) {
    const message = e instanceof Error ? e.message : "unknown";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
