/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { ImageOff, MapPin, Sparkles } from "lucide-react";
import { formatLKR, publicImageUrl, timeAgo } from "@/lib/utils";
import { getViewerFavorites } from "@/lib/favorites";
import { getFeaturedIds } from "@/lib/featured";
import FavoriteButton from "./FavoriteButton";

export type ListingCardData = {
  id: string;
  title: string;
  price: number | string;
  city: string;
  district: string;
  condition: "brand_new" | "used";
  is_negotiable: boolean;
  created_at: string;
  status?: "active" | "sold" | "removed";
  listing_images?: { storage_path: string; position: number }[];
};

export default async function ListingCard({ listing }: { listing: ListingCardData }) {
  const [viewer, featuredIds] = await Promise.all([getViewerFavorites(), getFeaturedIds()]);
  const first = [...(listing.listing_images ?? [])].sort((a, b) => a.position - b.position)[0];
  const sold = listing.status === "sold";
  const featured = featuredIds.has(listing.id) && !sold;   // only true while a PAID promotion is running
  return (
    <div className="relative">
      <Link
        href={`/listings/${listing.id}`}
        className="group block overflow-hidden rounded-xl border border-[var(--line)] bg-white transition-shadow hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--tea)]"
      >
        <div className="relative aspect-[4/3] bg-slate-100">
          {first ? (
            <img src={publicImageUrl(first.storage_path)} alt="" loading="lazy" className={`h-full w-full object-cover ${sold ? "opacity-60 grayscale" : ""}`} />
          ) : (
            <div className="flex h-full items-center justify-center text-slate-300"><ImageOff className="h-8 w-8" aria-label="No photo" /></div>
          )}
          <span className="absolute left-2 top-2 rounded-full bg-white/90 px-2 py-0.5 text-[11px] font-medium sm:px-2.5 sm:text-xs">
            {listing.condition === "brand_new" ? "Brand new" : "Used"}
          </span>
          {sold && <span className="absolute bottom-2 left-2 rounded-full bg-[var(--ink)] px-2.5 py-0.5 text-xs font-semibold text-white">Sold</span>}
          {featured && <span className="absolute bottom-2 right-2 inline-flex items-center gap-1 rounded-full bg-[var(--saffron)] px-2 py-0.5 text-[11px] font-semibold text-[var(--ink)] sm:px-2.5 sm:text-xs"><Sparkles className="h-3 w-3" aria-hidden />Featured</span>}
        </div>
        <div className="space-y-1 p-2.5 sm:p-3.5">
          <p className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 font-display text-base font-bold sm:text-lg">
            <span>{formatLKR(listing.price)}</span>
            {listing.is_negotiable && !sold && <span className="font-body text-[11px] font-medium text-[var(--tea)] sm:text-xs">Negotiable</span>}
          </p>
          <h3 className="line-clamp-2 text-sm leading-snug text-[var(--ink)] sm:text-[15px]">{listing.title}</h3>
          <p className="flex items-center gap-1 pt-1 text-[11px] text-slate-500 sm:text-xs">
            <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden />
            <span className="truncate">{listing.city}, {listing.district} · {timeAgo(listing.created_at)}</span>
          </p>
        </div>
      </Link>
      <div className="absolute right-2 top-2 z-10">
        <FavoriteButton listingId={listing.id} initial={viewer.ids.has(listing.id)} loggedIn={!!viewer.userId} />
      </div>
    </div>
  );
}

export function ListingCardSkeleton() {
  return (
    <div className="animate-pulse overflow-hidden rounded-xl border border-[var(--line)] bg-white" aria-hidden>
      <div className="aspect-[4/3] bg-slate-100" />
      <div className="space-y-2 p-2.5 sm:p-3.5">
        <div className="h-5 w-1/2 rounded bg-slate-100" />
        <div className="h-4 w-full rounded bg-slate-100" />
        <div className="h-3 w-2/3 rounded bg-slate-100" />
      </div>
    </div>
  );
}
