"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

type Result = { ok: boolean; error?: string };
export type BuyerCandidate = { id: string; name: string; avatar: string | null };

function friendly(m: string) {
  if (m.includes("buyer_not_in_conversation")) return "That person hasn't messaged you about this item.";
  if (m.includes("not_active")) return "This listing isn't active any more.";
  if (m.includes("not_found")) return "Listing not found.";
  if (m.includes("account_restricted")) return "Your account is restricted.";
  return "Couldn't mark this listing as sold. Please try again.";
}

// People who exchanged messages with you about this listing. Only they can be named as the buyer.
export async function getBuyerCandidates(listingId: string): Promise<{ candidates: BuyerCandidate[] }> {
  if (!/^[0-9a-f-]{36}$/i.test(listingId)) return { candidates: [] };
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { candidates: [] };

  const { data: convs } = await supabase
    .from("conversations").select("buyer_id").eq("listing_id", listingId).eq("seller_id", user.id).not("last_message_at", "is", null);
  const ids = [...new Set((convs ?? []).map((c) => c.buyer_id as string))];
  if (!ids.length) return { candidates: [] };

  const { data: profiles } = await supabase.from("profiles").select("id, full_name, avatar_url").in("id", ids);
  return { candidates: (profiles ?? []).map((p) => ({ id: p.id, name: p.full_name || "LankaMarket user", avatar: p.avatar_url })) };
}

export async function markListingSold(listingId: string, buyerId: string | null): Promise<Result> {
  if (!/^[0-9a-f-]{36}$/i.test(listingId) || (buyerId !== null && !/^[0-9a-f-]{36}$/i.test(buyerId))) return { ok: false, error: "Invalid request." };
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Log in again." };

  const { error } = await supabase.rpc("mark_listing_sold", { p_listing: listingId, p_buyer: buyerId });
  if (error) return { ok: false, error: friendly(error.message) };
  revalidatePath("/dashboard");
  revalidatePath("/");
  return { ok: true };
}
