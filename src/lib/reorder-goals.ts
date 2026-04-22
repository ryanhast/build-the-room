import type { SupabaseClient } from "@supabase/supabase-js";

export async function persistGoalOrder(
  supabase: SupabaseClient,
  orderedIds: string[]
): Promise<void> {
  await Promise.all(
    orderedIds.map((id, index) =>
      supabase.from("goals").update({ sort_order: index }).eq("id", id)
    )
  );
}

export async function persistTaskOrder(
  supabase: SupabaseClient,
  orderedIds: string[]
): Promise<void> {
  await Promise.all(
    orderedIds.map((id, index) =>
      supabase.from("tasks").update({ sort_order: index }).eq("id", id)
    )
  );
}
