"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

function friendly(m: string) {
  if (m.includes("listing_not_active")) return "Only active listings can be promoted.";
  if (m.includes("package_unavailable")) return "That package isn't available any more. Refresh and choose another.";
  if (m.includes("request_already_open")) return "This listing already has a request waiting for payment. Pay it, or cancel it first.";
  if (m.includes("rate_limit_exceeded")) return "Too many requests today. Please try again tomorrow.";
  if (m.includes("account_restricted")) return "Your account is restricted.";
  return "Something went wrong. Please try again.";
}

export async function requestPromotion(listingId: string, packageId: number): Promise<{ ok: boolean; error?: string }> {
  if (!/^[0-9a-f-]{36}$/i.test(listingId) || !Number.isInteger(packageId)) return { ok: false, error: "Invalid request." };
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Log in again." };
  const { error } = await supabase.rpc("request_promotion", { p_listing: listingId, p_package: packageId });
  if (error) return { ok: false, error: friendly(error.message) };
  revalidatePath("/dashboard/promotions");
  return { ok: true };
}

export async function cancelPromotionRequest(promotionId: string): Promise<{ ok: boolean; error?: string }> {
  if (!/^[0-9a-f-]{36}$/i.test(promotionId)) return { ok: false, error: "Invalid request." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("cancel_promotion_request", { p_promotion: promotionId });
  if (error) return { ok: false, error: "Couldn't cancel this request." };
  revalidatePath("/dashboard/promotions");
  return { ok: true };
}
