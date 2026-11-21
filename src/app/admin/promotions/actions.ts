"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getAdmin } from "@/lib/admin";

type Result = { ok: boolean; error?: string };
const DENIED: Result = { ok: false, error: "Not allowed." };

const paymentSchema = z.object({
  amount: z.number("Enter the amount received.").min(0, "Amount can't be negative.").max(10_000_000),
  method: z.enum(["bank_transfer", "cash", "mobile_wallet", "card", "other"], "Choose a method."),
  reference: z.string().trim().min(3, "Enter the receipt or transfer reference (at least 3 characters).").max(100),
  notes: z.string().trim().max(500, "Notes are too long."),
});

export async function recordPromotionPayment(promotionId: string, input: unknown): Promise<Result> {
  const admin = await getAdmin();
  if (!admin) return DENIED;
  const parsed = paymentSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the form." };

  const { error } = await admin.supabase.rpc("admin_record_promotion_payment", {
    p_promotion: promotionId, p_amount: parsed.data.amount, p_method: parsed.data.method, p_reference: parsed.data.reference, p_notes: parsed.data.notes || null,
  });
  if (error) {
    if (error.message.includes("amount_too_low")) return { ok: false, error: "The amount is less than the price of this promotion." };
    if (error.message.includes("listing_not_active")) return { ok: false, error: "The listing isn't active any more, so it can't be featured." };
    if (error.message.includes("not_awaiting_payment")) return { ok: false, error: "This request was already handled." };
    return { ok: false, error: "Couldn't record the payment." };
  }
  revalidatePath("/admin/promotions");
  return { ok: true };
}

export async function endPromotion(promotionId: string, reason: string | null = null): Promise<Result> {
  const admin = await getAdmin();
  if (!admin) return DENIED;
  const { error } = await admin.supabase.rpc("admin_end_promotion", { p_promotion: promotionId, p_reason: reason });
  if (error) return { ok: false, error: "Couldn't update this promotion." };
  revalidatePath("/admin/promotions");
  return { ok: true };
}

const packageSchema = z.object({
  id: z.number().int().positive().optional(),
  name: z.string().trim().min(2, "Name needs at least 2 characters.").max(40, "Name is too long."),
  days: z.number("Enter the number of days.").int().min(1, "At least 1 day.").max(365, "At most 365 days."),
  price_lkr: z.number("Enter a price.").min(0, "Price can't be negative.").max(1_000_000, "Price is too high."),
  sort_order: z.number().int().min(0).max(999),
});

export async function savePackage(input: unknown): Promise<Result> {
  const admin = await getAdmin();
  if (!admin) return DENIED;
  const parsed = packageSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the form." };
  const { id, ...fields } = parsed.data;
  const { error } = id
    ? await admin.supabase.from("promotion_packages").update(fields).eq("id", id)
    : await admin.supabase.from("promotion_packages").insert(fields);
  return error ? { ok: false, error: "Couldn't save the package." } : { ok: true };
}

export async function setPackageActive(id: number, active: boolean): Promise<Result> {
  const admin = await getAdmin();
  if (!admin) return DENIED;
  const { error } = await admin.supabase.from("promotion_packages").update({ is_active: active }).eq("id", id);
  return error ? { ok: false, error: "Couldn't update the package." } : { ok: true };
}

const settingsSchema = z.object({
  homepage_slots: z.number("Enter the homepage spots.").int().min(1, "At least 1 homepage spot.").max(24, "At most 24 homepage spots."),
  search_slots: z.number("Enter the search spots.").int().min(0).max(12, "At most 12 search spots."),
  instructions: z.string().trim().max(500, "Payment instructions are too long (500 max)."),
});

export async function savePromotionSettings(input: unknown): Promise<Result> {
  const admin = await getAdmin();
  if (!admin) return DENIED;
  const parsed = settingsSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the form." };
  const now = new Date().toISOString();
  const { error } = await admin.supabase.from("app_settings").upsert([
    { key: "homepage_featured_slots", value: String(parsed.data.homepage_slots), updated_at: now },
    { key: "search_featured_slots", value: String(parsed.data.search_slots), updated_at: now },
    { key: "promotion_payment_instructions", value: parsed.data.instructions, updated_at: now },
  ], { onConflict: "key" });
  return error ? { ok: false, error: "Couldn't save the settings." } : { ok: true };
}
