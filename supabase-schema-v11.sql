-- Build the Room v11: Tasks gain scheduled_at + Google Calendar event linkage
-- Run this in the Supabase SQL Editor

alter table tasks add column if not exists scheduled_at timestamptz;
alter table tasks add column if not exists all_day boolean default false;
alter table tasks add column if not exists google_event_id text;
alter table tasks add column if not exists google_calendar_id text;

-- Misc goal migration (Option A: Inbox)
-- Run once per user to retire any manually-created "Misc" goal.
-- Replace <USER_ID> with your auth.users.id and uncomment:
--
-- update tasks
--   set goal_id = null
--   where user_id = '<USER_ID>'
--     and goal_id in (select id from goals where user_id = '<USER_ID>' and lower(short_name) = 'misc');
--
-- update goals
--   set active = false, archived_at = now()
--   where user_id = '<USER_ID>' and lower(short_name) = 'misc';
