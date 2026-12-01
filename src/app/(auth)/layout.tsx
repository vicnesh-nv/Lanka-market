import Link from "next/link";
import { getI18n } from "@/lib/i18n/server";
import LanguageSwitcher from "@/components/i18n/LanguageSwitcher";

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  const { t } = await getI18n();
  return (
    <div className="grid min-h-screen lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <aside className="auth-story hidden flex-col justify-between p-12 text-white lg:flex">
        <Link href="/" className="font-display text-2xl font-bold">
          Lanka<span className="text-[var(--saffron)]">Market</span>
        </Link>
        <div className="max-w-md space-y-4">
          <h2 className="font-display text-4xl font-bold leading-tight">{t("auth.sideTitle")}</h2>
          <p className="text-emerald-100/80">{t("auth.sideText")}</p>
        </div>
        <p className="text-sm text-emerald-100/60">{t("footer.safety")}</p>
      </aside>
      <main className="auth-panel relative flex items-center justify-center px-5 py-10">
        <Link href="/" className="brand-mark font-display absolute left-5 top-5 text-xl font-bold lg:hidden">
          Lanka<span className="text-[var(--tea)]">Market</span>
        </Link>
        <div className="absolute right-4 top-4"><LanguageSwitcher compact /></div>
        <div className="auth-form-card w-full max-w-sm">{children}</div>
      </main>
    </div>
  );
}
