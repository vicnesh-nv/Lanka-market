import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import ListingCard, { type ListingCardData } from "@/components/listings/ListingCard";
import EmptyState from "@/components/listings/EmptyState";

export const metadata = { title: "Favorites · LankaMarket" };

export default async function FavoritesPage() {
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
      <h1 className="font-display text-3xl font-bold">Favorites</h1>
      <p className="mb-6 mt-1.5 text-slate-600">Listings you&apos;ve saved. Only you can see this page.</p>
      {error ? (
        <EmptyState title="Couldn't load your favorites" text="Refresh the page to try again." />
      ) : listings.length === 0 ? (
        <EmptyState title="Nothing saved yet" text="Tap the heart on any listing to keep it here for later." href="/browse" cta="Browse listings" />
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
          {listings.map((l) => <li key={l.id}><ListingCard listing={l} /></li>)}
        </ul>
      )}
    </main>
  );
}
