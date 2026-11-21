"use client";

import { useActionState } from "react";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import { SubmitButton } from "@/components/auth/AuthUI";
import ActionButton from "@/components/admin/ActionButton";
import { cancelVerification, requestPhoneVerification, type PhoneState } from "@/app/verification/actions";

type Pending = { id: string; phone: string; code: string };

export default function PhoneVerifyCard({ verified, pending, rejectedReason, supportContact }: { verified: boolean; pending: Pending | null; rejectedReason: string | null; supportContact: string }) {
  const [state, action] = useActionState<PhoneState, FormData>(requestPhoneVerification, null);

  if (verified) return <p className="flex items-center gap-2 text-sm text-[var(--tea-dark)]"><CheckCircle2 className="h-4 w-4" aria-hidden />Your phone number is verified.</p>;

  if (pending) {
    return (
      <div className="space-y-3">
        <p className="text-sm text-slate-700">We&apos;re checking <strong>{pending.phone}</strong>. To prove it&apos;s yours, send this code <strong>from that number</strong>{supportContact ? <> to <strong>{supportContact}</strong></> : <> when a moderator contacts you</>}:</p>
        <p className="font-display w-fit rounded-xl bg-slate-100 px-5 py-3 text-3xl font-bold tracking-[0.3em]" aria-label={`Verification code ${pending.code.split("").join(" ")}`}>{pending.code}</p>
        <p className="text-xs text-slate-500">We approve it as soon as we receive the code from that number. Never share this code with anyone else.</p>
        <ActionButton label="Cancel request" action={() => cancelVerification(pending.id)} confirmText="Cancel this request?" />
      </div>
    );
  }

  return (
    <form action={action} className="space-y-3" noValidate>
      {rejectedReason && <p className="flex gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-[var(--danger)]"><AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />Your last request wasn&apos;t approved: {rejectedReason}</p>}
      {state?.error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-[var(--danger)]">{state.error}</p>}
      <div>
        <label htmlFor="v-phone" className="mb-1 block text-sm font-medium">Mobile number</label>
        <input id="v-phone" name="phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="0771234567" required
          className="h-11 w-full max-w-xs rounded-lg border border-[var(--line)] bg-white px-3.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[color:var(--tea)]" />
        <p className="mt-1 text-sm text-slate-500">Never shown publicly. Only our moderators can see it.</p>
      </div>
      <div className="max-w-52"><SubmitButton>Start phone verification</SubmitButton></div>
    </form>
  );
}
