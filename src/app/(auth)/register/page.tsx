import Link from "next/link";
import { RegisterForm } from "@/components/auth/AuthForms";
import { getI18n } from "@/lib/i18n/server";

export const metadata = { title: "Create account · LankaMarket" };

export default async function RegisterPage() {
  const { t } = await getI18n();
  return (
    <>
      <h1 className="font-display text-3xl font-bold text-[var(--ink)]">{t("auth.createYourAccount")}</h1>
      <p className="mb-6 mt-1.5 text-slate-600">{t("auth.oneAccount")}</p>
      <RegisterForm />
      <p className="mt-6 text-center text-sm text-slate-600">
        {t("auth.haveAccount")}{" "}
        <Link href="/login" className="font-medium text-[var(--tea)] hover:underline">{t("auth.logIn")}</Link>
      </p>
    </>
  );
}
