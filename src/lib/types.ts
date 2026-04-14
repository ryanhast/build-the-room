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

export interface DailyProof {
  id: string;
  user_id: string;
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

export interface Report {
  id: string;
  user_id: string;
  report_type: string;
  period_label: string;
  content: Record<string, unknown>;
  ai_synthesis: string | null;
  created_at: string;
}

// --- v2: Goal Contexts & New Features ---

export type GoalContextSlug = "career" | "donkey" | "casa-brulosa";

export interface GoalContext {
  id: string;
  user_id: string;
  slug: GoalContextSlug;
  name: string;
  north_star_text: string;
  bet_text: string;
  bet_end_date: string;
  sort_order: number;
  created_at: string;
}

export type JobStatus = "not_started" | "in_progress" | "pending" | "closed";

export interface JobPosting {
  id: string;
  user_id: string;
  goal_id: string;
  company: string;
  role: string;
  url: string | null;
  status: JobStatus;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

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

export interface FollowUp {
  id: string;
  user_id: string;
  person_name: string;
  context: string | null;
  job_id: string | null;
  contacted: boolean;
  contacted_at: string | null;
  created_at: string;
}

export interface JobContact {
  id: string;
  user_id: string;
  job_id: string;
  name: string;
  relationship: string;
  email: string | null;
  notes: string | null;
  contacted: boolean;
  created_at: string;
}

// --- v3: Contacts CRM, Events, Milestones ---

export type ReminderFrequency = "2_weeks" | "monthly" | "quarterly";

export interface Contact {
  id: string;
  user_id: string;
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

export interface Milestone {
  id: string;
  user_id: string;
  goal_id: string;
  name: string;
  target_date: string;
  completed: boolean;
  completed_at: string | null;
  sort_order: number;
  created_at: string;
}
