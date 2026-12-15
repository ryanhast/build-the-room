import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase-server";
import { deleteEventForUser } from "@/lib/google-calendar-write";
import { IS_DEMO } from "@/lib/demo";

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  if (IS_DEMO) return NextResponse.json({ ok: true });
  const supabase = await createServerSupabaseClient();
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) {
    return NextResponse.json({ error: "not_authenticated" }, { status: 401 });
  }

  const { id: eventId } = await params;
  const url = new URL(req.url);
  const calendarId = url.searchParams.get("calendarId") || "primary";

  try {
    await deleteEventForUser(supabase, userData.user.id, calendarId, eventId);
    return NextResponse.json({ ok: true });
  } catch (e) {
    const message = e instanceof Error ? e.message : "unknown";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
