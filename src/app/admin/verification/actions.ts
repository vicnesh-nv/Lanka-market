"use server";

import { revalidatePath } from "next/cache";
import { getAdmin } from "@/lib/admin";

type Result = { ok: boolean; error?: string };
const DENIED: Result = { ok: false, error: "Not allowed." };

async function decide(requestId: string, decision: "approve" | "reject", reason: string | null): Promise<Result> {
  const admin = await getAdmin();
  if (!admin) return DENIED;
  const { data, error } = await admin.supabase.rpc("admin_review_verification", { p_request: requestId, p_decision: decision, p_reason: reason });
  if (error) {
    if (error.message.includes("phone_in_use")) return { ok: false, error: "That phone number already verifies a different account." };
    if (error.message.includes("not_pending")) return { ok: false, error: "This request was already reviewed." };
    return { ok: false, error: "Couldn't save the decision." };
  }
  // Delete the identity photos straight away: only the decision is kept.
  const paths = ((data as { paths?: string[] } | null)?.paths ?? []);
  if (paths.length) {
    const rm = await admin.supabase.storage.from("verification-docs").remove(paths);
    if (rm.error) return { ok: false, error: "Decision saved, but the photos weren't deleted. Delete them in Supabase Storage > verification-docs." };
  }
  revalidatePath("/admin/verification");
  return { ok: true };
}

export async function approveVerification(requestId: string) { return decide(requestId, "approve", null); }
export async function rejectVerification(requestId: string, reason: string) {
  if (reason.length > 300) return { ok: false, error: "Keep the reason under 300 characters." };
  return decide(requestId, "reject", reason.trim() || null);
}

export async function revokeVerification(userId: string, kind: "phone" | "identity"): Promise<Result> {
  const admin = await getAdmin();
  if (!admin) return DENIED;
  const { error } = await admin.supabase.rpc("admin_revoke_verification", { p_user: userId, p_kind: kind });
  return error ? { ok: false, error: "Couldn't revoke this verification." } : { ok: true };
}

export async function recalculateLevels(): Promise<Result> {
  const admin = await getAdmin();
  if (!admin) return DENIED;
  const { error } = await admin.supabase.rpc("admin_recalculate_levels");
  return error ? { ok: false, error: "Couldn't recalculate levels." } : { ok: true };
}
