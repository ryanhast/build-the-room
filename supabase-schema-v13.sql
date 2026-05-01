-- Build the Room v13: google_accounts gain a needs_reconnect flag
-- Run this in the Supabase SQL Editor
--
-- Set when refreshAccessToken returns invalid_grant — typically because the
-- OAuth client is in "Testing" status and the refresh token expired after 7
-- days, or the user revoked access at myaccount.google.com. Once marked, the
-- calendar/gmail libs short-circuit before hitting Google again, and the UI
-- surfaces a Reconnect CTA. Cleared on successful re-auth via the callback
-- route's upsert.

alter table google_accounts add column if not exists needs_reconnect boolean default false;
