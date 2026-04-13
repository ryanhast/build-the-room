-- Build the Room: Supabase Schema
-- Run this in the Supabase SQL Editor after creating your project.

-- Core identity: what you're building toward
create table north_stars (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id),
  text text not null,
  sort_order int default 0,
  active boolean default true,
  created_at timestamptz default now(),
  archived_at timestamptz
);

-- One per quarter. The scary commitment.
create table bets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id),
  text text not null,
  start_date date not null,
  end_date date not null,
  outcome text,
  outcome_rating int,
  active boolean default true,
  created_at timestamptz default now()
);

-- 3-5 per week. Concrete actions.
create table weekly_builds (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id),
  bet_id uuid references bets(id),
  text text not null,
  completed boolean default false,
  completed_at timestamptz,
  week_year int not null,
  week_start date not null,
  year int not null,
  created_at timestamptz default now()
);

-- One per day minimum. Evidence against the "lazy" narrative.
create table daily_proofs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id),
  text text not null,
  entry_date date not null,
  week_year int not null,
  month int not null,
  quarter int not null,
  year int not null,
  created_at timestamptz default now()
);

-- Log fears before doing scary things. Mark survived after.
create table fear_log (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id),
  text text not null,
  entry_date date not null,
  survived boolean default false,
  survived_at timestamptz,
  survived_note text,
  week_year int not null,
  month int not null,
  quarter int not null,
  year int not null,
  created_at timestamptz default now()
);

-- Weekly honest self-check
create table weekly_reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id),
  bet_id uuid references bets(id),
  week_year int not null,
  week_start date not null,
  year int not null,
  what_moved text,
  what_avoided text,
  honest_reason text,
  whats_next text,
  energy_level int,
  confidence_level int,
  connection_level int,
  created_at timestamptz default now()
);

-- AI-generated periodic reports
create table reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id),
  report_type text not null,
  period_label text not null,
  content jsonb not null,
  ai_synthesis text,
  created_at timestamptz default now()
);

-- Row Level Security: enable on all tables, allow only the authenticated user
alter table north_stars enable row level security;
alter table bets enable row level security;
alter table weekly_builds enable row level security;
alter table daily_proofs enable row level security;
alter table fear_log enable row level security;
alter table weekly_reviews enable row level security;
alter table reports enable row level security;

create policy "Users can manage their own north_stars" on north_stars
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Users can manage their own bets" on bets
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Users can manage their own weekly_builds" on weekly_builds
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Users can manage their own daily_proofs" on daily_proofs
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Users can manage their own fear_log" on fear_log
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Users can manage their own weekly_reviews" on weekly_reviews
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Users can manage their own reports" on reports
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
