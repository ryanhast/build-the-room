// Shared helpers for fetching Gmail unread messages across all of a user's
// connected google_accounts. Used by /api/gmail/inbox.

import type { createServerSupabaseClient } from "@/lib/supabase-server";
import { refreshAccessToken } from "@/lib/google-oauth";

type ServerSupabase = Awaited<ReturnType<typeof createServerSupabaseClient>>;

export interface GmailMessage {
  id: string;
  threadId: string;
  from: string;
  fromName: string | null;
  subject: string;
  snippet: string;
  date: string; // ISO
  accountEmail: string;
  permalink: string;
}

interface GoogleAccountRow {
  id: string;
  google_email: string;
  access_token: string;
  refresh_token: string;
  expires_at: string;
  scope: string | null;
}

interface GmailListResponse {
  messages?: { id: string; threadId: string }[];
  resultSizeEstimate?: number;
}

interface GmailHeader {
  name: string;
  value: string;
}

interface GmailMessageResponse {
  id: string;
  threadId: string;
  internalDate?: string;
  snippet?: string;
  labelIds?: string[];
  payload?: {
    headers?: GmailHeader[];
  };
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

function header(headers: GmailHeader[] | undefined, name: string): string {
  if (!headers) return "";
  const h = headers.find((x) => x.name.toLowerCase() === name.toLowerCase());
  return h?.value || "";
}

// Parse "Display Name <email@host>" → { name, email }
function parseFrom(raw: string): { name: string | null; email: string } {
  if (!raw) return { name: null, email: "" };
  const match = raw.match(/^\s*"?([^"<]*?)"?\s*<([^>]+)>\s*$/);
  if (match) {
    const name = match[1].trim();
    return { name: name || null, email: match[2].trim() };
  }
  return { name: null, email: raw.trim() };
}

async function fetchUnreadMessageIds(accessToken: string): Promise<{ id: string; threadId: string }[]> {
  // is:important leans on Gmail's own algorithm to demote receipts, statements,
  // and other bulk/automated mail that still ends up in Primary.
  // Category exclusions catch what Gmail already bucketed as promo/social/etc.
  const params = new URLSearchParams({
    q: "is:unread is:important in:inbox newer_than:30d -category:promotions -category:social -category:updates -category:forums",
    maxResults: "10",
  });
  const res = await fetch(
    `https://gmail.googleapis.com/gmail/v1/users/me/messages?${params.toString()}`,
    { headers: { Authorization: `Bearer ${accessToken}` } }
  );
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Gmail list failed (${res.status}): ${text}`);
  }
  const data = (await res.json()) as GmailListResponse;
  return data.messages || [];
}

async function fetchMessage(
  accessToken: string,
  messageId: string
): Promise<GmailMessageResponse | null> {
  const params = new URLSearchParams({
    format: "metadata",
    metadataHeaders: "From",
  });
  // Also need Subject + Date; URLSearchParams collapses repeated keys with same
  // name correctly only if we append explicitly.
  params.append("metadataHeaders", "Subject");
  params.append("metadataHeaders", "Date");
  const res = await fetch(
    `https://gmail.googleapis.com/gmail/v1/users/me/messages/${messageId}?${params.toString()}`,
    { headers: { Authorization: `Bearer ${accessToken}` } }
  );
  if (!res.ok) return null;
  return (await res.json()) as GmailMessageResponse;
}

export interface AccountGmailResult {
  email: string;
  messages: GmailMessage[];
  totalUnread: number;
  error?: string;
  needsReconnect?: boolean;
}

export async function fetchUnreadForUser(
  supabase: ServerSupabase,
  userId: string
): Promise<AccountGmailResult[]> {
  const { data: accounts } = await supabase
    .from("google_accounts")
    .select("id, google_email, access_token, refresh_token, expires_at, scope")
    .eq("user_id", userId);

  if (!accounts || accounts.length === 0) return [];

  return Promise.all(
    (accounts as GoogleAccountRow[]).map(async (a) => {
      // If we have a scope string and it doesn't include gmail, we know ahead
      // of time the user needs to reconnect. Saves us a failing API call.
      if (a.scope && !a.scope.includes("gmail.readonly")) {
        return {
          email: a.google_email,
          messages: [],
          totalUnread: 0,
          needsReconnect: true,
          error: "Gmail scope not granted — reconnect to enable.",
        };
      }

      try {
        const token = await getValidAccessToken(a, supabase);
        const ids = await fetchUnreadMessageIds(token);

        const details = await Promise.all(
          ids.slice(0, 10).map((m) => fetchMessage(token, m.id))
        );

        const messages: GmailMessage[] = details
          .filter((d): d is GmailMessageResponse => d !== null)
          .map((m) => {
            const from = parseFrom(header(m.payload?.headers, "From"));
            const subject = header(m.payload?.headers, "Subject") || "(no subject)";
            const dateHeader = header(m.payload?.headers, "Date");
            const internal = m.internalDate ? new Date(Number(m.internalDate)) : null;
            const parsedDate = dateHeader ? new Date(dateHeader) : null;
            const date = (internal || parsedDate || new Date()).toISOString();
            return {
              id: m.id,
              threadId: m.threadId,
              from: from.email,
              fromName: from.name,
              subject,
              snippet: m.snippet || "",
              date,
              accountEmail: a.google_email,
              // authuser= picks the right account from the user's logged-in
              // Google sessions; the mail/u/<email>/ form returns a 404.
              permalink: `https://mail.google.com/mail/?authuser=${encodeURIComponent(a.google_email)}#inbox/${m.threadId}`,
            };
          })
          .sort((a, b) => b.date.localeCompare(a.date));

        return {
          email: a.google_email,
          messages,
          totalUnread: ids.length,
        };
      } catch (e) {
        const message = e instanceof Error ? e.message : "unknown";
        // Detect scope-insufficient responses so the card can prompt reconnect.
        const needsReconnect =
          message.includes("insufficient") ||
          message.includes("ACCESS_TOKEN_SCOPE_INSUFFICIENT") ||
          message.includes("403");
        return {
          email: a.google_email,
          messages: [],
          totalUnread: 0,
          error: message,
          needsReconnect,
        };
      }
    })
  );
}
