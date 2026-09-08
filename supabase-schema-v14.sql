-- Build the Room v14: send-to-Claude columns on tasks
-- Applied 2026-09-08 via MCP migration `tasks_claude_assistant_columns`.
--
-- claude_status: null (never sent) | 'working' | 'ready' | 'failed'.
-- claude_result holds the deliverable (research, draft, or plan) written
-- by /api/claude-task; the UI treats a 'working' row older than 10 minutes
-- as failed so a dead serverless run can be resent.

alter table public.tasks add column if not exists claude_status text;
alter table public.tasks add column if not exists claude_result text;
alter table public.tasks add column if not exists claude_requested_at timestamptz;
alter table public.tasks add column if not exists claude_completed_at timestamptz;
