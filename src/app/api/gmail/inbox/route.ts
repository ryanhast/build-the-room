import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase-server";
import {
  fetchUnreadForUser,
  type GmailMessage,
} from "@/lib/google-gmail";

export type { GmailMessage };

export interface GmailAccountSummary {
  email: string;
  label: string;
  totalUnread: number;
  error?: string;
  needsReconnect?: boolean;
}

export interface GmailInboxResponse {
  accounts: GmailAccountSummary[];
  messages: GmailMessage[];
  error?: string;
}

// Duplicated with google-calendar.ts to avoid cross-lib import. Same rules.
const PERSONAL_DOMAINS = new Set([
  "gmail.com",
  "googlemail.com",
  "outlook.com",
  "hotmail.com",
  "yahoo.com",
  "icloud.com",
  "me.com",
]);

function accountLabel(email: string): string {
  const [local, domain] = email.toLowerCase().split("@");
  if (!domain) return email;
  if (PERSONAL_DOMAINS.has(domain)) return local;
  return domain.split(".")[0];
}

export async function GET() {
  const supabase = await createServerSupabaseClient();
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) {
    return NextResponse.json(
      { accounts: [], messages: [], error: "not_authenticated" } as GmailInboxResponse,
      { status: 200 }
    );
  }

  const perAccount = await fetchUnreadForUser(supabase, userData.user.id);

  const merged = perAccount
    .flatMap((a) => a.messages)
    .sort((a, b) => b.date.localeCompare(a.date));

  return NextResponse.json({
    accounts: perAccount.map((a) => ({
      email: a.email,
      label: accountLabel(a.email),
      totalUnread: a.totalUnread,
      error: a.error,
      needsReconnect: a.needsReconnect,
    })),
    messages: merged,
  } as GmailInboxResponse);
}
