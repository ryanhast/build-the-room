// One-tap "done" for an overdue networking moment, called from the Daily
// Brief overdue list. Mirrors NetworkingTracker.completeMoment: mark the
// moment completed for today, and if it's tied to a contact, also log an
// interaction and bump the contact's next_reach_out.

import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase-server";
import { formatDateISO } from "@/lib/dates";
import { getNextReachOut } from "@/lib/contacts";
import type { ReminderFrequency } from "@/lib/types";

export async function POST(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const supabase = await createServerSupabaseClient();
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) {
    return NextResponse.json({ error: "not_authenticated" }, { status: 401 });
  }

  const { id: momentId } = await params;

  const { data: moment, error: momentErr } = await supabase
    .from("networking_moments")
    .select("id, contact_id, note")
    .eq("id", momentId)
    .maybeSingle();

  if (momentErr) {
    return NextResponse.json({ error: momentErr.message }, { status: 500 });
  }
  if (!moment) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  const today = formatDateISO(new Date());

  const { error: completeErr } = await supabase
    .from("networking_moments")
    .update({ completed: true, completed_date: today })
    .eq("id", momentId);
  if (completeErr) {
    return NextResponse.json({ error: completeErr.message }, { status: 500 });
  }

  // If the moment is linked to a contact, also log an interaction and roll
  // their next_reach_out — same side-effect as the inline path on the
  // Networking card.
  let nextReachOut: string | null = null;
  if (moment.contact_id) {
    const { data: contact } = await supabase
      .from("contacts")
      .select("id, reminder_frequency")
      .eq("id", moment.contact_id)
      .maybeSingle();

    if (contact) {
      nextReachOut = getNextReachOut(
        today,
        contact.reminder_frequency as ReminderFrequency
      );
      await supabase.from("contact_interactions").insert({
        contact_id: contact.id,
        user_id: userData.user.id,
        interaction_date: today,
        note: moment.note || null,
      });
      await supabase
        .from("contacts")
        .update({ next_reach_out: nextReachOut })
        .eq("id", contact.id);
    }
  }

  return NextResponse.json({ ok: true, nextReachOut });
}
