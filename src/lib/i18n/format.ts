import { INTL, type Locale } from "./config";

export function formatLKR(value: number | string, locale: Locale = "en") {
  return new Intl.NumberFormat(INTL[locale], { style: "currency", currency: "LKR", maximumFractionDigits: 0 }).format(Number(value));
}

export function formatNumber(value: number, locale: Locale = "en") {
  return new Intl.NumberFormat(INTL[locale]).format(value);
}

// Dates always follow Sri Lanka time, so a listing posted late in the evening shows the right day.
export function formatDate(iso: string, locale: Locale, options: Intl.DateTimeFormatOptions) {
  return new Date(iso).toLocaleDateString(INTL[locale], { timeZone: "Asia/Colombo", ...options });
}

export function timeAgo(iso: string, locale: Locale = "en") {
  const seconds = Math.round((new Date(iso).getTime() - Date.now()) / 1000);
  const rtf = new Intl.RelativeTimeFormat(INTL[locale], { numeric: "auto" });
  const steps: [Intl.RelativeTimeFormatUnit, number][] = [
    ["year", 31536000], ["month", 2592000], ["week", 604800],
    ["day", 86400], ["hour", 3600], ["minute", 60],
  ];
  for (const [unit, size] of steps) {
    if (Math.abs(seconds) >= size) return rtf.format(Math.round(seconds / size), unit);
  }
  return rtf.format(0, "second");
}
