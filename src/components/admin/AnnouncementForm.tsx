"use client";

import { useActionState } from "react";
import { FormMessage, SubmitButton } from "@/components/auth/AuthUI";
import { sendAnnouncement } from "@/app/admin/announcements/actions";
import type { FormState } from "@/app/auth/actions";

const field = "w-full rounded-lg border border-[var(--line)] bg-white px-3.5 text-[15px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[color:var(--tea)] aria-[invalid=true]:border-[var(--danger)]";

export default function AnnouncementForm() {
  const [state, action] = useActionState<FormState, FormData>(sendAnnouncement, null);
  const fe = state?.fieldErrors;
  const err = (k: string) => fe?.[k]?.[0] && <p className="mt-1 text-sm text-[var(--danger)]">{fe[k]![0]}</p>;
  return (
    <form action={action} noValidate className="max-w-xl space-y-4 rounded-xl border border-[var(--line)] bg-white p-5">
      <FormMessage state={state} />
      <div>
        <label htmlFor="a-title" className="mb-1 block text-sm font-medium">Title</label>
        <input id="a-title" name="title" maxLength={120} aria-invalid={!!fe?.title} className={`${field} h-11`} />{err("title")}
      </div>
      <div>
        <label htmlFor="a-body" className="mb-1 block text-sm font-medium">Message (optional)</label>
        <textarea id="a-body" name="body" rows={4} maxLength={500} aria-invalid={!!fe?.body} className={`${field} py-2.5`} />{err("body")}
      </div>
      <div>
        <label htmlFor="a-link" className="mb-1 block text-sm font-medium">Link (optional)</label>
        <input id="a-link" name="link" placeholder="/browse" aria-invalid={!!fe?.link} className={`${field} h-11`} />{err("link")}
        <p className="mt-1 text-sm text-slate-500">A page on this site, for example /browse.</p>
      </div>
      <div>
        <label className="flex items-start gap-2 text-sm">
          <input type="checkbox" name="confirm" className="mt-0.5 h-4 w-4 accent-[var(--tea)]" />
          I understand this is sent to every active user and can&apos;t be unsent.
        </label>{err("confirm")}
      </div>
      <div className="max-w-40"><SubmitButton>Send to everyone</SubmitButton></div>
    </form>
  );
}
