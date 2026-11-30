import Link from "next/link";
import { LoginForm } from "@/components/auth/AuthForms";
import { getI18n } from "@/lib/i18n/server";

export const metadata = { title: "Log in · LankaMarket" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const { t } = await getI18n();
  const { next, error } = await searchParams;
  return (
    <>
      <h1 className="font-display text-3xl font-bold text-[var(--ink)]">{t("auth.welcomeBack")}</h1>
      <p className="mb-6 mt-1.5 text-slate-600">{t("auth.loginIntro")}</p>
      {error === "link_invalid" && (
        <p role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-[var(--danger)]">
          {t("auth.linkInvalid")}
        </p>
      )}
      <LoginForm next={next ?? "/"} />
      <p className="mt-6 text-center text-sm text-slate-600">
        {t("auth.newHere")}{" "}
        <Link href="/register" className="font-medium text-[var(--tea)] hover:underline">{t("auth.createAccountLink")}</Link>
      </p>
    </>
  );
}
