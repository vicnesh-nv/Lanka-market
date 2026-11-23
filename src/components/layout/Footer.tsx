import Link from "next/link";
import { getI18n } from "@/lib/i18n/server";
import LanguageSwitcher from "@/components/i18n/LanguageSwitcher";

export default async function Footer() {
  const { t } = await getI18n();
  return (
    <footer className="mt-16 border-t border-[var(--line)] pt-8 pb-24 md:pb-8 text-sm text-slate-600">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 sm:flex-row sm:items-center sm:justify-between">
        <p>{t("footer.tagline", { year: new Date().getFullYear() })}</p>
        <div className="flex flex-wrap items-center gap-3">
          <p>{t("footer.safety")} <Link href="/browse" className="font-medium text-[var(--tea)] hover:underline">{t("footer.browseListings")}</Link></p>
          <LanguageSwitcher />
        </div>
      </div>
    </footer>
  );
}
