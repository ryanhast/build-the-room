import { createBrowserClient } from "@supabase/ssr";

let client: ReturnType<typeof createBrowserClient> | null = null;

// In demo mode we never hit the client, but we still need createClient() to
// return something so the existing call sites don't crash. The placeholder
// URL/key are never dialed.
const DEMO_URL = "https://demo.invalid.supabase.co";
const DEMO_KEY = "demo-anon-key";

export function createClient() {
  if (client) return client;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || DEMO_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || DEMO_KEY;
  client = createBrowserClient(url, key);
  return client;
}
