-- Build the Room v2: New tables for goal contexts, job tracking, networking
-- Run this in the Supabase SQL Editor

create table goal_contexts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id),
  slug text not null,
  name text not null,
  north_star_text text not null,
  bet_text text not null,
  bet_end_date date not null,
  sort_order int default 0,
  created_at timestamptz default now(),
  unique(user_id, slug)
);

create table job_postings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id),
  goal_id uuid references goal_contexts(id),
  company text not null,
  role text not null,
  url text,
  status text not null default 'not_started'
    check (status in ('not_started', 'in_progress', 'pending', 'closed')),
  notes text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table networking_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id),
  person_name text not null,
  type text not null check (type in ('call', 'coffee', 'meeting')),
  date date not null,
  notes text,
  job_id uuid references job_postings(id),
  created_at timestamptz default now()
);

create table follow_ups (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id),
  person_name text not null,
  context text,
  job_id uuid references job_postings(id),
  contacted boolean default false,
  contacted_at timestamptz,
  created_at timestamptz default now()
);

create table job_contacts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id),
  job_id uuid references job_postings(id) on delete cascade,
  name text not null,
  relationship text not null,
  email text,
  notes text,
  contacted boolean default false,
  created_at timestamptz default now()
);

-- RLS
alter table goal_contexts enable row level security;
alter table job_postings enable row level security;
alter table networking_events enable row level security;
alter table follow_ups enable row level security;
alter table job_contacts enable row level security;

create policy "Users manage own goal_contexts" on goal_contexts
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users manage own job_postings" on job_postings
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users manage own networking_events" on networking_events
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users manage own follow_ups" on follow_ups
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users manage own job_contacts" on job_contacts
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
