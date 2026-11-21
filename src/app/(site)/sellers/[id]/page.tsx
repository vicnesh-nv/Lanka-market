import { notFound } from "next/navigation";
import { CalendarDays, MapPin } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import Avatar from "@/components/layout/Avatar";
import ListingCard, { type ListingCardData } from "@/components/listings/ListingCard";
import EmptyState from "@/components/listings/EmptyState";
import SellerReviews from "@/components/reviews/SellerReviews";
import RatingBadge from "@/components/reviews/RatingBadge";
import VerificationBadge from "@/components/verification/VerificationBadge";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data } = await supabase.from("profiles").select("full_name").eq("id", id).maybeSingle();
  return { title: `${data?.full_name || "Seller"} · LankaMarket` };
}

export default async function SellerPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: seller } = await supabase
    .from("profiles").select("id, full_name, avatar_url, bio, district, city, created_at, is_suspended").eq("id", id).maybeSingle();
  if (!seller || seller.is_suspended) notFound();

  const { data } = await supabase
    .from("listings")
    .select("id, title, price, city, district, condition, is_negotiable, created_at, status, listing_images(storage_path, position)")
    .eq("seller_id", id)
    .in("status", ["active", "sold"])
    .order("created_at", { ascending: false });
  const all = (data ?? []) as ListingCardData[];
  const active = all.filter((l) => l.status === "active");
  const sold = all.filter((l) => l.status === "sold");
  const location = [seller.city, seller.district].filter(Boolean).join(", ");

  return (
    <main className="mx-auto max-w-6xl px-4 py-10">
      <header className="flex flex-col gap-5 rounded-xl border border-[var(--line)] bg-white p-6 sm:flex-row sm:items-center">
        <Avatar name={seller.full_name} url={seller.avatar_url} size={96} />
        <div className="min-w-0 space-y-1.5">
          <h1 className="font-display text-3xl font-bold">{seller.full_name || "LankaMarket seller"}</h1>
          <RatingBadge sellerId={seller.id} />
          <VerificationBadge sellerId={seller.id} />
          <p className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-slate-600">
            {location && <span className="flex items-center gap-1.5"><MapPin className="h-4 w-4" aria-hidden />{location}</span>}
            <span className="flex items-center gap-1.5"><CalendarDays className="h-4 w-4" aria-hidden />Member since {new Date(seller.created_at).toLocaleDateString("en-GB", { month: "long", year: "numeric" })}</span>
          </p>
          {seller.bio && <p className="whitespace-pre-line pt-1 text-slate-700">{seller.bio}</p>}
        </div>
      </header>

      <section className="mt-10">
        <h2 className="font-display mb-4 text-2xl font-bold">Active listings ({active.length})</h2>
        {active.length ? (
          <ul className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">{active.map((l) => <li key={l.id}><ListingCard listing={l} /></li>)}</ul>
        ) : <EmptyState title="Nothing for sale right now" text="Check back soon, this seller has no active listings." />}
      </section>

      {sold.length > 0 && (
        <section className="mt-10">
          <h2 className="font-display mb-4 text-2xl font-bold">Sold ({sold.length})</h2>
          <ul className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">{sold.map((l) => <li key={l.id}><ListingCard listing={l} /></li>)}</ul>
        </section>
      )}
      <SellerReviews sellerId={seller.id} />
    </main>
  );
}
