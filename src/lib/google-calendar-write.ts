// Write-side Google Calendar helpers. Creates and deletes events using an
// access token refreshed on-demand via google-oauth.

import type { createServerSupabaseClient } from "@/lib/supabase-server";
import {
  getValidAccessTokenForAccount,
  hasCalendarWriteScope,
} from "@/lib/google-oauth";

type ServerSupabase = Awaited<ReturnType<typeof createServerSupabaseClient>>;

interface GoogleAccountRow {
  id: string;
  google_email: string;
  access_token: string;
  refresh_token: string;
  expires_at: string;
  scope: string | null;
  needs_reconnect: boolean | null;
}

export interface CreateEventInput {
  summary: string;
  start: string; // ISO datetime OR "YYYY-MM-DD" (all-day)
  end?: string | null;
  allDay: boolean;
  calendarId?: string; // defaults to 'primary'
}

export interface CreateEventResult {
  eventId: string;
  calendarId: string;
  htmlLink: string | null;
}

async function pickWritableAccount(
  supabase: ServerSupabase,
  userId: string
): Promise<GoogleAccountRow | null> {
  const { data } = await supabase
    .from("google_accounts")
    .select("id, google_email, access_token, refresh_token, expires_at, scope, needs_reconnect")
    .eq("user_id", userId);
  if (!data || data.length === 0) return null;
  const accounts = data as GoogleAccountRow[];
  const writable = accounts.find((a) => hasCalendarWriteScope(a.scope));
  return writable ?? null;
}

function buildEventBody(input: CreateEventInput) {
  if (input.allDay) {
    // start/end must be YYYY-MM-DD strings; end is exclusive.
    const startDate = input.start.slice(0, 10);
    const endDate = input.end
      ? input.end.slice(0, 10)
      : new Date(new Date(startDate).getTime() + 86400000)
          .toISOString()
          .slice(0, 10);
    return {
      summary: input.summary,
      start: { date: startDate },
      end: { date: endDate },
    };
  }
  // Timed event — default 1h duration if end missing.
  const startIso = input.start;
  const endIso =
    input.end ?? new Date(new Date(startIso).getTime() + 60 * 60 * 1000).toISOString();
  return {
    summary: input.summary,
    start: { dateTime: startIso },
    end: { dateTime: endIso },
  };
}

export async function createEventForUser(
  supabase: ServerSupabase,
  userId: string,
  input: CreateEventInput
): Promise<CreateEventResult> {
  const account = await pickWritableAccount(supabase, userId);
  if (!account) {
    throw new Error("no_writable_google_account");
  }
  const token = await getValidAccessTokenForAccount(account, supabase);
  const calendarId = input.calendarId || "primary";
  const body = buildEventBody(input);

  const res = await fetch(
    `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(calendarId)}/events`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    }
  );
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`calendar_create_failed:${res.status}:${text}`);
  }
  const json = (await res.json()) as { id: string; htmlLink?: string };
  return { eventId: json.id, calendarId, htmlLink: json.htmlLink ?? null };
}

export async function deleteEventForUser(
  supabase: ServerSupabase,
  userId: string,
  calendarId: string,
  eventId: string
): Promise<void> {
  const account = await pickWritableAccount(supabase, userId);
  if (!account) {
    throw new Error("no_writable_google_account");
  }
  const token = await getValidAccessTokenForAccount(account, supabase);

  const res = await fetch(
    `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(
      calendarId
    )}/events/${encodeURIComponent(eventId)}`,
    {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
    }
  );
  // 404/410 = already gone; treat as success for idempotency.
  if (!res.ok && res.status !== 404 && res.status !== 410) {
    const text = await res.text();
    throw new Error(`calendar_delete_failed:${res.status}:${text}`);
  }
}
