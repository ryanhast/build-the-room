// Shared helpers for fetching Google Calendar events across all of a user's
// connected google_accounts. Used by /api/calendar/upcoming and /api/daily-brief.

import type { createServerSupabaseClient } from "@/lib/supabase-server";
import { refreshAccessToken } from "@/lib/google-oauth";

type ServerSupabase = Awaited<ReturnType<typeof createServerSupabaseClient>>;

export interface CalendarEvent {
  id: string;
  title: string;
  start: string; // ISO
  end: string | null;
  allDay: boolean;
  location: string | null;
  calendarEmail: string;
  htmlLink: string | null;
}

interface GoogleAccountRow {
  id: string;
  google_email: string;
  access_token: string;
  refresh_token: string;
  expires_at: string;
}

interface GCalListEntry {
  id: string;
  hidden?: boolean;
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

// Derive a short, human-readable account label from the email.
// gmail/outlook/etc. → local-part; workspace → domain root.
const PERSONAL_DOMAINS = new Set([
  "gmail.com",
  "googlemail.com",
  "outlook.com",
  "hotmail.com",
  "yahoo.com",
  "icloud.com",
  "me.com",
]);

export function accountLabel(email: string): string {
  const [local, domain] = email.toLowerCase().split("@");
  if (!domain) return email;
  if (PERSONAL_DOMAINS.has(domain)) return local;
  return domain.split(".")[0];
}

async function getValidAccessToken(
  account: GoogleAccountRow,
  supabase: ServerSupabase
): Promise<string> {
  const expires = new Date(account.expires_at).getTime();
  if (expires - Date.now() > 60_000) return account.access_token;

  const refreshed = await refreshAccessToken(account.refresh_token);
  const newExpires = new Date(Date.now() + refreshed.expires_in * 1000).toISOString();
  await supabase
    .from("google_accounts")
    .update({ access_token: refreshed.access_token, expires_at: newExpires })
    .eq("id", account.id);
  return refreshed.access_token;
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
  return (data.items || []).filter((c) => !c.hidden).map((c) => c.id);
}

async function fetchEventsForCalendar(
  accessToken: string,
  calendarId: string,
  email: string,
  timeMin: Date,
  timeMax: Date
): Promise<CalendarEvent[]> {
  const params = new URLSearchParams({
    timeMin: timeMin.toISOString(),
    timeMax: timeMax.toISOString(),
    singleEvents: "true",
    orderBy: "startTime",
    maxResults: "20",
  });

  const res = await fetch(
    `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(calendarId)}/events?${params.toString()}`,
    { headers: { Authorization: `Bearer ${accessToken}` } }
  );
  if (!res.ok) return [];

  const data = (await res.json()) as { items?: GCalEvent[] };
  return (data.items || [])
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

export interface AccountEventResult {
  email: string;
  events: CalendarEvent[];
  error?: string;
}

export async function fetchEventsForUser(
  supabase: ServerSupabase,
  userId: string,
  timeMin: Date,
  timeMax: Date
): Promise<AccountEventResult[]> {
  const { data: accounts } = await supabase
    .from("google_accounts")
    .select("id, google_email, access_token, refresh_token, expires_at")
    .eq("user_id", userId);

  if (!accounts || accounts.length === 0) return [];

  return Promise.all(
    (accounts as GoogleAccountRow[]).map(async (a) => {
      try {
        const token = await getValidAccessToken(a, supabase);
        const calendarIds = await fetchCalendarIds(token);
        const perCal = await Promise.all(
          calendarIds.map((id) =>
            fetchEventsForCalendar(token, id, a.google_email, timeMin, timeMax)
          )
        );
        return { email: a.google_email, events: perCal.flat() };
      } catch (e) {
        const message = e instanceof Error ? e.message : "unknown";
        return { email: a.google_email, events: [], error: message };
      }
    })
  );
}
