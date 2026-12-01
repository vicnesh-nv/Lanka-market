import Link from "next/link";
import {
  Tv, Smartphone, Laptop, Car, Home as HomeIcon, Sofa, Shirt, Dumbbell, BookOpen, Sprout, PawPrint, Package, Search,
  type LucideIcon,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getI18n } from "@/lib/i18n/server";
import ListingCard, { type ListingCardData } from "@/components/listings/ListingCard";
import EmptyState from "@/components/listings/EmptyState";
import FeaturedRow from "@/components/featured/FeaturedRow";

const ICONS: Record<string, LucideIcon> = {
  tv: Tv, smartphone: Smartphone, laptop: Laptop, car: Car, home: HomeIcon, sofa: Sofa,
  shirt: Shirt, dumbbell: Dumbbell, "book-open": BookOpen, sprout: Sprout, "paw-print": PawPrint, package: Package,
};

export default async function HomePage() {
  const i18n = await getI18n();
  const { t } = i18n;
  const supabase = await createClient();
  const [{ data: categories }, { data: listings, error }] = await Promise.all([
    supabase.from("categories").select("*").is("parent_id", null).eq("is_active", true).order("sort_order"),
    supabase
      .from("listings")
      .select("id, title, price, city, district, condition, is_negotiable, created_at, listing_images(storage_path, position)")
      .eq("status", "active")
      .order("created_at", { ascending: false })
      .limit(8),
  ]);

  return (
    <main>
      <section className="hero-shell mx-auto max-w-6xl px-4">
        <div className="hero-panel relative flex items-center px-6 py-10 sm:px-10 sm:py-12 lg:px-14">
          <div className="hero-content">
            <h1 className="font-display max-w-2xl text-[clamp(2.4rem,5vw,4.35rem)] font-bold leading-[1.03] tracking-[-0.045em] text-white">
              {t("home.heroTitle")}
            </h1>
            <form action="/browse" role="search" className="hero-search mt-7 flex max-w-xl gap-2">
              <input
                name="q" type="search" aria-label={t("nav.searchLabel")} placeholder={t("home.heroSearchPlaceholder")}
                className="h-12 flex-1 rounded-xl px-4 text-[15px] text-[var(--ink)] placeholder:text-slate-400"
              />
              <button className="inline-flex h-12 items-center gap-2 rounded-xl bg-[var(--saffron)] px-5 font-semibold transition-colors hover:bg-[#f7c64f] sm:px-6">
                <Search className="h-4 w-4" aria-hidden />{t("home.search")}
              </button>
            </form>
          </div>
          <div aria-hidden className="hero-art hidden lg:block">
            <div className="hero-art-orb">
              <div className="hero-art-core"><Package className="h-12 w-12" strokeWidth={1.5} /></div>
            </div>
            <div className="hero-art-chip hero-art-chip-one"><Smartphone className="h-6 w-6" strokeWidth={1.7} /></div>
            <div className="hero-art-chip hero-art-chip-two"><Car className="h-6 w-6" strokeWidth={1.7} /></div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-10 sm:py-12" aria-label={t("home.categories")}>
        <h2 className="font-display mb-5 text-2xl font-bold sm:text-[1.75rem]">{t("home.categories")}</h2>
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-6">
          {categories?.map((c) => {
            const Icon = ICONS[c.icon ?? ""] ?? Package;
            return (
              <li key={c.id}>
                <Link href={`/browse?category=${c.slug}`} className="category-card flex h-full flex-col items-center justify-center gap-3 border bg-white px-3 py-4 text-center text-sm font-semibold transition-all hover:text-[var(--tea)]">
                  <span className="category-card-icon"><Icon className="h-5 w-5" aria-hidden /></span>
                  <span className="leading-snug">{i18n.category(c)}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      <FeaturedRow />

      <section className="mx-auto max-w-6xl px-4 pb-12 pt-3 sm:pb-16">
        <div className="mb-5 flex items-end justify-between">
          <h2 className="font-display text-2xl font-bold sm:text-[1.75rem]">{t("home.justListed")}</h2>
          <Link href="/browse" className="text-sm font-medium text-[var(--tea)] hover:underline">{t("home.seeAll")}</Link>
        </div>
        {error ? (
          <EmptyState title={t("home.loadErrorTitle")} text={t("home.loadErrorText")} />
        ) : listings && listings.length > 0 ? (
          <ul className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
            {(listings as ListingCardData[]).map((l) => <li key={l.id}><ListingCard listing={l} /></li>)}
          </ul>
        ) : (
          <EmptyState title={t("home.noListingsTitle")} text={t("home.noListingsText")} href="/listings/new" cta={t("home.sellItem")} />
        )}
      </section>
    </main>
  );
}
