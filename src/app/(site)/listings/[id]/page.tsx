import Link from "next/link";
import { notFound } from "next/navigation";
import { CalendarDays, MapPin, Pencil, Truck } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { publicImageUrl } from "@/lib/utils";
import { formatDate, formatLKR, timeAgo } from "@/lib/i18n/format";
import { getI18n } from "@/lib/i18n/server";
import { getViewerFavorites } from "@/lib/favorites";
import ImageGallery from "@/components/listings/ImageGallery";
import ShareButton from "@/components/listings/ShareButton";
import FavoriteButton from "@/components/listings/FavoriteButton";
import ReportButton from "@/components/listings/ReportButton";
import ContactSellerButton from "@/components/listings/ContactSellerButton";
import Avatar from "@/components/layout/Avatar";
import RatingBadge from "@/components/reviews/RatingBadge";
import VerificationBadge from "@/components/verification/VerificationBadge";
import ViewTracker from "@/components/analytics/ViewTracker";
import { getFeaturedIds } from "@/lib/featured";
import { Sparkles } from "lucide-react";
import LinkWarning from "@/components/ui/LinkWarning";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data } = await supabase
    .from("listings")
    .select("title, description, price, status, listing_images(storage_path, position)")
    .eq("id", id)
    .maybeSingle();
  if (!data || data.status === "removed") return { title: "Listing · LankaMarket", robots: { index: false } };

  const cover = [...data.listing_images].sort((a, b) => a.position - b.position)[0];
  const { locale } = await getI18n();
  const description = `${formatLKR(data.price, locale)} · ${String(data.description).slice(0, 140)}`;
  return {
    title: `${data.title} · LankaMarket`,
    description,
    openGraph: { title: data.title, description, type: "website", images: cover ? [publicImageUrl(cover.storage_path)] : undefined },
    twitter: { card: "summary_large_image" },
  };
}

