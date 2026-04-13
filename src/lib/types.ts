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
