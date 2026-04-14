-- Build the Room v9: Home page + pinned goals + email accounts
-- Run this in the Supabase SQL Editor

-- Pin flag on goals (default true so existing goals appear on home)
alter table goals add column if not exists pinned_to_home boolean default true;

-- Email accounts (Gmail/Calendar - actual OAuth wiring TBD)
create table if not exists email_accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id),
  email_address text not null,
  display_name text,
  show_email boolean default true,
  show_calendar boolean default true,
  pinned_to_home boolean default true,
  sort_order int default 0,
  connected boolean default false,
  created_at timestamptz default now()
);

alter table email_accounts enable row level security;
create policy "Users manage own email_accounts" on email_accounts
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
