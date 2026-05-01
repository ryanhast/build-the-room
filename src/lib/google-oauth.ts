// Google OAuth helpers. Uses the OAuth 2.0 authorization code flow with
// offline access so we get a refresh token on the first consent.

import type { createServerSupabaseClient } from "@/lib/supabase-server";

type ServerSupabase = Awaited<ReturnType<typeof createServerSupabaseClient>>;

const AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth";
const TOKEN_URL = "https://oauth2.googleapis.com/token";
const USERINFO_URL = "https://openidconnect.googleapis.com/v1/userinfo";

export const SCOPES = [
  "openid",
  "email",
  "https://www.googleapis.com/auth/calendar.readonly",
  "https://www.googleapis.com/auth/calendar.events",
  "https://www.googleapis.com/auth/gmail.readonly",
];

// Used to detect whether a stored google_accounts row has been granted
// the write scope needed to create calendar events. Old connections
// won't have it — prompt the user to reconnect.
export const CALENDAR_WRITE_SCOPE =
  "https://www.googleapis.com/auth/calendar.events";

export function hasCalendarWriteScope(storedScope: string | null | undefined): boolean {
  if (!storedScope) return false;
  return storedScope.split(/\s+/).includes(CALENDAR_WRITE_SCOPE);
}

export function getRedirectUri(): string {
  const base =
    process.env.NEXT_PUBLIC_SITE_URL ||
    "http://localhost:3000";
  return `${base}/api/auth/google/callback`;
}

export function buildAuthUrl(state: string): string {
  const params = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID!,
    redirect_uri: getRedirectUri(),
    response_type: "code",
    scope: SCOPES.join(" "),
    access_type: "offline",
    // prompt=consent forces Google to re-issue a refresh token even if the
    // user has previously consented. Without this, second connects often
    // come back with no refresh_token.
    prompt: "consent",
    include_granted_scopes: "true",
    state,
  });
  return `${AUTH_URL}?${params.toString()}`;
}

export interface GoogleTokenResponse {
  access_token: string;
  expires_in: number;
  refresh_token?: string;
  scope: string;
  token_type: string;
  id_token?: string;
}

export async function exchangeCodeForTokens(code: string): Promise<GoogleTokenResponse> {
  const body = new URLSearchParams({
    code,
    client_id: process.env.GOOGLE_CLIENT_ID!,
    client_secret: process.env.GOOGLE_CLIENT_SECRET!,
    redirect_uri: getRedirectUri(),
    grant_type: "authorization_code",
  });

  const res = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: body.toString(),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Google token exchange failed: ${res.status} ${text}`);
  }
  return res.json() as Promise<GoogleTokenResponse>;
}

export class GoogleRefreshError extends Error {
  code: "invalid_grant" | "other";
  httpStatus: number;
  constructor(message: string, code: "invalid_grant" | "other", httpStatus: number) {
    super(message);
    this.name = "GoogleRefreshError";
    this.code = code;
    this.httpStatus = httpStatus;
  }
}

export class GoogleAccountNeedsReconnectError extends Error {
  constructor() {
    super("google_account_needs_reconnect");
    this.name = "GoogleAccountNeedsReconnectError";
  }
}

export async function refreshAccessToken(
  refreshToken: string
): Promise<{ access_token: string; expires_in: number }> {
  const body = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID!,
    client_secret: process.env.GOOGLE_CLIENT_SECRET!,
    refresh_token: refreshToken,
    grant_type: "refresh_token",
  });

  const res = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: body.toString(),
  });

  if (!res.ok) {
    const text = await res.text();
    let code: "invalid_grant" | "other" = "other";
    try {
      const json = JSON.parse(text) as { error?: string };
      if (json.error === "invalid_grant") code = "invalid_grant";
    } catch {
      // body wasn't JSON — treat as generic
    }
    throw new GoogleRefreshError(
      `Google token refresh failed: ${res.status} ${text}`,
      code,
      res.status
    );
  }
  return res.json();
}

interface AccountTokenRow {
  id: string;
  access_token: string;
  refresh_token: string;
  expires_at: string;
  needs_reconnect?: boolean | null;
}

/**
 * Returns a usable access token for a stored google_accounts row, refreshing
 * the access token if it's within 60 seconds of expiry. Persists the new
 * access token + expiry back to the row.
 *
 * Throws GoogleAccountNeedsReconnectError when the refresh token is no longer
 * accepted by Google (invalid_grant) — typically refresh tokens from OAuth
 * apps in "Testing" status expire after 7 days. The row is marked
 * needs_reconnect=true so subsequent calls short-circuit before hitting
 * Google again, and the UI can surface a Reconnect CTA.
 */
export async function getValidAccessTokenForAccount<T extends AccountTokenRow>(
  account: T,
  supabase: ServerSupabase
): Promise<string> {
  if (account.needs_reconnect) {
    throw new GoogleAccountNeedsReconnectError();
  }
  const expires = new Date(account.expires_at).getTime();
  if (expires - Date.now() > 60_000) return account.access_token;

  try {
    const refreshed = await refreshAccessToken(account.refresh_token);
    const newExpires = new Date(Date.now() + refreshed.expires_in * 1000).toISOString();
    await supabase
      .from("google_accounts")
      .update({ access_token: refreshed.access_token, expires_at: newExpires })
      .eq("id", account.id);
    return refreshed.access_token;
  } catch (e) {
    if (e instanceof GoogleRefreshError && e.code === "invalid_grant") {
      await supabase
        .from("google_accounts")
        .update({ needs_reconnect: true })
        .eq("id", account.id);
      throw new GoogleAccountNeedsReconnectError();
    }
    throw e;
  }
}

export async function fetchUserInfo(accessToken: string): Promise<{ email: string }> {
  const res = await fetch(USERINFO_URL, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Google userinfo failed: ${res.status} ${text}`);
  }
  return res.json();
}
