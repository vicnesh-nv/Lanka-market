import { INTL, type Locale } from "./config";
import type { MessageKey, Messages } from "./en-types";

type Params = Record<string, string | number>;

// Builds the translate functions for ONE language. Used on the server and (via the provider) in the browser.
export function createI18n(locale: Locale, messages: Messages) {
  const lookup = (key: string): string | undefined => {
    let cur: unknown = messages;
    for (const part of key.split(".")) {
      if (typeof cur !== "object" || cur === null) return undefined;
      cur = (cur as Record<string, unknown>)[part];
    }
    return typeof cur === "string" ? cur : undefined;
  };
  const fill = (text: string, params?: Params) => text.replace(/\{(\w+)\}/g, (_, k: string) => (params && k in params ? String(params[k]) : `{${k}}`));

  function t(key: MessageKey, params?: Params): string {
    const raw = lookup(key);
    return raw === undefined ? key : fill(raw, params);
  }
  // Plural forms: keys named base_one / base_other. {count} is filled in automatically.
  function tp(base: string, count: number, params?: Params): string {
    const rule = new Intl.PluralRules(INTL[locale]).select(count);
    const raw = lookup(`${base}_${rule}`) ?? lookup(`${base}_other`);
    return raw === undefined ? base : fill(raw, { count, ...params });
  }
  const district = (name: string) => (messages.districts as Record<string, string>)[name] ?? name;
  const category = (c: { name: string; slug?: string | null }) => (c.slug && (messages.categories as Record<string, string>)[c.slug]) || c.name;

  return { locale, t, tp, district, category };
}
export type I18n = ReturnType<typeof createI18n>;
