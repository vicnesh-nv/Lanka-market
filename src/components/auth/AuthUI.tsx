"use client";

import { useFormStatus } from "react-dom";
import { useI18n } from "@/lib/i18n/client";
import { Loader2, AlertCircle, CheckCircle2 } from "lucide-react";
import type { FormState } from "@/app/auth/actions";

export function Field({
  label, name, type = "text", autoComplete, error, hint,
}: {
  label: string; name: string; type?: string; autoComplete?: string; error?: string[]; hint?: string;
}) {
  const { tr } = useI18n();
  const id = `f-${name}`;
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-sm font-medium text-[var(--ink)]">{label}</label>
      <input
        id={id} name={name} type={type} autoComplete={autoComplete} required
        aria-invalid={!!error} aria-describedby={error ? `${id}-err` : hint ? `${id}-hint` : undefined}
        className="h-11 w-full rounded-lg border border-[var(--line)] bg-white px-3.5 text-[15px] text-[var(--ink)] placeholder:text-slate-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[color:var(--tea)] aria-[invalid=true]:border-[var(--danger)]"
      />
      {error ? (
        <p id={`${id}-err`} className="text-sm text-[var(--danger)]">{tr(error[0])}</p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-sm text-slate-500">{hint}</p>
      ) : null}
    </div>
  );
}

export function SubmitButton({ children }: { children: React.ReactNode }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit" disabled={pending}
      className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[var(--tea)] px-4 text-[15px] font-semibold text-white transition-colors hover:bg-[var(--tea-dark)] disabled:opacity-70 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--tea)]"
    >
      {pending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
      {children}
    </button>
  );
}

export function FormMessage({ state }: { state: FormState }) {
  const { tr } = useI18n();
  if (!state?.error && !state?.success) return null;
  const isError = !!state.error;
  const Icon = isError ? AlertCircle : CheckCircle2;
  return (
    <div
      role={isError ? "alert" : "status"}
      className={`flex gap-2.5 rounded-lg border px-3.5 py-3 text-sm ${
        isError ? "border-red-200 bg-red-50 text-[var(--danger)]" : "border-emerald-200 bg-emerald-50 text-[var(--tea-dark)]"
      }`}
    >
      <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
      <p>{tr(state.error ?? state.success)}</p>
    </div>
  );
}
