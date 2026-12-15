-- Build the Room — Supabase schema (current state)
--
-- Run this once in the Supabase SQL Editor after creating a new project.
-- Covers everything the app actually reads/writes today: tasks (with
-- scheduled_at, Google Calendar linkage, Claude deliverable columns),
-- goals-as-tags, and connected Google accounts.
--
-- If you want sample data to see the UI immediately, run `seed.sql` next.

-- ---------------------------------------------------------------------------
-- goals (tags)
-- The surviving role of what used to be full "goal" entities with their own
-- pages — now a vocabulary of named, colored labels for tasks.
-- ---------------------------------------------------------------------------
create table if not exists public.goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  short_name text,
  color text not null default '#C2410C',
  sort_order int not null default 0,
  active boolean not null default true,
  enabled_cards text[] not null default array['tasks']::text[],
  created_at timestamptz not null default now(),
  archived_at timestamptz
);

alter table public.goals enable row level security;

create policy "Users manage own goals"
  on public.goals for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create index if not exists goals_user_active_idx
  on public.goals (user_id, active, sort_order);

-- ---------------------------------------------------------------------------
-- tasks
-- The working core. `goal_id` is a tag reference (nullable = untagged).
-- `sort_order` is a flat priority across the list — the drag order IS
-- priority. `scheduled_at` optionally mirrors a Google Calendar event.
-- `claude_*` columns store state + output of the "send to Claude" deliverable.
-- ---------------------------------------------------------------------------
create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  goal_id uuid references public.goals(id) on delete set null,
  text text not null,
  notes text,
  completed boolean not null default false,
  completed_at timestamptz,
  sort_order int not null default 0,
  scheduled_at timestamptz,
  all_day boolean not null default false,
  google_event_id text,
  google_calendar_id text,
  claude_status text check (claude_status in ('queued','working','ready','failed')),
  claude_result text,
  claude_requested_at timestamptz,
  claude_completed_at timestamptz,
  created_at timestamptz not null default now()
);

alter table public.tasks enable row level security;

create policy "Users manage own tasks"
  on public.tasks for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create index if not exists tasks_user_open_sort_idx
  on public.tasks (user_id, completed, sort_order);
create index if not exists tasks_user_completed_at_idx
  on public.tasks (user_id, completed_at desc);

-- ---------------------------------------------------------------------------
-- google_accounts
-- Per-user OAuth-connected Google accounts for Gmail/Calendar.
-- `needs_reconnect` is flipped on invalid_grant so the UI can prompt without
-- hammering Google's token endpoint on every page view.
-- ---------------------------------------------------------------------------
create table if not exists public.google_accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  google_email text not null,
  access_token text not null,
  refresh_token text not null,
  expires_at timestamptz not null,
  scope text,
  needs_reconnect boolean not null default false,
  created_at timestamptz not null default now(),
  unique (user_id, google_email)
);

alter table public.google_accounts enable row level security;

create policy "Users manage own google_accounts"
  on public.google_accounts for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create index if not exists google_accounts_user_idx
  on public.google_accounts (user_id);
