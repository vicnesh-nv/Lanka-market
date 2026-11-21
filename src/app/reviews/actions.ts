"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { reportReviewSchema, reviewSchema } from "@/lib/validation/reviews";
import type { FormState } from "@/app/auth/actions";

function friendly(m: string) {
  if (m.includes("already_reviewed")) return "This purchase has already been reviewed.";
  if (m.includes("review_window_closed")) return "The 60-day window for reviewing this purchase has closed.";
  if (m.includes("transaction_not_active")) return "This sale can no longer be reviewed.";
  if (m.includes("not_found")) return "We couldn't find this purchase.";
  if (m.includes("account_restricted")) return "Your account is restricted.";
  return "Something went wrong. Please try again.";
}

export async function submitReview(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = reviewSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: z.flattenError(parsed.error).fieldErrors };

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Your session has expired. Log in again." };

  const { error } = await supabase.rpc("submit_review", {
    p_transaction: parsed.data.transaction_id, p_rating: parsed.data.rating, p_body: parsed.data.body || null,
  });
  if (error) return { error: friendly(error.message) };

  const { data: t } = await supabase.from("transactions").select("seller_id").eq("id", parsed.data.transaction_id).maybeSingle();
  revalidatePath("/purchases");
  redirect(t ? `/sellers/${t.seller_id}#reviews` : "/purchases");
}

export async function declineTransaction(transactionId: string): Promise<{ ok: boolean; error?: string }> {
  if (!/^[0-9a-f-]{36}$/i.test(transactionId)) return { ok: false, error: "Invalid request." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("decline_transaction", { p_transaction: transactionId });
  if (error) return { ok: false, error: friendly(error.message) };
  revalidatePath("/purchases");
  return { ok: true };
}

export async function reportReview(input: unknown): Promise<{ ok: boolean; error?: string }> {
  const parsed = reportReviewSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the form." };

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Log in to report a review." };

  const { error } = await supabase.from("review_reports").insert({
    review_id: parsed.data.review_id, reporter_id: user.id, reason: parsed.data.reason, details: parsed.data.details || null,
  });
  if (error?.code === "23505") return { ok: false, error: "You've already reported this review." };
  if (error?.message.includes("rate_limit_exceeded")) return { ok: false, error: "You've sent a lot of reports today. Please try again tomorrow." };
  if (error) return { ok: false, error: "Couldn't send your report. You can't report your own review." };
  return { ok: true };
}
