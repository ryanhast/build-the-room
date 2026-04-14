import type { SupabaseClient } from "@supabase/supabase-js";
import type { Goal } from "./types";

const SEED_GOALS = [
  {
    title: "Find a job I love and I am excited to do.",
    short_name: "Career",
    measurement:
      "By June 30, I have applied to 15 roles that genuinely excite me, had 5+ conversations with real decision-makers, and built one new portfolio piece that demonstrates the work I want to be doing.",
    deadline: "2026-06-30",
    color: "#FFE500",
    sort_order: 0,
    enabled_cards: [
      "daily_proof",
      "fear_log",
      "follow_ups",
      "networking",
      "jobs",
    ],
  },
  {
    title: "Donkey becomes a real neighborhood institution.",
    short_name: "Donkey",
    measurement:
      "By August 1st, Donkey has hosted 6+ events with average attendance of 25+. At least 40% of attendees at each event are people I did not personally invite. I've received 5+ unsolicited inbound requests. The Donkey Instagram has a consistent posting cadence (3x/week minimum) and is gaining followers organically.",
    deadline: "2026-08-01",
    color: "#E85D3A",
    sort_order: 1,
    enabled_cards: ["daily_proof", "fear_log", "networking", "events"],
  },
  {
    title: "Casa Brulosa is finished, listed, and branded.",
    short_name: "Casa Brulosa",
    measurement:
      "By September 1, 2026, Casa Brulosa is listed on Airbnb with professional photography, a complete brand identity (name, visual language, tone), and has received its first booking. The space is fully furnished, designed, and guest-ready.",
    deadline: "2026-09-01",
    color: "#C8C84B",
    sort_order: 2,
    enabled_cards: ["daily_proof", "milestones", "follow_ups"],
  },
];

const CASA_MILESTONES = [
  { name: "Punch list complete", target_date: "2026-05-15", sort_order: 0 },
  { name: "Furnished and styled", target_date: "2026-06-15", sort_order: 1 },
  { name: "Photography shot", target_date: "2026-07-01", sort_order: 2 },
  {
    name: "Brand identity finalized",
    target_date: "2026-07-15",
    sort_order: 3,
  },
  {
    name: "Listings live on platforms",
    target_date: "2026-08-01",
    sort_order: 4,
  },
  {
    name: "First booking confirmed",
    target_date: "2026-09-01",
    sort_order: 5,
  },
];

export async function seedGoalsIfNeeded(
  supabase: SupabaseClient,
  userId: string
): Promise<Goal[]> {
  // Check for any goals (active or not) to avoid reseeding
  const { data: existing } = await supabase
    .from("goals")
    .select("*")
    .eq("user_id", userId)
    .order("sort_order");

  if (existing && existing.length > 0) {
    return existing.filter((g: any) => g.active);
  }

  const toInsert = SEED_GOALS.map((g) => ({ ...g, user_id: userId }));
  const { data, error } = await supabase
    .from("goals")
    .insert(toInsert)
    .select()
    .order("sort_order");

  if (error) {
    console.error("Failed to seed goals:", error);
    return [];
  }

  const goals = data || [];

  // Seed Casa Brulosa milestones
  const casaGoal = goals.find((g: any) =>
    g.title.toLowerCase().includes("casa brulosa")
  );
  if (casaGoal) {
    const milestones = CASA_MILESTONES.map((m) => ({
      ...m,
      user_id: userId,
      goal_id: casaGoal.id,
    }));
    await supabase.from("milestones").insert(milestones);
  }

  return goals;
}
