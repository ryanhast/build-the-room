-- Build the Room v7: Custom cards (form builder)
-- Run this in the Supabase SQL Editor

create table custom_cards (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id),
  goal_id uuid references goals(id) on delete cascade,
  name text not null,
  color text default '#B8D4E8',
  summary_mode text not null default 'count'
    check (summary_mode in ('count', 'count_this_week', 'sum', 'latest', 'streak')),
  summary_field text,                 -- which field key drives summary (for 'sum')
  summary_label text,                 -- e.g. "entries", "workouts", "reps"
  fields jsonb not null default '[]', -- [{key, type, label, required, options, placeholder}]
  sort_order int default 0,
  created_at timestamptz default now()
);

alter table custom_cards enable row level security;
create policy "Users manage own custom_cards" on custom_cards
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create table custom_card_entries (
  id uuid primary key default gen_random_uuid(),
  custom_card_id uuid references custom_cards(id) on delete cascade,
  user_id uuid references auth.users(id),
  goal_id uuid references goals(id),
  values jsonb not null default '{}',   -- { field_key: value, ... }
  entry_date date not null default current_date,
  created_at timestamptz default now()
);

alter table custom_card_entries enable row level security;
create policy "Users manage own custom_card_entries" on custom_card_entries
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create index if not exists custom_card_entries_card_idx on custom_card_entries (custom_card_id);
create index if not exists custom_card_entries_date_idx on custom_card_entries (user_id, entry_date);
