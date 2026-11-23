import { cache } from "react";
import { cookies, headers } from "next/headers";
import { DEFAULT_LOCALE, LOCALE_COOKIE, isLocale, type Locale } from "./config";
import { createI18n } from "./core";
import { MESSAGES } from "./messages";

// The language is stored in a cookie. First-time visitors get the language their browser prefers (English, Sinhala or Tamil).
export const getLocale = cache(async (): Promise<Locale> => {
  const saved = (await cookies()).get(LOCALE_COOKIE)?.value;
  if (isLocale(saved)) return saved;
  const accept = (await headers()).get("accept-language") ?? "";
  const preferred = accept.split(",").map((s) => s.trim().slice(0, 2).toLowerCase()).find((l) => isLocale(l));
  return isLocale(preferred) ? preferred : DEFAULT_LOCALE;
});

export const getI18n = cache(async () => {
  const locale = await getLocale();
  return createI18n(locale, MESSAGES[locale]);
});
