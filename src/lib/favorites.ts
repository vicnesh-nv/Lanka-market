import { cache } from "react";
import { createClient } from "@/lib/supabase/server";

// Runs at most once per page request, no matter how many cards ask for it.
export const getViewerFavorites = cache(async () => {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { userId: null as string | null, ids: new Set<string>() };
  const { data } = await supabase.from("favorites").select("listing_id").eq("user_id", user.id);
  return { userId: user.id as string | null, ids: new Set((data ?? []).map((r) => r.listing_id as string)) };
});
