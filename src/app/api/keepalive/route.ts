// Vercel-cron keepalive ping.
//
// Supabase free-tier projects auto-pause after 7 days of no database
// activity. When paused, any auth call from middleware hangs until Vercel's
// middleware timeout fires (MIDDLEWARE_INVOCATION_TIMEOUT 504). This route
// runs a trivial query against the DB on a cron schedule so the activity
// timer never elapses.
//
// Schedule lives in vercel.json: every 5 days (cron `*/5`), giving a max
// gap of 6 days between pings — safely under the 7-day pause threshold.
//
// Auth: Vercel cron sets `Authorization: Bearer <CRON_SECRET>` automatically
// on requests it dispatches. Set CRON_SECRET in Vercel project env vars
// (Production scope) to a random string; without it, anyone could ping this
// route to keep the DB awake (which is harmless but pointless).

import { NextResponse } from "next/server";
import { createServiceClient } from "@/lib/supabase-server";

export async function GET(request: Request) {
  const authHeader = request.headers.get("authorization");
  const expected = process.env.CRON_SECRET;
  if (!expected || authHeader !== `Bearer ${expected}`) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  const supabase = createServiceClient();
  // Any roundtrip to Postgres counts as activity. Selecting one row from a
  // tiny table is the cheapest option that still proves the connection works.
  const { error } = await supabase.from("goals").select("id").limit(1);

  if (error) {
    return NextResponse.json(
      { ok: false, error: error.message },
      { status: 500 }
    );
  }
  return NextResponse.json({ ok: true, pingedAt: new Date().toISOString() });
}
