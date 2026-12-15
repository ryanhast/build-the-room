import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase-server";
import { createEventForUser } from "@/lib/google-calendar-write";
import { IS_DEMO } from "@/lib/demo";

export async function POST(req: Request) {
  if (IS_DEMO) {
    return NextResponse.json({
      eventId: `demo-${Date.now()}`,
      calendarId: "primary",
    });
  }
  const supabase = await createServerSupabaseClient();
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) {
    return NextResponse.json({ error: "not_authenticated" }, { status: 401 });
  }

  const body = (await req.json()) as {
    summary?: string;
    start?: string;
    end?: string | null;
    allDay?: boolean;
    calendarId?: string;
  };

  if (!body.summary || !body.start || typeof body.allDay !== "boolean") {
    return NextResponse.json({ error: "invalid_input" }, { status: 400 });
  }

  try {
    const result = await createEventForUser(supabase, userData.user.id, {
      summary: body.summary,
      start: body.start,
      end: body.end ?? null,
      allDay: body.allDay,
      calendarId: body.calendarId,
    });
    return NextResponse.json(result);
  } catch (e) {
    const message = e instanceof Error ? e.message : "unknown";
    const status = message === "no_writable_google_account" ? 412 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
