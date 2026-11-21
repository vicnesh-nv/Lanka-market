"use client";

import { useActionState } from "react";
import Link from "next/link";
import { Field, SubmitButton, FormMessage } from "./AuthUI";
import { login, register, requestPasswordReset, updatePassword, type FormState } from "@/app/auth/actions";

const initial: FormState = null;

export function LoginForm({ next }: { next: string }) {
  const [state, action] = useActionState(login, initial);
  return (
    <form action={action} className="space-y-4" noValidate>
      <input type="hidden" name="next" value={next} />
      <FormMessage state={state} />
      <Field label="Email" name="email" type="email" autoComplete="email" error={state?.fieldErrors?.email} />
      <Field label="Password" name="password" type="password" autoComplete="current-password" error={state?.fieldErrors?.password} />
      <div className="text-right text-sm">
        <Link href="/forgot-password" className="font-medium text-[var(--tea)] hover:underline">Forgot password?</Link>
      </div>
      <SubmitButton>Log in</SubmitButton>
    </form>
  );
}

export function RegisterForm() {
  const [state, action] = useActionState(register, initial);
  return (
    <form action={action} className="space-y-4" noValidate>
      <FormMessage state={state} />
      <Field label="Full name" name="full_name" autoComplete="name" error={state?.fieldErrors?.full_name} />
      <Field label="Email" name="email" type="email" autoComplete="email" error={state?.fieldErrors?.email} />
      <Field label="Password" name="password" type="password" autoComplete="new-password"
        hint="At least 8 characters, with a letter and a number." error={state?.fieldErrors?.password} />
      <Field label="Confirm password" name="confirm" type="password" autoComplete="new-password" error={state?.fieldErrors?.confirm} />
      <SubmitButton>Create account</SubmitButton>
    </form>
  );
}

export function ForgotForm() {
  const [state, action] = useActionState(requestPasswordReset, initial);
  return (
    <form action={action} className="space-y-4" noValidate>
      <FormMessage state={state} />
      <Field label="Email" name="email" type="email" autoComplete="email" error={state?.fieldErrors?.email} />
      <SubmitButton>Send reset link</SubmitButton>
    </form>
  );
}

export function ResetForm() {
  const [state, action] = useActionState(updatePassword, initial);
  return (
    <form action={action} className="space-y-4" noValidate>
      <FormMessage state={state} />
      <Field label="New password" name="password" type="password" autoComplete="new-password"
        hint="At least 8 characters, with a letter and a number." error={state?.fieldErrors?.password} />
      <Field label="Confirm new password" name="confirm" type="password" autoComplete="new-password" error={state?.fieldErrors?.confirm} />
      <SubmitButton>Save new password</SubmitButton>
    </form>
  );
}
