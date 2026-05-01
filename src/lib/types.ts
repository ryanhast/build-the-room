// Card module types that can be enabled per goal
export type CardModule =
  | "daily_proof"
  | "tasks"
  | "fear_log"
  | "networking"
  | "jobs"
  | "events"
  | "milestones"
  | "review";

// Per-card settings stored as JSON on goals.card_settings
export interface CardSettings {
  [cardId: string]: Record<string, unknown>;
}

export interface Goal {
  id: string;
  user_id: string;
  title: string;
  short_name: string | null;
  measurement: string | null;
  deadline: string | null;
  color: string;
  sort_order: number;
  active: boolean;
  enabled_cards: CardModule[];
  card_settings?: CardSettings;
  pinned_to_home?: boolean;
  created_at: string;
  archived_at: string | null;
}

// Custom card field types
export type CardFieldType =
  | "text"
  | "textarea"
  | "number"
  | "date"
  | "datetime"
  | "checkbox"
  | "rating"
  | "url"
  | "select";

export interface CardField {
  key: string;
  label: string;
  type: CardFieldType;
  required?: boolean;
  options?: string[]; // for select
  placeholder?: string;
}

export type SummaryMode = "count" | "count_this_week" | "sum" | "latest" | "streak";

export interface CustomCard {
  id: string;
  user_id: string;
  goal_id: string;
  name: string;
  color: string;
  summary_mode: SummaryMode;
  summary_field: string | null;
  summary_label: string | null;
  fields: CardField[];
  sort_order: number;
  created_at: string;
}

export interface CustomCardEntry {
  id: string;
  custom_card_id: string;
  user_id: string;
  goal_id: string | null;
  values: Record<string, unknown>;
  entry_date: string;
  created_at: string;
}

export type MomentType = "in_person" | "call" | "email" | "text" | "dm" | "event" | "other";

export interface NetworkingMoment {
  id: string;
  user_id: string;
  goal_id: string | null;
  contact_id: string | null;
  person_name: string;
  moment_type: MomentType;
  planned_date: string | null;
  completed: boolean;
  completed_date: string | null;
  note: string | null;
  next_action: string | null;
  next_action_date: string | null;
  week_year: number;
  year: number;
  created_at: string;
}

export interface DailyProof {
  id: string;
  user_id: string;
  goal_id: string | null;
  text: string;
  entry_date: string;
  week_year: number;
  month: number;
  quarter: number;
  year: number;
  created_at: string;
}

export interface FearEntry {
  id: string;
  user_id: string;
  goal_id: string | null;
  text: string;
  entry_date: string;
  survived: boolean;
  survived_at: string | null;
  survived_note: string | null;
  week_year: number;
  month: number;
  quarter: number;
  year: number;
  created_at: string;
}

export interface WeeklyReview {
  id: string;
  user_id: string;
  goal_id: string | null;
  bet_id: string | null;
  week_year: number;
  week_start: string;
  year: number;
  what_moved: string | null;
  what_avoided: string | null;
  honest_reason: string | null;
  whats_next: string | null;
  energy_level: number | null;
  confidence_level: number | null;
  connection_level: number | null;
  created_at: string;
}

export interface FollowUp {
  id: string;
  user_id: string;
  goal_id: string | null;
  description: string;
  person_name: string | null;
  due_date: string | null;
  completed: boolean;
  completed_at: string | null;
  created_at: string;
}

export type JobStatus =
  | "not_started"
  | "applied"
  | "interviewing"
  | "offer"
  | "rejected"
  | "withdrawn";

export interface Job {
  id: string;
  user_id: string;
  goal_id: string | null;
  company: string;
  role_title: string | null;
  status: JobStatus;
  applied_date: string | null;
  rejected_date: string | null;
  withdrawn_date: string | null;
  interview_dates: string[] | null;
  notes: string | null;
  url: string | null;
  created_at: string;
}

export interface Event {
  id: string;
  user_id: string;
  goal_id: string | null;
  name: string;
  event_date: string | null;
  attendance: number | null;
  organic_percentage: number | null;
  notes: string | null;
  created_at: string;
}

export type MilestoneStatus = "not_started" | "in_progress" | "blocked" | "completed";

export interface Milestone {
  id: string;
  user_id: string;
  goal_id: string | null;
  name: string;
  target_date: string | null;
  actual_date: string | null;
  status: MilestoneStatus;
  blocked_note: string | null;
  completed: boolean;
  sort_order: number;
  notes: string | null;
  created_at: string;
}

export interface Task {
  id: string;
  user_id: string;
  goal_id: string | null;
  text: string;
  notes: string | null;
  completed: boolean;
  completed_at: string | null;
  sort_order: number;
  scheduled_at: string | null;
  all_day: boolean;
  google_event_id: string | null;
  google_calendar_id: string | null;
  created_at: string;
}

export type ReminderFrequency = "2_weeks" | "monthly" | "quarterly";

export interface Contact {
  id: string;
  user_id: string;
  goal_id: string | null;
  name: string;
  context_note: string | null;
  goal_category: string | null;
  reminder_frequency: ReminderFrequency;
  next_reach_out: string | null;
  created_at: string;
}

export interface ContactInteraction {
  id: string;
  contact_id: string;
  user_id: string;
  interaction_date: string;
  note: string | null;
  created_at: string;
}

export interface Report {
  id: string;
  user_id: string;
  report_type: string;
  period_label: string;
  content: Record<string, unknown>;
  ai_synthesis: string | null;
  created_at: string;
}

// Legacy type aliases
export type GoalContext = Goal;
export type GoalContextSlug = string;
export type NetworkingType = "call" | "coffee" | "meeting";
export interface NetworkingEvent {
  id: string;
  user_id: string;
  person_name: string;
  type: NetworkingType;
  date: string;
  notes: string | null;
  job_id: string | null;
  created_at: string;
}
export interface DonkeyEvent {
  id: string;
  user_id: string;
  goal_id: string;
  name: string;
  event_date: string;
  attendance: number | null;
  organic_pct: number | null;
  notes: string | null;
  created_at: string;
}
export interface JobPosting {
  id: string;
  user_id: string;
  goal_id: string;
  company: string;
  role: string;
  url: string | null;
  status: string;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

// Legacy types kept for backwards compat with existing tables
export interface NorthStar {
  id: string;
  user_id: string;
  text: string;
  sort_order: number;
  active: boolean;
  created_at: string;
  archived_at: string | null;
}

export interface Bet {
  id: string;
  user_id: string;
  text: string;
  start_date: string;
  end_date: string;
  outcome: string | null;
  outcome_rating: number | null;
  active: boolean;
  created_at: string;
}

export interface WeeklyBuild {
  id: string;
  user_id: string;
  bet_id: string | null;
  text: string;
  completed: boolean;
  completed_at: string | null;
  week_year: number;
  week_start: string;
  year: number;
  created_at: string;
}
