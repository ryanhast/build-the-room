import type { SupabaseClient } from "@supabase/supabase-js";

/** Persist the user's drag order — flat position across the whole list. */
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
