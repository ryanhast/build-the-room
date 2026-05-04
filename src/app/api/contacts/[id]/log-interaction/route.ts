// One-tap "I reached out today" for an overdue contact, called from the
// Daily Brief overdue list. Mirrors the inline log-moment path in
// NetworkingTracker: insert a contact_interactions row dated today, then
// roll the contact's next_reach_out forward by their reminder_frequency.

import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase-server";
import { formatDateISO } from "@/lib/dates";
import { getNextReachOut } from "@/lib/contacts";
import type { ReminderFrequency } from "@/lib/types";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const supabase = await createServerSupabaseClient();
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) {
    return NextResponse.json({ error: "not_authenticated" }, { status: 401 });
  }

  const { id: contactId } = await params;

  // RLS scopes contacts to the authenticated user, so a foreign id returns
  // null here and we 404 cleanly without an explicit user_id check.
  const { data: contact, error: contactErr } = await supabase
    .from("contacts")
    .select("id, reminder_frequency")
    .eq("id", contactId)
    .maybeSingle();

  if (contactErr) {
    return NextResponse.json({ error: contactErr.message }, { status: 500 });
  }
  if (!contact) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  let note: string | null = null;
  try {
    const body = (await req.json()) as { note?: string };
    if (body && typeof body.note === "string" && body.note.trim()) {
      note = body.note.trim();
    }
  } catch {
    // No body — fine; this endpoint is also called with no body from the
    // brief's checkbox affordance.
  }

  const today = formatDateISO(new Date());
  const nextReachOut = getNextReachOut(
    today,
    contact.reminder_frequency as ReminderFrequency
  );

  const { error: insertErr } = await supabase.from("contact_interactions").insert({
    contact_id: contactId,
    user_id: userData.user.id,
    interaction_date: today,
    note,
  });
  if (insertErr) {
    return NextResponse.json({ error: insertErr.message }, { status: 500 });
  }

  const { error: updateErr } = await supabase
    .from("contacts")
    .update({ next_reach_out: nextReachOut })
    .eq("id", contactId);
  if (updateErr) {
    return NextResponse.json({ error: updateErr.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true, nextReachOut });
}
