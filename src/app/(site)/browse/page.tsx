import Link from "next/link";
import { Sparkles } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getI18n } from "@/lib/i18n/server";
import { formatNumber } from "@/lib/i18n/format";
import ListingCard, { type ListingCardData } from "@/components/listings/ListingCard";
import EmptyState from "@/components/listings/EmptyState";
import FilterToggle from "@/components/browse/FilterToggle";
import Pagination from "@/components/browse/Pagination";

export const metadata = { title: "Browse listings · LankaMarket" };

const PAGE_SIZE = 12;
const SORT_KEYS = { newest: "browse.sortNewest", price_asc: "browse.sortPriceAsc", price_desc: "browse.sortPriceDesc" } as const;
type SortKey = keyof typeof SORT_KEYS;

const pick = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
const num = (s: string) => (s !== "" && Number.isFinite(Number(s)) && Number(s) >= 0 ? Number(s) : null);
// Remove characters that have special meaning in the search filter syntax.
const cleanWord = (w: string) => w.replace(/[,()%*\\"':]/g, "");

const field =
  "w-full rounded-lg border border-[var(--line)] bg-white px-3 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-[color:var(--tea)]";

export default async function BrowsePage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const i18n = await getI18n();
  const { t, tp, locale } = i18n;
  const sp = await searchParams;
  const q = pick(sp.q).trim().slice(0, 80);
  const category = pick(sp.category);
  const district = pick(sp.district);
  const condition = ["brand_new", "used"].includes(pick(sp.condition)) ? pick(sp.condition) : "";
  const min = num(pick(sp.min));
  const max = num(pick(sp.max));
  const sort: SortKey = (pick(sp.sort) in SORT_KEYS ? pick(sp.sort) : "newest") as SortKey;
  const page = Math.max(1, Math.floor(Number(pick(sp.page))) || 1);
  const words = q.split(/\s+/).map(cleanWord).filter(Boolean).slice(0, 5);

  const supabase = await createClient();
  const [{ data: cats }, { data: districts }, { data: slotSetting }] = await Promise.all([
    supabase.from("categories").select("id, name, slug, parent_id").eq("is_active", true).order("sort_order"),
    supabase.from("districts").select("name").order("name"),
    supabase.from("app_settings").select("value").eq("key", "search_featured_slots").maybeSingle(),
  ]);
  const selectedCat = cats?.find((c) => c.slug === category);
  const parsedSlots = slotSetting ? Number(slotSetting.value) : 4;
  const slots = Number.isFinite(parsedSlots) ? Math.max(0, Math.min(12, parsedSlots)) : 4;

  // 1) Featured listings that match the same filters. They are paid and currently running (the view guarantees it).
  let fq = supabase.from("featured_listings").select("id, title, price, city, district, condition, is_negotiable, created_at, status");
  for (const w of words) fq = fq.or(`title.ilike.%${w}%,description.ilike.%${w}%`);
  if (selectedCat) fq = selectedCat.parent_id === null ? fq.eq("category_id", selectedCat.id) : fq.eq("subcategory_id", selectedCat.id);
  if (district) fq = fq.eq("district", district);
  if (condition) fq = fq.eq("condition", condition);
  if (min !== null) fq = fq.gte("price", min);
  if (max !== null) fq = fq.lte("price", max);
  const { data: featuredRows } = slots > 0 ? await fq.order("featured_since", { ascending: false }).limit(slots) : { data: [] };
  const fIds = (featuredRows ?? []).map((r) => r.id as string);
  const { data: fImgs } = fIds.length ? await supabase.from("listing_images").select("listing_id, storage_path, position").in("listing_id", fIds) : { data: [] };
  const featured = (featuredRows ?? []).map((r) => ({
    ...r,
    listing_images: (fImgs ?? []).filter((i) => i.listing_id === r.id).map((i) => ({ storage_path: i.storage_path as string, position: i.position as number })),
  })) as ListingCardData[];

  // 2) Everything else (the featured ones above are left out so nothing appears twice).
  let query = supabase
    .from("listings")
    .select("id, title, price, city, district, condition, is_negotiable, created_at, status, listing_images(storage_path, position)", { count: "exact" })
    .eq("status", "active");
  for (const w of words) query = query.or(`title.ilike.%${w}%,description.ilike.%${w}%`);
  if (selectedCat) query = selectedCat.parent_id === null ? query.eq("category_id", selectedCat.id) : query.eq("subcategory_id", selectedCat.id);
  if (district) query = query.eq("district", district);
  if (condition) query = query.eq("condition", condition);
  if (min !== null) query = query.gte("price", min);
  if (max !== null) query = query.lte("price", max);
  if (fIds.length) query = query.not("id", "in", `(${fIds.join(",")})`);

  query = sort === "price_asc" ? query.order("price", { ascending: true }) : sort === "price_desc" ? query.order("price", { ascending: false }) : query;
  query = query.order("created_at", { ascending: false }).range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);

  const { data: listings, count, error } = await query;
  const outOfRange = error?.code === "PGRST103"; // page number past the last page
  const total = (count ?? 0) + featured.length;
  const totalPages = Math.max(1, Math.ceil((count ?? 0) / PAGE_SIZE));
  const showFeatured = page === 1 && featured.length > 0;
  const noMain = !listings || listings.length === 0;

  const activeCount = [selectedCat, district, condition, min !== null, max !== null].filter(Boolean).length;
  const keep: Record<string, string> = {};
  if (q) keep.q = q;
  if (selectedCat) keep.category = category;
  if (district) keep.district = district;
  if (condition) keep.condition = condition;
  if (min !== null) keep.min = String(min);
  if (max !== null) keep.max = String(max);
  if (sort !== "newest") keep.sort = sort;

  const topCats = cats?.filter((c) => c.parent_id === null) ?? [];

  return (
    <main className="mx-auto max-w-6xl px-4 py-8">
      <div className="grid gap-6 lg:grid-cols-[260px_minmax(0,1fr)]">
        <aside className="self-start lg:sticky lg:top-24">
          <FilterToggle activeCount={activeCount}>
            <form action="/browse" role="search" className="space-y-4 rounded-xl border border-[var(--line)] bg-white p-4">
              <div>
                <label htmlFor="f-q" className="mb-1 block text-sm font-medium">{t("browse.search")}</label>
                <input id="f-q" name="q" type="search" defaultValue={q} placeholder={t("browse.keywords")} className={`${field} h-10`} />
              </div>
              <div>
                <label htmlFor="f-cat" className="mb-1 block text-sm font-medium">{t("browse.category")}</label>
                <select id="f-cat" name="category" defaultValue={selectedCat?.slug ?? ""} className={`${field} h-10`}>
                  <option value="">{t("browse.allCategories")}</option>
                  {topCats.map((c) => (
                    <optgroup key={c.id} label={i18n.category(c)}>
                      <option value={c.slug}>{t("browse.allIn", { name: i18n.category(c) })}</option>
                      {cats?.filter((s) => s.parent_id === c.id).map((s) => <option key={s.id} value={s.slug}>{i18n.category(s)}</option>)}
                    </optgroup>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="f-district" className="mb-1 block text-sm font-medium">{t("browse.district")}</label>
                <select id="f-district" name="district" defaultValue={district} className={`${field} h-10`}>
                  <option value="">{t("browse.allDistricts")}</option>
                  {districts?.map((d) => <option key={d.name} value={d.name}>{i18n.district(d.name)}</option>)}
                </select>
              </div>
              <fieldset>
                <legend className="mb-1 text-sm font-medium">{t("browse.price")}</legend>
                <div className="flex items-center gap-2">
                  <input name="min" type="number" min={0} inputMode="numeric" defaultValue={min ?? ""} placeholder={t("browse.min")} aria-label={t("browse.minAria")} className={`${field} h-10`} />
                  <span aria-hidden>–</span>
                  <input name="max" type="number" min={0} inputMode="numeric" defaultValue={max ?? ""} placeholder={t("browse.max")} aria-label={t("browse.maxAria")} className={`${field} h-10`} />
                </div>
              </fieldset>
              <div>
                <label htmlFor="f-cond" className="mb-1 block text-sm font-medium">{t("browse.condition")}</label>
                <select id="f-cond" name="condition" defaultValue={condition} className={`${field} h-10`}>
                  <option value="">{t("browse.any")}</option>
                  <option value="brand_new">{t("listing.brandNew")}</option>
                  <option value="used">{t("listing.used")}</option>
                </select>
              </div>
              <div>
                <label htmlFor="f-sort" className="mb-1 block text-sm font-medium">{t("browse.sortBy")}</label>
                <select id="f-sort" name="sort" defaultValue={sort} className={`${field} h-10`}>
                  {(Object.keys(SORT_KEYS) as SortKey[]).map((k) => <option key={k} value={k}>{t(SORT_KEYS[k])}</option>)}
                </select>
              </div>
              <div className="flex items-center gap-3 pt-1">
                <button className="h-10 flex-1 rounded-lg bg-[var(--tea)] text-sm font-semibold text-white hover:bg-[var(--tea-dark)]">{t("browse.apply")}</button>
                <Link href="/browse" className="text-sm font-medium text-slate-600 hover:underline">{t("browse.clear")}</Link>
              </div>
            </form>
          </FilterToggle>
        </aside>

        <section aria-live="polite">
          <h1 className="font-display text-2xl font-bold">
            {q ? t("browse.resultsFor", { q }) : selectedCat ? i18n.category(selectedCat) : t("browse.allListings")}
          </h1>
          <p className="mb-5 mt-1 text-sm text-slate-600">{error && !outOfRange ? "" : tp("browse.found", total, { count: formatNumber(total, locale) })}</p>

          {showFeatured && (
            <section aria-labelledby="feat-h" className="mb-6">
              <h2 id="feat-h" className="mb-3 flex items-center gap-1.5 text-sm font-semibold uppercase tracking-wide text-slate-500"><Sparkles className="h-4 w-4 text-[var(--saffron)]" aria-hidden />{t("browse.featured")}</h2>
              <ul className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-3">
                {featured.map((l) => <li key={l.id}><ListingCard listing={l} /></li>)}
              </ul>
            </section>
          )}

          {error && !outOfRange ? (
            <EmptyState title={t("browse.errorTitle")} text={t("browse.errorText")} />
          ) : noMain ? (
            showFeatured ? null : (
              <EmptyState
                title={t("browse.noMatchTitle")}
                text={activeCount || q ? t("browse.noMatchFiltered") : t("browse.noMatchEmpty")}
                href={activeCount || q ? "/browse" : "/listings/new"}
                cta={activeCount || q ? t("browse.clearAll") : t("home.sellItem")}
              />
            )
          ) : (
            <>
              {showFeatured && <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">{t("browse.allListings")}</h2>}
              <ul className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-3">
                {(listings as ListingCardData[]).map((l) => <li key={l.id}><ListingCard listing={l} /></li>)}
              </ul>
              <Pagination page={page} totalPages={totalPages} params={keep} />
            </>
          )}
        </section>
      </div>
    </main>
  );
}
