"use client";

import { useActionState } from "react";
import { SubmitButton, FormMessage } from "@/components/auth/AuthUI";
import { updateProfile } from "@/app/profile/actions";
import type { FormState } from "@/app/auth/actions";

type P = { full_name: string; bio: string | null; district: string | null; city: string | null };
const inputCls =
  "w-full rounded-lg border border-[var(--line)] bg-white px-3.5 text-[15px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[color:var(--tea)] aria-[invalid=true]:border-[var(--danger)]";

function Row({ label, name, error, children }: { label: string; name: string; error?: string[]; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={`p-${name}`} className="block text-sm font-medium">{label}</label>
      {children}
      {error && <p className="text-sm text-[var(--danger)]">{error[0]}</p>}
    </div>
  );
}

export default function ProfileForm({ profile, districts }: { profile: P; districts: string[] }) {
  const [state, action] = useActionState<FormState, FormData>(updateProfile, null);
  const fe = state?.fieldErrors;
  return (
    <form action={action} className="space-y-4" noValidate>
      <FormMessage state={state} />
      <Row label="Full name" name="full_name" error={fe?.full_name}>
        <input id="p-full_name" name="full_name" defaultValue={profile.full_name} required autoComplete="name" aria-invalid={!!fe?.full_name} className={`${inputCls} h-11`} />
      </Row>
      <Row label="About you" name="bio" error={fe?.bio}>
        <textarea id="p-bio" name="bio" defaultValue={profile.bio ?? ""} rows={4} maxLength={500} placeholder="Tell buyers a little about yourself and what you sell." aria-invalid={!!fe?.bio} className={`${inputCls} py-2.5`} />
      </Row>
      <div className="grid gap-4 sm:grid-cols-2">
        <Row label="District" name="district" error={fe?.district}>
          <select id="p-district" name="district" defaultValue={profile.district ?? ""} className={`${inputCls} h-11`}>
            <option value="">Select district</option>
            {districts.map((d) => <option key={d} value={d}>{d}</option>)}
          </select>
        </Row>
        <Row label="City or town" name="city" error={fe?.city}>
          <input id="p-city" name="city" defaultValue={profile.city ?? ""} autoComplete="address-level2" className={`${inputCls} h-11`} />
        </Row>
      </div>
      <p className="text-sm text-slate-500">Your name, photo, description and location are public on your seller profile. Your email is never shown.</p>
      <div className="max-w-48"><SubmitButton>Save profile</SubmitButton></div>
    </form>
  );
}
