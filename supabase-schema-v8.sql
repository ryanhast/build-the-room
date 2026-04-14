-- Build the Room v8: Milestone status + Job per-status dates
-- Run this in the Supabase SQL Editor

-- Milestones: add status enum + blocked note
alter table milestones add column if not exists status text default 'not_started'
  check (status in ('not_started', 'in_progress', 'blocked', 'completed'));
alter table milestones add column if not exists blocked_note text;

-- Backfill status from existing completed boolean
update milestones set status = 'completed' where completed = true and status = 'not_started';

-- Jobs: add per-status date fields
alter table jobs add column if not exists rejected_date date;
alter table jobs add column if not exists withdrawn_date date;
alter table jobs add column if not exists interview_dates date[] default '{}';
