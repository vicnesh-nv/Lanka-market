"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Globe } from "lucide-react";
import { useI18n } from "@/lib/i18n/client";
import { LOCALES, LOCALE_NAMES, LOCALE_SHORT, isLocale } from "@/lib/i18n/config";
import { setLocale } from "@/app/i18n/actions";

export default function LanguageSwitcher({ compact = false }: { compact?: boolean }) {
  const { locale, t } = useI18n();
  const router = useRouter();
  const [pending, start] = useTransition();

  return (
    <label className="relative inline-flex items-center">
      <span className="sr-only">{t("common.language")}</span>
      <Globe aria-hidden className="pointer-events-none absolute left-2.5 h-4 w-4 text-slate-500" />
      <select
        value={locale} disabled={pending}
        onChange={(e) => { const v = e.target.value; if (isLocale(v)) start(async () => { await setLocale(v); router.refresh(); }); }}
        className="h-10 cursor-pointer rounded-full border border-[var(--line)] bg-white pl-8 pr-2 text-sm font-medium hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[color:var(--tea)] disabled:opacity-60"
      >
        {LOCALES.map((l) => <option key={l} value={l}>{compact ? LOCALE_SHORT[l] : LOCALE_NAMES[l]}</option>)}
      </select>
    </label>
  );
}
