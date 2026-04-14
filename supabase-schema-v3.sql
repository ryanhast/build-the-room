-- Build the Room v3: Contacts CRM, Events, Milestones
-- Run this in the Supabase SQL Editor

create table contacts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id),
  name text not null,
  context_note text,
  goal_category text,
  reminder_frequency text not null default 'monthly'
    check (reminder_frequency in ('2_weeks', 'monthly', 'quarterly')),
  next_reach_out date,
  created_at timestamptz default now()
);

create table contact_interactions (
  id uuid primary key default gen_random_uuid(),
  contact_id uuid references contacts(id) on delete cascade,
  user_id uuid references auth.users(id),
  interaction_date date not null default current_date,
  note text,
  created_at timestamptz default now()
);

create table donkey_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id),
  goal_id uuid references goal_contexts(id),
  name text not null,
  event_date date not null,
  attendance int,
  organic_pct int,
  notes text,
  created_at timestamptz default now()
);

create table milestones (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id),
  goal_id uuid references goal_contexts(id),
  name text not null,
  target_date date not null,
  completed boolean default false,
  completed_at timestamptz,
  sort_order int default 0,
  created_at timestamptz default now()
);

-- RLS
alter table contacts enable row level security;
alter table contact_interactions enable row level security;
alter table donkey_events enable row level security;
alter table milestones enable row level security;

create policy "Users manage own contacts" on contacts
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users manage own contact_interactions" on contact_interactions
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users manage own donkey_events" on donkey_events
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users manage own milestones" on milestones
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
