"use server";

import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const prefsSchema = z.object({
  messages: z.boolean(), reviews: z.boolean(), listings: z.boolean(),
  verification: z.boolean(), favorites: z.boolean(), announcements: z.boolean(),
});

export async function savePushPreferences(input: unknown): Promise<{ ok: boolean; error?: string }> {
  const parsed = prefsSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Invalid settings." };
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Log in again." };
  const { error } = await supabase.from("push_preferences").upsert({ user_id: user.id, ...parsed.data, updated_at: new Date().toISOString() }, { onConflict: "user_id" });
  return error ? { ok: false, error: "Couldn't save your settings." } : { ok: true };
}

export async function sendTestNotification(): Promise<{ ok: boolean; error?: string }> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("send_test_notification");
  if (error) return { ok: false, error: error.message.includes("rate_limit") ? "That's enough tests for now. Try again in an hour." : "Couldn't send the test." };
  return { ok: true };
}
