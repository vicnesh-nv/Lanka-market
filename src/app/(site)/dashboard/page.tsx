/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { redirect } from "next/navigation";
import { BarChart3, ImageOff, Plus, Sparkles } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getI18n } from "@/lib/i18n/server";
import { publicImageUrl } from "@/lib/utils";
import { formatLKR, timeAgo } from "@/lib/i18n/format";
import ListingActions from "@/components/listings/ListingActions";
import EmptyState from "@/components/listings/EmptyState";

export const metadata = { title: "My listings · LankaMarket" };

type Row = {
  id: string; title: string; price: number; status: "active" | "sold" | "removed" | "pending_review"; created_at: string; sold_at: string | null;
  listing_images: { storage_path: string; position: number }[];
};

export default async function DashboardPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const { t, locale } = await getI18n();
  const { tab } = await searchParams;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/dashboard");

  const { data } = await supabase
    .from("listings")
    .select("id, title, price, status, created_at, sold_at, listing_images(storage_path, position)")
    .eq("seller_id", user.id)
    .order("created_at", { ascending: false });
  const all = (data ?? []) as Row[];

  const groups = { active: all.filter((l) => l.status === "active"), pending: all.filter((l) => l.status === "pending_review"), sold: all.filter((l) => l.status === "sold"), removed: all.filter((l) => l.status === "removed") };
  const tabs = [
    ["active", t("mine.tabActive")],
    ...(groups.pending.length ? [["pending", t("mine.tabReview")]] : []),
    ["sold", t("mine.tabSold")],
    ...(groups.removed.length ? [["removed", t("mine.tabRemoved")]] : []),
  ] as [keyof typeof groups, string][];
  const current: keyof typeof groups = tabs.some(([k]) => k === tab) ? (tab as keyof typeof groups) : "active";
  const rows = groups[current];

  return (
    <main className="mx-auto max-w-4xl px-4 py-10">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-3xl font-bold">{t("nav.myListings")}</h1>
        <div className="flex flex-wrap items-center gap-2">
          <Link href="/dashboard/promotions" className="inline-flex h-10 items-center gap-1.5 rounded-full border border-[var(--line)] bg-white px-4 text-sm font-semibold hover:bg-slate-50"><Sparkles className="h-4 w-4" aria-hidden />{t("mine.promotions")}</Link>
          <Link href="/dashboard/analytics" className="inline-flex h-10 items-center gap-1.5 rounded-full border border-[var(--line)] bg-white px-4 text-sm font-semibold hover:bg-slate-50"><BarChart3 className="h-4 w-4" aria-hidden />{t("mine.analytics")}</Link>
          <Link href="/listings/new" className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[var(--tea)] px-5 text-sm font-semibold text-white hover:bg-[var(--tea-dark)]"><Plus className="h-4 w-4" aria-hidden />{t("mine.newListing")}</Link>
        </div>
      </div>

      <div role="tablist" aria-label={t("mine.statusLabel")} className="mb-5 flex gap-1 overflow-x-auto border-b border-[var(--line)]">
        {tabs.map(([key, label]) => (
          <Link key={key} href={`/dashboard?tab=${key}`} role="tab" aria-selected={current === key}
            className={`-mb-px shrink-0 border-b-2 px-4 py-2.5 text-sm font-medium ${current === key ? "border-[var(--tea)] text-[var(--tea)]" : "border-transparent text-slate-600 hover:text-[var(--ink)]"}`}>
            {label} <span className="text-slate-400">({groups[key].length})</span>
          </Link>
        ))}
      </div>

      {rows.length === 0 ? (
        current === "active" ? <EmptyState title={t("mine.noActiveTitle")} text={t("mine.noActiveText")} href="/listings/new" cta={t("home.sellItem")} />
        : <EmptyState title={t("mine.noneHere")} text={current === "sold" ? t("mine.noSold") : t("mine.nothingHere")} />
      ) : (
        <ul className="space-y-3">
          {rows.map((l) => {
            const cover = [...l.listing_images].sort((a, b) => a.position - b.position)[0];
            return (
              <li key={l.id} className="flex gap-4 rounded-xl border border-[var(--line)] bg-white p-3.5">
                <div className="h-24 w-24 shrink-0 overflow-hidden rounded-lg bg-slate-100">
                  {cover ? <img src={publicImageUrl(cover.storage_path)} alt="" className="h-full w-full object-cover" /> : <div className="flex h-full items-center justify-center text-slate-300"><ImageOff className="h-6 w-6" aria-label={t("listing.noPhoto")} /></div>}
                </div>
                <div className="min-w-0 flex-1 space-y-2">
                  <div>
                    {l.status === "removed" ? <p className="truncate font-medium">{l.title}</p> : <Link href={`/listings/${l.id}`} className="block truncate font-medium hover:underline">{l.title}</Link>}
                    <p className="font-display font-bold">{formatLKR(l.price, locale)}</p>
                    <p className="text-xs text-slate-500">
                      {l.status === "sold" && l.sold_at ? t("mine.soldAgo", { ago: timeAgo(l.sold_at, locale) }) : t("mine.postedAgo", { ago: timeAgo(l.created_at, locale) })}
                      {l.status === "removed" && ` · ${t("mine.removedNote")}`}
                      {l.status === "pending_review" && ` · ${t("mine.reviewNote")}`}
                    </p>
                  </div>
                  <ListingActions id={l.id} status={l.status} />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}
