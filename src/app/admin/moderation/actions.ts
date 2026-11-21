"use server";

import { getAdmin } from "@/lib/admin";
import { setUserSuspended } from "@/app/admin/actions";

type Result = { ok: boolean; error?: string };
const DENIED: Result = { ok: false, error: "Not allowed." };
const stamp = (adminId: string) => ({ reviewed_by: adminId, reviewed_at: new Date().toISOString() });

export async function approveListing(listingId: string): Promise<Result> {
  const admin = await getAdmin();
  if (!admin) return DENIED;
  const { error } = await admin.supabase.rpc("admin_review_listing", { p_listing: listingId, p_decision: "approve", p_note: null });
  if (error) {
    console.error("admin_review_listing failed:", error);
    return { ok: false, error: error.message.includes("not_pending") ? "This listing was already reviewed." : `Error: ${error.message}` };
  }
  return { ok: true };
}


export async function rejectListing(listingId: string, note: string): Promise<Result> {
  const admin = await getAdmin();
  if (!admin) return DENIED;
  if (note.length > 300) return { ok: false, error: "Keep the reason under 300 characters." };
  const { error } = await admin.supabase.rpc("admin_review_listing", { p_listing: listingId, p_decision: "reject", p_note: note.trim() || null });
  return error ? { ok: false, error: error.message.includes("not_pending") ? "This listing was already reviewed." : "Couldn't reject this listing." } : { ok: true };
}

export async function resolveFlag(flagId: string, outcome: "no_action" | "actioned"): Promise<Result> {
  const admin = await getAdmin();
  if (!admin) return DENIED;
  const { error } = await admin.supabase.from("flags").update({ status: outcome, ...stamp(admin.user.id) }).eq("id", flagId).eq("status", "open");
  return error ? { ok: false, error: "Couldn't update this signal." } : { ok: true };
}

export async function removeListingFromFlag(flagId: string, listingId: string): Promise<Result> {
  const admin = await getAdmin();
  if (!admin) return DENIED;
  const rm = await admin.supabase.from("listings").update({ status: "removed" }).eq("id", listingId);
  if (rm.error) return { ok: false, error: "Couldn't remove the listing." };
  await admin.supabase.from("flags").update({ status: "actioned", ...stamp(admin.user.id) }).eq("id", flagId).eq("status", "open");
  return { ok: true };
}

export async function suspendFromFlag(flagId: string, userId: string): Promise<Result> {
  const admin = await getAdmin();
  if (!admin) return DENIED;
  const res = await setUserSuspended(userId, true); // same guards as the Users page (not yourself, not an admin)
  if (!res.ok) return res;
  await admin.supabase.from("flags").update({ status: "actioned", ...stamp(admin.user.id) }).eq("id", flagId).eq("status", "open");
  return { ok: true };
}

export async function resolveUserReport(reportId: string, outcome: "reviewed" | "dismissed" | "suspend"): Promise<Result> {
  const admin = await getAdmin();
  if (!admin) return DENIED;
  if (outcome === "suspend") {
    const { data: r } = await admin.supabase.from("user_reports").select("reported_id").eq("id", reportId).single();
    if (!r) return { ok: false, error: "Report not found." };
    const res = await setUserSuspended(r.reported_id, true);
    if (!res.ok) return res;
    const { error } = await admin.supabase.from("user_reports").update({ status: "action_taken" }).eq("id", reportId);
    return error ? { ok: false, error: "User suspended, but the report wasn't updated." } : { ok: true };
  }
  const { error } = await admin.supabase.from("user_reports").update({ status: outcome }).eq("id", reportId);
  return error ? { ok: false, error: "Couldn't update this report." } : { ok: true };
}
