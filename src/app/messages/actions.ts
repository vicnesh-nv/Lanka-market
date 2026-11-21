"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { reportUserSchema } from "@/lib/validation/messaging";

type Result = { ok: boolean; error?: string };

function friendly(message: string): string {
  if (message.includes("cannot_message_self")) return "This is your own listing.";
  if (message.includes("listing_unavailable")) return "This listing is no longer available.";
  if (message.includes("messaging_unavailable")) return "You can't message this seller.";
  if (message.includes("account_restricted")) return "Your account is restricted.";
  if (message.includes("rate_limit_exceeded")) return "You've started a lot of conversations today. Please try again tomorrow.";
  if (message.includes("already_reported")) return "You've already reported this person. Our team will review it.";
  if (message.includes("cannot_report_self")) return "You can't report yourself.";
  return "Something went wrong. Please try again.";
}

export async function startConversation(_prev: { error?: string } | null, formData: FormData): Promise<{ error?: string } | null> {
  const listingId = String(formData.get("listing_id") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(listingId)) return { error: "Invalid listing." };

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect(`/login?next=/listings/${listingId}`);

  const { data, error } = await supabase.rpc("start_conversation", { p_listing: listingId });
  if (error || !data) return { error: friendly(error?.message ?? "") };
  redirect(`/messages/${data}`);
}

export async function blockUser(userId: string): Promise<Result> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Log in again." };
  if (userId === user.id) return { ok: false, error: "You can't block yourself." };

  const { error } = await supabase.from("user_blocks").insert({ blocker_id: user.id, blocked_id: userId });
  if (error && error.code !== "23505") return { ok: false, error: "Couldn't block this user." };
  revalidatePath("/messages", "layout");
  return { ok: true };
}

export async function unblockUser(userId: string): Promise<Result> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Log in again." };

  const { error } = await supabase.from("user_blocks").delete().eq("blocker_id", user.id).eq("blocked_id", userId);
  if (error) return { ok: false, error: "Couldn't unblock this user." };
  revalidatePath("/messages", "layout");
  return { ok: true };
}

export async function reportUser(input: unknown): Promise<Result> {
  const parsed = reportUserSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the form." };

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Log in again." };

  const { error } = await supabase.rpc("report_user", {
    p_reported: parsed.data.reported_id, p_conversation: parsed.data.conversation_id, p_reason: parsed.data.reason, p_details: parsed.data.details || null,
  });
  return error ? { ok: false, error: friendly(error.message) } : { ok: true };
}
