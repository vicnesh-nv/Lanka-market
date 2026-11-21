"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { docTypeSchema } from "@/lib/validation/verification";

type Result = { ok: boolean; error?: string };
export type PhoneState = { ok?: boolean; error?: string } | null;

function friendly(m: string) {
  if (m.includes("invalid_phone")) return "Enter a Sri Lankan mobile number, like 0771234567.";
  if (m.includes("already_verified")) return "This is already verified.";
  if (m.includes("request_already_open")) return "You already have an open request.";
  if (m.includes("level_1_required")) return "Verify your email and phone number first.";
  if (m.includes("documents_required")) return "Add the front of your document and a selfie.";
  if (m.includes("rate_limit_exceeded")) return "Too many attempts today. Please try again tomorrow.";
  if (m.includes("account_restricted")) return "Your account is restricted.";
  return "Something went wrong. Please try again.";
}

export async function requestPhoneVerification(_prev: PhoneState, formData: FormData): Promise<PhoneState> {
  const phone = String(formData.get("phone") ?? "");
  if (phone.length > 20) return { error: "That number looks too long." };
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Log in again." };

  const { error } = await supabase.rpc("request_phone_verification", { p_phone: phone });
  if (error) return { error: friendly(error.message) };
  revalidatePath("/verification");
  return { ok: true };
}

export async function startIdentityRequest(docType: string): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  const parsed = docTypeSchema.safeParse(docType);
  if (!parsed.success) return { ok: false, error: "Choose a document type." };
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("start_identity_request", { p_doc_type: parsed.data });
  if (error || !data) return { ok: false, error: friendly(error?.message ?? "") };
  return { ok: true, id: data as string };
}

export async function submitIdentityRequest(id: string, front: string, back: string | null, selfie: string): Promise<Result> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("submit_identity_request", { p_request: id, p_front: front, p_back: back, p_selfie: selfie });
  if (error) return { ok: false, error: friendly(error.message) };
  revalidatePath("/verification");
  return { ok: true };
}

export async function cancelVerification(requestId: string): Promise<Result> {
  if (!/^[0-9a-f-]{36}$/i.test(requestId)) return { ok: false, error: "Invalid request." };
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("cancel_verification_request", { p_request: requestId });
  if (error) return { ok: false, error: "Couldn't cancel this request." };
  const paths = ((data as { paths?: string[] } | null)?.paths ?? []);
  if (paths.length) await supabase.storage.from("verification-docs").remove(paths); // delete the photos right away
  revalidatePath("/verification");
  return { ok: true };
}
