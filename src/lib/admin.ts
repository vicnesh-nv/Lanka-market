import { cache } from "react";
import { createClient } from "@/lib/supabase/server";

// Returns the Supabase client + user ONLY if the caller is a real, unsuspended admin.
// Everything in the admin area (pages AND actions) goes through this. The database
// repeats the same check with is_admin() in its row-level security rules.
export const getAdmin = cache(async () => {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: p } = await supabase.from("profiles").select("roles, is_suspended").eq("id", user.id).single();
  if (!p || p.is_suspended || !(p.roles as string[] | null)?.includes("admin")) return null;
  return { supabase, user };
});

export const one = <T,>(v: T | T[] | null | undefined): T | null => (Array.isArray(v) ? v[0] ?? null : v ?? null);
export const shortDate = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
