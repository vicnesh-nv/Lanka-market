import { redirect } from "next/navigation";
import { ResetForm } from "@/components/auth/AuthForms";
import { createClient } from "@/lib/supabase/server";
import { getI18n } from "@/lib/i18n/server";

export const metadata = { title: "Choose a new password · LankaMarket" };

export default async function ResetPasswordPage() {
  const { t } = await getI18n();
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  // The email link signs the user in via /auth/callback; no session means the link was invalid.
  if (!user) redirect("/login?error=link_invalid");

  return (
    <>
      <h1 className="font-display text-3xl font-bold text-[var(--ink)]">{t("auth.newPasswordTitle")}</h1>
      <p className="mb-6 mt-1.5 text-slate-600">{t("auth.newPasswordIntro")}</p>
      <ResetForm />
    </>
  );
}
