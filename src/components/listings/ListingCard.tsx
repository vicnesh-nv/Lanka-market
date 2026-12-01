/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { ImageOff, MapPin, Sparkles } from "lucide-react";
import { publicImageUrl } from "@/lib/utils";
import { formatLKR, timeAgo } from "@/lib/i18n/format";
import { getI18n } from "@/lib/i18n/server";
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
  const [viewer, featuredIds, i18n] = await Promise.all([getViewerFavorites(), getFeaturedIds(), getI18n()]);
  const { t, locale } = i18n;
  const first = [...(listing.listing_images ?? [])].sort((a, b) => a.position - b.position)[0];
  const sold = listing.status === "sold";
  const featured = featuredIds.has(listing.id) && !sold;   // only true while a PAID promotion is running
  return (
    <div className="relative">
      <Link
        href={`/listings/${listing.id}`}
        className="listing-card group block overflow-hidden border bg-white transition-all focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--tea)]"
      >
        <div className="listing-card-image relative aspect-[4/3] overflow-hidden bg-slate-100">
          {first ? (
            <img src={publicImageUrl(first.storage_path)} alt="" loading="lazy" className={`h-full w-full object-cover ${sold ? "opacity-60 grayscale" : ""}`} />
          ) : (
            <div className="flex h-full items-center justify-center text-slate-300"><ImageOff className="h-8 w-8" aria-label={t("listing.noPhoto")} /></div>
          )}
          <span className="absolute left-2 top-2 rounded-full bg-white/90 px-2.5 py-0.5 text-xs font-medium">
            {listing.condition === "brand_new" ? t("listing.brandNew") : t("listing.used")}
          </span>
          {sold && <span className="absolute bottom-2 left-2 rounded-full bg-[var(--ink)] px-2.5 py-0.5 text-xs font-semibold text-white">{t("listing.sold")}</span>}
          {featured && <span className="absolute bottom-2 right-2 inline-flex items-center gap-1 rounded-full bg-[var(--saffron)] px-2.5 py-0.5 text-xs font-semibold text-[var(--ink)]"><Sparkles className="h-3 w-3" aria-hidden />{t("listing.featured")}</span>}
        </div>
        <div className="space-y-1 p-3.5 sm:p-4">
          <p className="font-display text-lg font-bold tracking-[-0.025em]">
            {formatLKR(listing.price, locale)}
            {listing.is_negotiable && !sold && <span className="ml-2 font-body text-xs font-medium text-[var(--tea)]">{t("listing.negotiable")}</span>}
          </p>
          <h3 className="line-clamp-2 text-[15px] leading-snug text-[var(--ink)]">{listing.title}</h3>
          <p className="flex items-center gap-1 pt-1 text-xs text-slate-500">
            <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden />
            <span className="truncate">{listing.city}, {i18n.district(listing.district)} · {timeAgo(listing.created_at, locale)}</span>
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
      <div className="space-y-2 p-3.5">
        <div className="h-5 w-1/2 rounded bg-slate-100" />
        <div className="h-4 w-full rounded bg-slate-100" />
        <div className="h-3 w-2/3 rounded bg-slate-100" />
      </div>
    </div>
  );
}
