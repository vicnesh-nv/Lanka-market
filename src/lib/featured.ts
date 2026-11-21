import { cache } from "react";
import { createClient } from "@/lib/supabase/server";

// Which listings are featured right now. Read from the database view, which only includes
// promotions that are paid and inside their start and end time. Runs once per page request.
export const getFeaturedIds = cache(async () => {
  const supabase = await createClient();
  const { data } = await supabase.from("featured_listings").select("id").limit(1000);
  return new Set((data ?? []).map((r) => r.id as string));
});
