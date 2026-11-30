import Link from "next/link";
import { ForgotForm } from "@/components/auth/AuthForms";
import { getI18n } from "@/lib/i18n/server";

export const metadata = { title: "Reset password · LankaMarket" };

export default async function ForgotPasswordPage() {
  const { t } = await getI18n();
  return (
    <>
      <h1 className="font-display text-3xl font-bold text-[var(--ink)]">{t("auth.resetTitle")}</h1>
      <p className="mb-6 mt-1.5 text-slate-600">{t("auth.resetIntro")}</p>
      <ForgotForm />
      <p className="mt-6 text-center text-sm">
        <Link href="/login" className="font-medium text-[var(--tea)] hover:underline">{t("auth.backToLogin")}</Link>
      </p>
    </>
  );
}
