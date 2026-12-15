import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase-server";
import {
  fetchEventsForUser,
  accountLabel,
  type CalendarEvent,
} from "@/lib/google-calendar";
import { IS_DEMO, DEMO_CALENDAR_ACCOUNTS, DEMO_CALENDAR_EVENTS } from "@/lib/demo";

export type { CalendarEvent };

export interface UpcomingCalendarResponse {
  accounts: { email: string; label: string; error?: string; needsReconnect?: boolean }[];
  events: CalendarEvent[];
  error?: string;
}

export async function GET() {
  if (IS_DEMO) {
    return NextResponse.json({
      accounts: DEMO_CALENDAR_ACCOUNTS.map((a) => ({
        email: a.email,
        label: a.label,
        needsReconnect: a.needsReconnect,
      })),
      events: DEMO_CALENDAR_EVENTS as unknown as CalendarEvent[],
    } as UpcomingCalendarResponse);
  }
  const supabase = await createServerSupabaseClient();
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) {
    return NextResponse.json(
      { accounts: [], events: [], error: "not_authenticated" } as UpcomingCalendarResponse,
      { status: 200 }
    );
  }

  const now = new Date();
  const sevenDaysOut = new Date(Date.now() + 7 * 86400000);

  const perAccount = await fetchEventsForUser(
    supabase,
    userData.user.id,
    now,
    sevenDaysOut
  );

  const merged = perAccount
    .flatMap((a) => a.events)
    .sort((a, b) => a.start.localeCompare(b.start));

  return NextResponse.json({
    accounts: perAccount.map((a) => ({
      email: a.email,
      label: accountLabel(a.email),
      error: a.error,
      needsReconnect: a.needsReconnect,
    })),
    events: merged,
  } as UpcomingCalendarResponse);
}
