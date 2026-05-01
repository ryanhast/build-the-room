import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createServerSupabaseClient } from "@/lib/supabase-server";
import { exchangeCodeForTokens, fetchUserInfo } from "@/lib/google-oauth";

export async function GET(request: Request) {
  const base = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code");
  const state = searchParams.get("state");
  const error = searchParams.get("error");

  const cookieStore = await cookies();
  const expectedState = cookieStore.get("google_oauth_state")?.value;

  // Always clear the state cookie whatever happens.
  const clearState = (res: NextResponse) => {
    res.cookies.set("google_oauth_state", "", { path: "/", maxAge: 0 });
    return res;
  };

  if (error) {
    return clearState(
      NextResponse.redirect(new URL(`/?google_error=${encodeURIComponent(error)}`, base))
    );
  }
  if (!code || !state || !expectedState || state !== expectedState) {
    return clearState(
      NextResponse.redirect(new URL("/?google_error=invalid_state", base))
    );
  }

  const supabase = await createServerSupabaseClient();
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) {
    return clearState(NextResponse.redirect(new URL("/login", base)));
  }

  let tokens;
  try {
    tokens = await exchangeCodeForTokens(code);
  } catch (e) {
    console.error("google oauth exchange failed", e);
    return clearState(
      NextResponse.redirect(new URL("/?google_error=token_exchange_failed", base))
    );
  }

  if (!tokens.refresh_token) {
    // Happens if the user previously consented and we forgot to pass prompt=consent.
    // buildAuthUrl already passes prompt=consent, so this is unexpected.
    return clearState(
      NextResponse.redirect(new URL("/?google_error=no_refresh_token", base))
    );
  }

  let email: string;
  try {
    const info = await fetchUserInfo(tokens.access_token);
    email = info.email;
  } catch (e) {
    console.error("google userinfo failed", e);
    return clearState(
      NextResponse.redirect(new URL("/?google_error=userinfo_failed", base))
    );
  }

  const expiresAt = new Date(Date.now() + tokens.expires_in * 1000).toISOString();

  const { error: upsertError } = await supabase
    .from("google_accounts")
    .upsert(
      {
        user_id: userData.user.id,
        google_email: email,
        access_token: tokens.access_token,
        refresh_token: tokens.refresh_token,
        expires_at: expiresAt,
        scope: tokens.scope,
        needs_reconnect: false,
      },
      { onConflict: "user_id,google_email" }
    );

  if (upsertError) {
    console.error("google_accounts upsert failed", upsertError);
    return clearState(
      NextResponse.redirect(new URL("/?google_error=db_write_failed", base))
    );
  }

  return clearState(
    NextResponse.redirect(new URL(`/?google_connected=${encodeURIComponent(email)}`, base))
  );
}
