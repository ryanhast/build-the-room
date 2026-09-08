// A tag is a row in the goals table — the surviving role of what used to be
// full goal entities with their own pages. Tags label and color tasks;
// nothing else reads the goals table anymore. Archived goals (active=false)
// keep their history but don't show as tags.
export interface Tag {
  id: string;
  title: string;
  short_name: string | null;
  color: string;
  sort_order: number;
}

export interface Task {
  id: string;
  user_id: string;
  /** Tag (goals table row) this task carries, or null for untagged. */
  goal_id: string | null;
  text: string;
  notes: string | null;
  completed: boolean;
  completed_at: string | null;
  /** Flat, cross-list position — the user's drag order IS priority. */
  sort_order: number;
  scheduled_at: string | null;
  all_day: boolean;
  google_event_id: string | null;
  google_calendar_id: string | null;
  /** Send-to-Claude state: null (never sent) | working | ready | failed. */
  claude_status: "queued" | "working" | "ready" | "failed" | null;
  /** The deliverable Claude produced — research, a draft, or a plan. */
  claude_result: string | null;
  claude_requested_at: string | null;
  claude_completed_at: string | null;
  created_at: string;
}
