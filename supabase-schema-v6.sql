-- Build the Room v6: Card settings + Networking moments
-- Run this in the Supabase SQL Editor

-- Card settings column on goals
alter table goals add column if not exists card_settings jsonb default '{}';

-- Networking moments: every touchpoint with a contact (planned or completed)
create table networking_moments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id),
  goal_id uuid references goals(id),
  contact_id uuid references contacts(id),
  person_name text not null,
  moment_type text not null check (moment_type in ('in_person', 'call', 'email', 'text', 'dm', 'event', 'other')),
  planned_date date,
  completed boolean default false,
  completed_date date,
  note text,
  next_action text,
  next_action_date date,
  week_year int not null,
  year int not null,
  created_at timestamptz default now()
);

alter table networking_moments enable row level security;

create policy "Users manage own networking_moments" on networking_moments
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create index if not exists networking_moments_goal_week_idx on networking_moments (user_id, goal_id, week_year, year);
create index if not exists networking_moments_contact_idx on networking_moments (contact_id);

-- Optional: remove follow_ups from enabled_cards arrays (follow_ups is deprecated in v6)
-- Uncomment if you want to clean up existing goals:
-- update goals set enabled_cards = array_remove(enabled_cards, 'follow_ups');
