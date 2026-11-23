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
    supabase.from("categories").select("id, name, slug, icon").is("parent_id", null).eq("is_active", true).order("sort_order"),
    supabase
      .from("listings")
      .select("id, title, price, city, district, condition, is_negotiable, created_at, listing_images(storage_path, position)")
      .eq("status", "active")
      .order("created_at", { ascending: false })
      .limit(8),
  ]);

  return (
    <main>
      <section className="mx-auto max-w-6xl px-4 pb-6 pt-12 sm:pt-16">
        <h1 className="font-display max-w-2xl text-4xl font-bold leading-tight sm:text-5xl">
          {t("home.heroTitle")}
        </h1>
        <form action="/browse" role="search" className="mt-6 flex max-w-xl gap-2">
          <input
            name="q" type="search" aria-label={t("nav.searchLabel")} placeholder={t("home.heroSearchPlaceholder")}
            className="h-12 min-w-0 flex-1 rounded-full border border-[var(--line)] bg-white px-5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[color:var(--tea)]"
          />
          <button className="inline-flex h-12 items-center gap-2 rounded-full bg-[var(--tea)] px-6 font-semibold text-white hover:bg-[var(--tea-dark)]">
            <Search className="h-4 w-4" aria-hidden />{t("home.search")}
          </button>
        </form>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-6" aria-label={t("home.categories")}>
        <ul className="grid grid-cols-3 gap-2.5 sm:grid-cols-4 md:grid-cols-6">
          {categories?.map((c) => {
            const Icon = ICONS[c.icon ?? ""] ?? Package;
            return (
              <li key={c.id}>
                <Link href={`/browse?category=${c.slug}`} className="flex h-full flex-col items-center gap-2 rounded-xl border border-[var(--line)] bg-white px-2 py-4 text-center text-sm font-medium transition-colors hover:border-[var(--tea)] hover:text-[var(--tea)]">
                  <Icon className="h-6 w-6" aria-hidden />{i18n.category(c)}
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      <FeaturedRow />

      <section className="mx-auto max-w-6xl px-4 py-6">
        <div className="mb-4 flex items-end justify-between">
          <h2 className="font-display text-2xl font-bold">{t("home.justListed")}</h2>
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
