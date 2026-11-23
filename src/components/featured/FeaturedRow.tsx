import { Sparkles } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getI18n } from "@/lib/i18n/server";
import ListingCard, { type ListingCardData } from "@/components/listings/ListingCard";

// Homepage "Featured" section. Shows nothing at all when no promotion is currently paid and running.
export default async function FeaturedRow() {
  const { t } = await getI18n();
  const supabase = await createClient();
  const { data } = await supabase.rpc("homepage_featured");   // the database applies the slot limit
  const rows = (data ?? []) as Omit<ListingCardData, "listing_images">[];
  if (rows.length === 0) return null;

  const { data: imgs } = await supabase.from("listing_images").select("listing_id, storage_path, position").in("listing_id", rows.map((r) => r.id));
  const listings: ListingCardData[] = rows.map((r) => ({
    ...r,
    listing_images: (imgs ?? []).filter((i) => i.listing_id === r.id).map((i) => ({ storage_path: i.storage_path as string, position: i.position as number })),
  }));

  return (
    <section className="mx-auto max-w-6xl px-4 py-6" aria-labelledby="featured-h">
      <h2 id="featured-h" className="font-display mb-4 flex items-center gap-2 text-2xl font-bold">
        <Sparkles className="h-5 w-5 text-[var(--saffron)]" aria-hidden />{t("home.featured")}
      </h2>
      <ul className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
        {listings.map((l) => <li key={l.id}><ListingCard listing={l} /></li>)}
      </ul>
    </section>
  );
}
