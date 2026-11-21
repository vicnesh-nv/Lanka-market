"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function setFavorite(listingId: string, favorite: boolean): Promise<{ ok: boolean; error?: string }> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Log in to save listings." };

  if (favorite) {
    const { error } = await supabase.from("favorites").insert({ user_id: user.id, listing_id: listingId });
    if (error?.message.includes("rate_limit_exceeded")) return { ok: false, error: "Slow down a little and try again in a bit." };
    if (error && error.code !== "23505") return { ok: false, error: "Couldn't save this listing." }; // 23505 = already saved
  } else {
    const { error } = await supabase.from("favorites").delete().eq("user_id", user.id).eq("listing_id", listingId);
    if (error) return { ok: false, error: "Couldn't remove this listing." };
  }
  revalidatePath("/favorites");
  return { ok: true };
}
