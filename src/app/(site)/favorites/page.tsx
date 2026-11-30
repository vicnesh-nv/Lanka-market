import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getI18n } from "@/lib/i18n/server";
import ListingCard, { type ListingCardData } from "@/components/listings/ListingCard";
import EmptyState from "@/components/listings/EmptyState";

export const metadata = { title: "Favorites · LankaMarket" };

export default async function FavoritesPage() {
  const { t } = await getI18n();
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/favorites");

  const { data, error } = await supabase
    .from("favorites")
    .select("created_at, listings(id, title, price, city, district, condition, is_negotiable, created_at, status, listing_images(storage_path, position))")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  // Listings removed by a moderator are hidden by the database and come back as null.
  const listings = (data ?? []).map((f) => f.listings as unknown as ListingCardData | null).filter((l): l is ListingCardData => !!l);

  return (
    <main className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="font-display text-3xl font-bold">{t("nav.favorites")}</h1>
      <p className="mb-6 mt-1.5 text-slate-600">{t("favs.intro")}</p>
      {error ? (
        <EmptyState title={t("favs.loadError")} text={t("notif.refresh")} />
      ) : listings.length === 0 ? (
        <EmptyState title={t("favs.emptyTitle")} text={t("favs.emptyText")} href="/browse" cta={t("footer.browseListings")} />
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
          {listings.map((l) => <li key={l.id}><ListingCard listing={l} /></li>)}
        </ul>
      )}
    </main>
  );
}