export default async function ListingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const i18n = await getI18n();
  const { t, locale } = i18n;
  const supabase = await createClient();

  const { data: listing } = await supabase
    .from("listings")
    .select("id, seller_id, title, description, price, condition, district, city, is_negotiable, delivery_available, status, created_at, category_id, subcategory_id, listing_images(storage_path, position)")
    .eq("id", id)
    .maybeSingle();
  if (!listing || listing.status === "removed") notFound();

  const [{ data: cats }, { data: seller }, viewer] = await Promise.all([
    supabase.from("categories").select("id, name, slug").in("id", [listing.category_id, ...(listing.subcategory_id ? [listing.subcategory_id] : [])]),
    supabase.from("profiles").select("id, full_name, avatar_url, district, city, created_at").eq("id", listing.seller_id).single(),
    getViewerFavorites(),
  ]);
  const isOwner = viewer.userId === listing.seller_id;
  const loggedIn = !!viewer.userId;
  const category = cats?.find((c) => c.id === listing.category_id);
  const subcategory = cats?.find((c) => c.id === listing.subcategory_id);
  const images = [...listing.listing_images].sort((a, b) => a.position - b.position).map((i) => publicImageUrl(i.storage_path));
  const sold = listing.status === "sold";
  const isFeatured = !sold && (await getFeaturedIds()).has(listing.id);
  const posted = formatDate(listing.created_at, locale, { day: "numeric", month: "long", year: "numeric" });
  const badge = "inline-flex items-center gap-1.5 rounded-full border border-[var(--line)] bg-white px-3 py-1 text-sm";

  return (
    <main className="mx-auto max-w-6xl px-4 py-8">
      <ViewTracker listingId={listing.id} enabled={listing.status === "active" && !isOwner} />
      <nav aria-label={t("listing.breadcrumb")} className="mb-5 text-sm text-slate-600">
        <Link href="/browse" className="hover:underline">{t("listing.browse")}</Link>
        {category && <> / <Link href={`/browse?category=${category.slug}`} className="hover:underline">{i18n.category(category)}</Link></>}
        {subcategory && <> / <Link href={`/browse?category=${subcategory.slug}`} className="hover:underline">{i18n.category(subcategory)}</Link></>}
      </nav>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className="space-y-8">
          <ImageGallery images={images} title={listing.title} />
          <section>
            <h2 className="font-display mb-2 text-xl font-bold">{t("listing.description")}</h2>
            <LinkWarning text={listing.description} />
            <p className="whitespace-pre-line break-words leading-relaxed text-slate-700">{listing.description}</p>
          </section>
        </div>

        <aside className="space-y-4 self-start lg:sticky lg:top-24">
          <div className="space-y-4 rounded-xl border border-[var(--line)] bg-white p-5">
            {sold && <p role="status" className="rounded-lg bg-[var(--ink)] px-3 py-2 text-center text-sm font-semibold text-white">{t("listing.soldBanner")}</p>}
            {isFeatured && <p className="inline-flex items-center gap-1 rounded-full bg-[var(--saffron)] px-2.5 py-0.5 text-xs font-semibold text-[var(--ink)]"><Sparkles className="h-3 w-3" aria-hidden />{t("listing.featured")}</p>}
            <h1 className="font-display text-2xl font-bold leading-snug">{listing.title}</h1>
            <p className="font-display text-3xl font-bold text-[var(--tea-dark)]">{formatLKR(listing.price, locale)}</p>
            <div className="flex flex-wrap gap-2">
              <span className={badge}>{listing.condition === "brand_new" ? t("listing.brandNew") : t("listing.used")}</span>
              <span className={badge}>{listing.is_negotiable ? t("listing.negotiable") : t("listing.fixedPrice")}</span>
              <span className={badge}><Truck className="h-4 w-4" aria-hidden />{listing.delivery_available ? t("listing.deliveryAvailable") : t("listing.noDelivery")}</span>
            </div>
            <ul className="space-y-1.5 text-sm text-slate-600">
              <li className="flex items-center gap-2"><MapPin className="h-4 w-4" aria-hidden />{listing.city}, {i18n.district(listing.district)}</li>
              <li className="flex items-center gap-2"><CalendarDays className="h-4 w-4" aria-hidden />{t("listing.posted", { date: posted, ago: timeAgo(listing.created_at, locale) })}</li>
            </ul>

            <div className="space-y-2 pt-1">
              {isOwner ? (
                <Link href={`/listings/${listing.id}/edit`} className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[var(--tea)] px-4 text-sm font-semibold text-white hover:bg-[var(--tea-dark)]">
                  <Pencil className="h-4 w-4" aria-hidden />{t("listing.editListing")}
                </Link>
              ) : (
                <ContactSellerButton listingId={listing.id} loggedIn={loggedIn} available={!sold} />
              )}
              <div className="flex flex-wrap items-start gap-2">
                {!isOwner && <FavoriteButton variant="button" listingId={listing.id} initial={viewer.ids.has(listing.id)} loggedIn={loggedIn} />}
                <ShareButton title={listing.title} />
                {!isOwner && <ReportButton listingId={listing.id} loggedIn={loggedIn} />}
              </div>
            </div>
          </div>

          {seller && (
            <Link href={`/sellers/${seller.id}`} className="flex items-center gap-3 rounded-xl border border-[var(--line)] bg-white p-4 hover:shadow-md">
              <Avatar name={seller.full_name} url={seller.avatar_url} size={52} />
              <div className="min-w-0">
                <p className="text-xs text-slate-500">{t("listing.seller")}</p>
                <p className="truncate font-semibold">{seller.full_name || t("listing.sellerFallback")}</p>
                <p className="truncate text-sm text-slate-600">
                  {[seller.city, seller.district ? i18n.district(seller.district) : null].filter(Boolean).join(", ") || t("listing.anywhere")} · {t("listing.memberSince", { date: formatDate(seller.created_at, locale, { month: "short", year: "numeric" }) })}
                </p>
                <RatingBadge sellerId={seller.id} />
                <VerificationBadge sellerId={seller.id} />
              </div>
            </Link>
          )}
          <p className="text-xs text-slate-500">{t("listing.safetyTip")}</p>
        </aside>
      </div>
    </main>
  );
}
