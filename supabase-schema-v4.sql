-- Build the Room v4: Goals as containers, all data scoped per goal
-- Run this in the Supabase SQL Editor

-- 1. Create the new goals table
create table goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id),
  title text not null,
  measurement text,
  deadline date,
  color text default '#FFE500',
  sort_order int default 0,
  active boolean default true,
  enabled_cards text[] default '{daily_proof,fear_log,follow_ups,networking,review}',
  created_at timestamptz default now(),
  archived_at timestamptz
);

alter table goals enable row level security;
create policy "Users manage own goals" on goals
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- 2. Add goal_id to existing tables
alter table daily_proofs add column if not exists goal_id uuid references goals(id);
alter table fear_log add column if not exists goal_id uuid references goals(id);
alter table weekly_reviews add column if not exists goal_id uuid references goals(id);

-- 3. Drop and recreate follow_ups with new schema (description-based, not person-based)
drop table if exists follow_ups cascade;
create table follow_ups (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id),
  goal_id uuid references goals(id),
  description text not null,
  person_name text,
  due_date date,
  completed boolean default false,
  completed_at timestamptz,
  created_at timestamptz default now()
);

alter table follow_ups enable row level security;
create policy "Users manage own follow_ups" on follow_ups
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- 4. Drop and recreate jobs with new schema
drop table if exists job_contacts cascade;
drop table if exists job_postings cascade;
create table jobs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id),
  goal_id uuid references goals(id),
  company text not null,
  role_title text,
  status text default 'not_started'
    check (status in ('not_started', 'applied', 'interviewing', 'offer', 'rejected', 'withdrawn')),
  applied_date date,
  notes text,
  url text,
  created_at timestamptz default now()
);

alter table jobs enable row level security;
create policy "Users manage own jobs" on jobs
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- 5. Drop and recreate events
drop table if exists donkey_events cascade;
create table events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id),
  goal_id uuid references goals(id),
  name text not null,
  event_date date,
  attendance int,
  organic_percentage int,
  notes text,
  created_at timestamptz default now()
);

alter table events enable row level security;
create policy "Users manage own events" on events
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- 6. Drop and recreate milestones
drop table if exists milestones cascade;
create table milestones (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id),
  goal_id uuid references goals(id),
  name text not null,
  target_date date,
  actual_date date,
  completed boolean default false,
  sort_order int default 0,
  notes text,
  created_at timestamptz default now()
);

alter table milestones enable row level security;
create policy "Users manage own milestones" on milestones
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- 7. Add goal_id to contacts (null = shared across all goals)
alter table contacts add column if not exists goal_id uuid references goals(id);
