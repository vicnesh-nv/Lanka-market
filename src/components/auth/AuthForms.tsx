"use client";

import { useActionState } from "react";
import Link from "next/link";
import { Field, SubmitButton, FormMessage } from "./AuthUI";
import { login, register, requestPasswordReset, updatePassword, type FormState } from "@/app/auth/actions";
import { useI18n } from "@/lib/i18n/client";

const initial: FormState = null;

export function LoginForm({ next }: { next: string }) {
  const { t } = useI18n();
  const [state, action] = useActionState(login, initial);
  return (
    <form action={action} className="space-y-4" noValidate>
      <input type="hidden" name="next" value={next} />
      <FormMessage state={state} />
      <Field label={t("auth.email")} name="email" type="email" autoComplete="email" error={state?.fieldErrors?.email} />
      <Field label={t("auth.password")} name="password" type="password" autoComplete="current-password" error={state?.fieldErrors?.password} />
      <div className="text-right text-sm">
        <Link href="/forgot-password" className="font-medium text-[var(--tea)] hover:underline">{t("auth.forgot")}</Link>
      </div>
      <SubmitButton>{t("auth.logIn")}</SubmitButton>
    </form>
  );
}

export function RegisterForm() {
  const { t } = useI18n();
  const [state, action] = useActionState(register, initial);
  return (
    <form action={action} className="space-y-4" noValidate>
      <FormMessage state={state} />
      <Field label={t("auth.fullName")} name="full_name" autoComplete="name" error={state?.fieldErrors?.full_name} />
      <Field label={t("auth.email")} name="email" type="email" autoComplete="email" error={state?.fieldErrors?.email} />
      <Field label={t("auth.password")} name="password" type="password" autoComplete="new-password"
        hint={t("auth.pwHint")} error={state?.fieldErrors?.password} />
      <Field label={t("auth.confirmPassword")} name="confirm" type="password" autoComplete="new-password" error={state?.fieldErrors?.confirm} />
      <SubmitButton>{t("auth.createAccount")}</SubmitButton>
    </form>
  );
}

export function ForgotForm() {
  const { t } = useI18n();
  const [state, action] = useActionState(requestPasswordReset, initial);
  return (
    <form action={action} className="space-y-4" noValidate>
      <FormMessage state={state} />
      <Field label={t("auth.email")} name="email" type="email" autoComplete="email" error={state?.fieldErrors?.email} />
      <SubmitButton>{t("auth.sendResetLink")}</SubmitButton>
    </form>
  );
}

export function ResetForm() {
  const { t } = useI18n();
  const [state, action] = useActionState(updatePassword, initial);
  return (
    <form action={action} className="space-y-4" noValidate>
      <FormMessage state={state} />
      <Field label={t("auth.newPassword")} name="password" type="password" autoComplete="new-password"
        hint={t("auth.pwHint")} error={state?.fieldErrors?.password} />
      <Field label={t("auth.confirmNewPassword")} name="confirm" type="password" autoComplete="new-password" error={state?.fieldErrors?.confirm} />
      <SubmitButton>{t("auth.saveNewPassword")}</SubmitButton>
    </form>
  );
}
