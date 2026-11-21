"use server";

import { createClient } from "@/lib/supabase/server";
import { reportSchema } from "@/lib/validation/report";

export async function reportListing(input: unknown): Promise<{ ok: boolean; error?: string }> {
  const parsed = reportSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the form and try again." };

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Log in to report a listing." };

  const { data: listing } = await supabase.from("listings").select("seller_id").eq("id", parsed.data.listing_id).maybeSingle();
  if (!listing) return { ok: false, error: "This listing no longer exists." };
  if (listing.seller_id === user.id) return { ok: false, error: "You can't report your own listing." };

  const { error } = await supabase.from("reports").insert({
    listing_id: parsed.data.listing_id, reporter_id: user.id, reason: parsed.data.reason, details: parsed.data.details,
  });
  if (error?.code === "23505") return { ok: false, error: "You've already reported this listing. Our team will review it." };
  if (error?.message.includes("rate_limit_exceeded")) return { ok: false, error: "You've sent a lot of reports today. Please try again tomorrow." };
  if (error) return { ok: false, error: "Couldn't send your report. Try again." };
  return { ok: true };
}
