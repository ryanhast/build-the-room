-- Build the Room v10: Google OAuth connected accounts (Calendar)
-- Run this in the Supabase SQL Editor

create table if not exists google_accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  google_email text not null,
  access_token text not null,
  refresh_token text not null,
  expires_at timestamptz not null,
  scope text,
  created_at timestamptz default now(),
  unique (user_id, google_email)
);

alter table google_accounts enable row level security;

create policy "Users manage own google_accounts" on google_accounts
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create index if not exists google_accounts_user_idx on google_accounts (user_id);
