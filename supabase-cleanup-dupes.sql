-- Remove duplicate goals, keeping the first one of each title per user
-- Run this in the Supabase SQL Editor

DELETE FROM goals
WHERE id NOT IN (
  SELECT DISTINCT ON (user_id, title) id
  FROM goals
  ORDER BY user_id, title, created_at ASC
);
