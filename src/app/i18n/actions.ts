"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { LOCALE_COOKIE, isLocale } from "@/lib/i18n/config";
import { createClient } from "@/lib/supabase/server";

export async function setLocale(value: string) {
  if (!isLocale(value)) return;
  (await cookies()).set(LOCALE_COOKIE, value, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });

  // Remember it on the account too (used later for notifications and emails). Fine if the column doesn't exist yet.
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (user) await supabase.from("profiles").update({ locale: value }).eq("id", user.id);

  revalidatePath("/", "layout");
}
