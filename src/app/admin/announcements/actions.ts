"use server";

import { z } from "zod";
import { getAdmin } from "@/lib/admin";
import type { FormState } from "@/app/auth/actions";

const schema = z.object({
  title: z.string().trim().min(3, "Title needs at least 3 characters.").max(120, "Title is too long (120 max)."),
  body: z.string().trim().max(500, "Message is too long (500 max)."),
  link: z.string().trim().refine((v) => v === "" || (v.startsWith("/") && !v.startsWith("//")), "Link must start with / (a page on this site)."),
  confirm: z.literal("on", "Tick the box to confirm."),
});

export async function sendAnnouncement(_prev: FormState, formData: FormData): Promise<FormState> {
  const admin = await getAdmin();
  if (!admin) return { error: "Not allowed." };

  const parsed = schema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: z.flattenError(parsed.error).fieldErrors };

  const { data, error } = await admin.supabase.rpc("admin_send_announcement", {
    p_title: parsed.data.title, p_body: parsed.data.body, p_link: parsed.data.link || null,
  });
  if (error) return { error: "Couldn't send the announcement. Check that you ran upgrade_01_notifications.sql." };
  return { success: `Sent to ${data} user${data === 1 ? "" : "s"}.` };
}
