"use server";

import { z } from "zod";
import { getAdmin } from "@/lib/admin";

type Result = { ok: boolean; error?: string };
const DENIED: Result = { ok: false, error: "Not allowed." };

export async function setUserSuspended(userId: string, suspended: boolean): Promise<Result> {
  const admin = await getAdmin();
  if (!admin) return DENIED;
  if (userId === admin.user.id) return { ok: false, error: "You can't suspend your own account." };

  const { data: target } = await admin.supabase.from("profiles").select("roles").eq("id", userId).single();
  if (!target) return { ok: false, error: "User not found." };
  if ((target.roles as string[]).includes("admin")) return { ok: false, error: "Admins can't be suspended here." };

  const { error } = await admin.supabase.from("profiles").update({ is_suspended: suspended }).eq("id", userId);
  return error ? { ok: false, error: "Couldn't update this user." } : { ok: true };
}

export async function setListingRemoved(listingId: string, removed: boolean): Promise<Result> {
  const admin = await getAdmin();
  if (!admin) return DENIED;
  const { data, error } = await admin.supabase
    .from("listings").update({ status: removed ? "removed" : "active" }).eq("id", listingId).select("id");
  return error || !data?.length ? { ok: false, error: "Couldn't update this listing." } : { ok: true };
}

export async function resolveReport(reportId: string, action: "dismissed" | "reviewed" | "remove_listing"): Promise<Result> {
  const admin = await getAdmin();
  if (!admin) return DENIED;

  if (action === "remove_listing") {
    const { data: report } = await admin.supabase.from("reports").select("listing_id").eq("id", reportId).single();
    if (!report) return { ok: false, error: "Report not found." };
    const rm = await admin.supabase.from("listings").update({ status: "removed" }).eq("id", report.listing_id);
    if (rm.error) return { ok: false, error: "Couldn't remove the listing." };
    // Close every open report about this listing.
    const up = await admin.supabase.from("reports").update({ status: "action_taken" }).eq("listing_id", report.listing_id).eq("status", "open");
    return up.error ? { ok: false, error: "Listing removed, but reports weren't updated." } : { ok: true };
  }
  const { error } = await admin.supabase.from("reports").update({ status: action }).eq("id", reportId);
  return error ? { ok: false, error: "Couldn't update this report." } : { ok: true };
}

// ---------- Categories ----------
const categorySchema = z.object({
  name: z.string().trim().min(2, "Name needs at least 2 characters.").max(60, "Name is too long."),
  name_si: z.string().trim().max(60, "Name is too long.").transform((v) => v || null).optional(),
  name_ta: z.string().trim().max(60, "Name is too long.").transform((v) => v || null).optional(),
  sort_order: z.number("Enter a sort number.").int().min(0).max(999),
  parent_id: z.number().int().positive().nullable().optional(),
});

const slugify = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "category";

export async function createCategory(input: unknown): Promise<Result> {
  const admin = await getAdmin();
  if (!admin) return DENIED;
  const parsed = categorySchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the form." };
  const { name, sort_order, parent_id, name_si, name_ta } = parsed.data;

  if (parent_id) {
    const { data: parent } = await admin.supabase.from("categories").select("parent_id").eq("id", parent_id).single();
    if (!parent || parent.parent_id !== null) return { ok: false, error: "Subcategories can only go under a top-level category." };
  }

  const base = slugify(name);
  for (let attempt = 0; attempt < 3; attempt++) {
    const slug = attempt === 0 ? base : `${base}-${Math.random().toString(36).slice(2, 6)}`;
    const { error } = await admin.supabase.from("categories").insert({ name, slug, sort_order, parent_id: parent_id ?? null, name_si: name_si ?? null, name_ta: name_ta ?? null });
    if (!error) return { ok: true };
    if (error.code !== "23505") return { ok: false, error: "Couldn't create the category." };
  }
  return { ok: false, error: "Couldn't generate a unique URL name. Try a different name." };
}

export async function updateCategory(id: number, input: unknown): Promise<Result> {
  const admin = await getAdmin();
  if (!admin) return DENIED;
  const parsed = categorySchema.pick({ name: true, name_si: true, name_ta: true, sort_order: true }).safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the form." };
  const { error } = await admin.supabase.from("categories").update(parsed.data).eq("id", id);
  return error ? { ok: false, error: "Couldn't save changes." } : { ok: true };
}

export async function setCategoryActive(id: number, active: boolean): Promise<Result> {
  const admin = await getAdmin();
  if (!admin) return DENIED;
  const { error } = await admin.supabase.from("categories").update({ is_active: active }).eq("id", id);
  return error ? { ok: false, error: "Couldn't update the category." } : { ok: true };
}

export async function deleteCategory(id: number): Promise<Result> {
  const admin = await getAdmin();
  if (!admin) return DENIED;
  const { error } = await admin.supabase.from("categories").delete().eq("id", id);
  if (error?.code === "23503") return { ok: false, error: "Listings still use this category. Hide it instead." };
  return error ? { ok: false, error: "Couldn't delete the category." } : { ok: true };
}
