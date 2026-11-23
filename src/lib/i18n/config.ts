export const LOCALES = ["en", "si", "ta"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "en";
export const LOCALE_COOKIE = "lm_locale";

export const LOCALE_NAMES: Record<Locale, string> = { en: "English", si: "සිංහල", ta: "தமிழ்" };
export const LOCALE_SHORT: Record<Locale, string> = { en: "EN", si: "සිං", ta: "தமி" };
// Used for numbers, currency and dates.
export const INTL: Record<Locale, string> = { en: "en-LK", si: "si-LK", ta: "ta-LK" };

export const isLocale = (v: unknown): v is Locale => typeof v === "string" && (LOCALES as readonly string[]).includes(v);
