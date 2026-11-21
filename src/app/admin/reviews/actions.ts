"use server";

import { getAdmin } from "@/lib/admin";

type Result = { ok: boolean; error?: string };
const DENIED: Result = { ok: false, error: "Not allowed." };

export async function hideReview(reviewId: string): Promise<Result> {
  const admin = await getAdmin();
  if (!admin) return DENIED;
  const up = await admin.supabase.from("reviews").update({ status: "hidden" }).eq("id", reviewId);
  if (up.error) return { ok: false, error: "Couldn't hide this review." };
  await admin.supabase.from("review_reports").update({ status: "action_taken" }).eq("review_id", reviewId).eq("status", "open");
  return { ok: true };
}

export async function restoreReview(reviewId: string): Promise<Result> {
  const admin = await getAdmin();
  if (!admin) return DENIED;
  const { error } = await admin.supabase.from("reviews").update({ status: "published" }).eq("id", reviewId);
  return error ? { ok: false, error: "Couldn't restore this review." } : { ok: true };
}

export async function dismissReviewReport(reportId: string): Promise<Result> {
  const admin = await getAdmin();
  if (!admin) return DENIED;
  const { error } = await admin.supabase.from("review_reports").update({ status: "dismissed" }).eq("id", reportId);
  return error ? { ok: false, error: "Couldn't update this report." } : { ok: true };
}
