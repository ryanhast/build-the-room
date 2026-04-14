import type { SupabaseClient } from "@supabase/supabase-js";
import type { GoalContext } from "./types";

const SEED_GOALS = [
  {
    slug: "career",
    name: "Career",
    north_star_text: "Find a job I love and I am excited to do.",
    bet_text:
      "By June 30, I have applied to 15 roles that genuinely excite me, had 5+ conversations with real decision-makers, and built one new portfolio piece that demonstrates the work I want to be doing.",
    bet_end_date: "2026-06-30",
    sort_order: 0,
  },
  {
    slug: "donkey",
    name: "Donkey",
    north_star_text: "Donkey becomes a real neighborhood institution.",
    bet_text:
      "By August 1st, Donkey has hosted 6+ events with average attendance of 25+. At least 40% of attendees at each event are people I did not personally invite. I've received 5+ unsolicited inbound requests (artists wanting to show, collaborators pitching ideas, press inquiries). The Donkey Instagram has a consistent posting cadence (3x/week minimum) and is gaining followers organically.",
    bet_end_date: "2026-08-01",
    sort_order: 1,
  },
  {
    slug: "casa-brulosa",
    name: "Casa Brulosa",
    north_star_text: "Casa Brulosa is finished, listed, and branded.",
    bet_text:
      "By September 1, 2026, Casa Brulosa is listed on Airbnb with professional photography, a complete brand identity (name, visual language, tone), and has received its first booking. The space is fully furnished, designed, and guest-ready.",
    bet_end_date: "2026-09-01",
    sort_order: 2,
  },
];

export async function seedGoalsIfNeeded(
  supabase: SupabaseClient,
  userId: string
): Promise<GoalContext[]> {
  const { data: existing } = await supabase
    .from("goal_contexts")
    .select("*")
    .eq("user_id", userId)
    .order("sort_order");

  if (existing && existing.length > 0) return existing;

  const toInsert = SEED_GOALS.map((g) => ({ ...g, user_id: userId }));
  const { data, error } = await supabase
    .from("goal_contexts")
    .insert(toInsert)
    .select()
    .order("sort_order");

  if (error) {
    console.error("Failed to seed goals:", error);
    return [];
  }

  return data || [];
}
