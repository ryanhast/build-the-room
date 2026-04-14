import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase-server";
import { refreshAccessToken } from "@/lib/google-oauth";

export interface CalendarEvent {
  id: string;
  title: string;
  start: string; // ISO
  end: string | null;
  allDay: boolean;
  location: string | null;
  calendarEmail: string; // account it came from
  htmlLink: string | null;
}

export interface UpcomingCalendarResponse {
  accounts: { email: string; error?: string }[];
  events: CalendarEvent[];
  error?: string;
}

interface GoogleAccountRow {
  id: string;
  google_email: string;
  access_token: string;
  refresh_token: string;
  expires_at: string;
}

interface GCalEvent {
  id: string;
  summary?: string;
  start?: { dateTime?: string; date?: string };
  end?: { dateTime?: string; date?: string };
  location?: string;
  htmlLink?: string;
  status?: string;
}

async function getValidAccessToken(
  account: GoogleAccountRow,
  supabase: Awaited<ReturnType<typeof createServerSupabaseClient>>
): Promise<string> {
  const expires = new Date(account.expires_at).getTime();
  // Refresh a minute before expiry to avoid races.
  if (expires - Date.now() > 60_000) return account.access_token;

  const refreshed = await refreshAccessToken(account.refresh_token);
  const newExpires = new Date(Date.now() + refreshed.expires_in * 1000).toISOString();
  await supabase
    .from("google_accounts")
    .update({
      access_token: refreshed.access_token,
      expires_at: newExpires,
    })
    .eq("id", account.id);
  return refreshed.access_token;
}

interface GCalListEntry {
  id: string;
  summary?: string;
  selected?: boolean;
  hidden?: boolean;
  accessRole?: string;
}

async function fetchCalendarIds(accessToken: string): Promise<string[]> {
  const res = await fetch(
    "https://www.googleapis.com/calendar/v3/users/me/calendarList?minAccessRole=reader",
    { headers: { Authorization: `Bearer ${accessToken}` } }
  );
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Calendar list failed (${res.status}): ${text}`);
  }
  const data = (await res.json()) as { items?: GCalListEntry[] };
  // Exclude explicitly hidden calendars, keep everything the user can see.
  return (data.items || [])
    .filter((c) => !c.hidden)
    .map((c) => c.id);
}

async function fetchEventsForCalendar(
  accessToken: string,
  calendarId: string,
  email: string
): Promise<CalendarEvent[]> {
  const now = new Date();
  const max = new Date(Date.now() + 7 * 86400000);
  const params = new URLSearchParams({
    timeMin: now.toISOString(),
    timeMax: max.toISOString(),
    singleEvents: "true",
    orderBy: "startTime",
    maxResults: "20",
  });

  const res = await fetch(
    `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(calendarId)}/events?${params.toString()}`,
    { headers: { Authorization: `Bearer ${accessToken}` } }
  );
  if (!res.ok) {
    // Some calendars (e.g. holidays, birthdays) may 403 even with read access; skip them.
    return [];
  }

  const data = (await res.json()) as { items?: GCalEvent[] };
  const items = data.items || [];
  return items
    .filter((it) => it.status !== "cancelled" && (it.start?.dateTime || it.start?.date))
    .map((it) => {
      const startDateTime = it.start?.dateTime || null;
      const startDate = it.start?.date || null;
      const endDateTime = it.end?.dateTime || null;
      const endDate = it.end?.date || null;
      const allDay = !startDateTime && !!startDate;
      return {
        id: `${calendarId}::${it.id}`,
        title: it.summary || "(no title)",
        start: startDateTime || `${startDate}T00:00:00`,
        end: endDateTime || (endDate ? `${endDate}T00:00:00` : null),
        allDay,
        location: it.location || null,
        calendarEmail: email,
        htmlLink: it.htmlLink || null,
      };
    });
}

async function fetchAllEvents(
  accessToken: string,
  email: string
): Promise<CalendarEvent[]> {
  const calendarIds = await fetchCalendarIds(accessToken);
  const perCal = await Promise.all(
    calendarIds.map((id) => fetchEventsForCalendar(accessToken, id, email))
  );
  return perCal.flat();
}

export async function GET() {
  const supabase = await createServerSupabaseClient();
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) {
    return NextResponse.json(
      { accounts: [], events: [], error: "not_authenticated" } as UpcomingCalendarResponse,
      { status: 200 }
    );
  }

  const { data: accounts } = await supabase
    .from("google_accounts")
    .select("id, google_email, access_token, refresh_token, expires_at")
    .eq("user_id", userData.user.id);

  if (!accounts || accounts.length === 0) {
    return NextResponse.json({ accounts: [], events: [] } as UpcomingCalendarResponse);
  }

  const perAccount = await Promise.all(
    (accounts as GoogleAccountRow[]).map(async (a) => {
      try {
        const token = await getValidAccessToken(a, supabase);
        const events = await fetchAllEvents(token, a.google_email);
        return { email: a.google_email, events, error: undefined as string | undefined };
      } catch (e) {
        const message = e instanceof Error ? e.message : "unknown";
        console.error(`calendar fetch failed for ${a.google_email}`, e);
        return { email: a.google_email, events: [] as CalendarEvent[], error: message };
      }
    })
  );

  const merged = perAccount
    .flatMap((a) => a.events)
    .sort((a, b) => a.start.localeCompare(b.start));

  return NextResponse.json({
    accounts: perAccount.map((a) => ({ email: a.email, error: a.error })),
    events: merged,
  } as UpcomingCalendarResponse);
}
