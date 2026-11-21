"use client";

import { useActionState, useState } from "react";
import { Star } from "lucide-react";
import { FormMessage, SubmitButton } from "@/components/auth/AuthUI";
import { submitReview } from "@/app/reviews/actions";
import type { FormState } from "@/app/auth/actions";

const LABELS = ["", "Poor", "Fair", "Good", "Very good", "Excellent"];

export default function ReviewForm({ transactionId }: { transactionId: string }) {
  const [state, action] = useActionState<FormState, FormData>(submitReview, null);
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const shown = hover || rating;
  const fe = state?.fieldErrors;

  return (
    <form action={action} noValidate className="space-y-5">
      <input type="hidden" name="transaction_id" value={transactionId} />
      <FormMessage state={state} />
      <fieldset>
        <legend className="mb-2 text-sm font-medium">Your rating</legend>
        <div className="flex items-center gap-1" onMouseLeave={() => setHover(0)}>
          {[1, 2, 3, 4, 5].map((n) => (
            <label key={n} onMouseEnter={() => setHover(n)} className="cursor-pointer rounded-md p-0.5 has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-[color:var(--tea)]">
              <input type="radio" name="rating" value={n} checked={rating === n} onChange={() => setRating(n)} className="sr-only" aria-label={`${n} star${n > 1 ? "s" : ""}: ${LABELS[n]}`} />
              <Star className={`h-9 w-9 ${n <= shown ? "fill-[var(--saffron)] text-[var(--saffron)]" : "text-slate-300"}`} aria-hidden />
            </label>
          ))}
          <span className="ml-2 text-sm text-slate-600" aria-live="polite">{LABELS[shown]}</span>
        </div>
        {fe?.rating && <p className="mt-1.5 text-sm text-[var(--danger)]">{fe.rating[0]}</p>}
      </fieldset>
      <div>
        <label htmlFor="rv-body" className="mb-1 block text-sm font-medium">Your review (optional)</label>
        <textarea id="rv-body" name="body" rows={5} maxLength={1000} placeholder="Was the item as described? Was the seller easy to deal with?"
          className="w-full rounded-lg border border-[var(--line)] bg-white px-3.5 py-2.5 text-[15px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[color:var(--tea)]" />
        {fe?.body && <p className="mt-1 text-sm text-[var(--danger)]">{fe.body[0]}</p>}
        <p className="mt-1 text-sm text-slate-500">Reviews are public and show your name. Don&apos;t include phone numbers or addresses.</p>
      </div>
      <div className="max-w-44"><SubmitButton>Post review</SubmitButton></div>
    </form>
  );
}
