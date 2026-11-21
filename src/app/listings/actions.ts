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
  if (!user) return { ok: false, error: "Your session has expired. Log in again." };

  // Category must be an active top-level category; subcategory must belong to it.
  const ids = [v.category_id, ...(v.subcategory_id ? [v.subcategory_id] : [])];
  const { data: cats } = await supabase.from("categories").select("id, parent_id, is_active").in("id", ids);
  const cat = cats?.find((c) => c.id === v.category_id);
  const sub = cats?.find((c) => c.id === v.subcategory_id);
  if (!cat || cat.parent_id !== null || !cat.is_active) return { ok: false, fieldErrors: { category_id: ["Choose a valid category."] } };
  if (v.subcategory_id && (!sub || sub.parent_id !== v.category_id))
    return { ok: false, fieldErrors: { subcategory_id: ["That subcategory doesn't belong to the chosen category."] } };

  const query = listingId
    ? supabase.from("listings").update(v).eq("id", listingId).eq("seller_id", user.id)
    : supabase.from("listings").insert({ ...v, seller_id: user.id });
  const { data, error } = await query.select("id").single();
  if (error?.message.includes("rate_limit_exceeded")) {
    return { ok: false, error: "You've reached today's limit for new listings. Please try again tomorrow." };
  }
  if (error || !data) {
    return { ok: false, error: listingId ? "Couldn't save changes. The listing may have been removed." : "Couldn't create the listing. Your account may be restricted." };
  }

  revalidatePath("/dashboard");
  revalidatePath("/");
  return { ok: true, id: data.id };
}

export async function setListingStatus(id: string, status: "active" | "sold"): Promise<{ ok: boolean; error?: string }> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Log in again." };

  const { data, error } = await supabase.from("listings").update({ status }).eq("id", id).eq("seller_id", user.id).select("id");
  if (error?.message.includes("sold_item_reviewed")) return { ok: false, error: "This item already has a buyer review, so it can't be put back on sale. Create a new listing instead." };
  if (error || !data?.length) return { ok: false, error: "Couldn't update this listing." };

  revalidatePath("/dashboard");
  revalidatePath("/");
  return { ok: true };
}

export async function deleteListing(id: string): Promise<{ ok: boolean; error?: string }> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Log in again." };

  const { data: listing } = await supabase
    .from("listings").select("id, listing_images(storage_path)").eq("id", id).eq("seller_id", user.id).single();
  if (!listing) return { ok: false, error: "Listing not found." };

  const paths = (listing.listing_images ?? []).map((i: { storage_path: string }) => i.storage_path);
  if (paths.length) await supabase.storage.from("listing-images").remove(paths);

  const { error } = await supabase.from("listings").delete().eq("id", id).eq("seller_id", user.id);
  if (error) return { ok: false, error: "Couldn't delete this listing." };

  revalidatePath("/dashboard");
  revalidatePath("/");
  return { ok: true };
}
