"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { listingSchema } from "@/lib/validation/listing";

export type SaveResult =
  | { ok: true; id: string }
  | { ok: false; error?: string; fieldErrors?: Record<string, string[] | undefined> };

export async function saveListing(input: unknown, listingId?: string): Promise<SaveResult> {
  const parsed = listingSchema.safeParse(input);
  if (!parsed.success) return { ok: false, fieldErrors: z.flattenError(parsed.error).fieldErrors };
  const v = parsed.data;

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "errors.sessionExpired" };

  // Category must be an active top-level category; subcategory must belong to it.
  const ids = [v.category_id, ...(v.subcategory_id ? [v.subcategory_id] : [])];
  const { data: cats } = await supabase.from("categories").select("id, parent_id, is_active").in("id", ids);
  const cat = cats?.find((c) => c.id === v.category_id);
  const sub = cats?.find((c) => c.id === v.subcategory_id);
  if (!cat || cat.parent_id !== null || !cat.is_active) return { ok: false, fieldErrors: { category_id: ["errors.invalidCategory"] } };
  if (v.subcategory_id && (!sub || sub.parent_id !== v.category_id))
    return { ok: false, fieldErrors: { subcategory_id: ["errors.subMismatch"] } };

  const query = listingId
    ? supabase.from("listings").update(v).eq("id", listingId).eq("seller_id", user.id)
    : supabase.from("listings").insert({ ...v, seller_id: user.id });
  const { data, error } = await query.select("id").single();
  if (error?.message.includes("rate_limit_exceeded")) {
    return { ok: false, error: "errors.listingLimit" };
  }
  if (error || !data) {
    return { ok: false, error: listingId ? "errors.saveFailed" : "errors.createFailed" };
  }

  revalidatePath("/dashboard");
  revalidatePath("/");
  return { ok: true, id: data.id };
}

export async function setListingStatus(id: string, status: "active" | "sold"): Promise<{ ok: boolean; error?: string }> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "errors.loginAgain" };

  const { data, error } = await supabase.from("listings").update({ status }).eq("id", id).eq("seller_id", user.id).select("id");
  if (error?.message.includes("sold_item_reviewed")) return { ok: false, error: "errors.cantRelist" };
  if (error || !data?.length) return { ok: false, error: "errors.updateFailed" };

  revalidatePath("/dashboard");
  revalidatePath("/");
  return { ok: true };
}

export async function deleteListing(id: string): Promise<{ ok: boolean; error?: string }> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "errors.loginAgain" };

  const { data: listing } = await supabase
    .from("listings").select("id, listing_images(storage_path)").eq("id", id).eq("seller_id", user.id).single();
  if (!listing) return { ok: false, error: "errors.listingNotFound" };

  const paths = (listing.listing_images ?? []).map((i: { storage_path: string }) => i.storage_path);
  if (paths.length) await supabase.storage.from("listing-images").remove(paths);

  const { error } = await supabase.from("listings").delete().eq("id", id).eq("seller_id", user.id);
  if (error) return { ok: false, error: "errors.deleteFailed" };

  revalidatePath("/dashboard");
  revalidatePath("/");
  return { ok: true };
}
