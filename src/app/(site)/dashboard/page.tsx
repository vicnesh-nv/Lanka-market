/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { redirect } from "next/navigation";
import { BarChart3, ImageOff, Plus, Sparkles } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { formatLKR, publicImageUrl, timeAgo } from "@/lib/utils";
import ListingActions from "@/components/listings/ListingActions";
import EmptyState from "@/components/listings/EmptyState";

export const metadata = { title: "My listings · LankaMarket" };

type Row = {
  id: string; title: string; price: number; status: "active" | "sold" | "removed" | "pending_review"; created_at: string; sold_at: string | null;
  listing_images: { storage_path: string; position: number }[];
};

export default async function DashboardPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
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
  const tabs = [["active", "Active"], ...(groups.pending.length ? [["pending", "Under review"]] : []), ["sold", "Sold"], ...(groups.removed.length ? [["removed", "Removed"]] : [])] as [keyof typeof groups, string][];
  const current: keyof typeof groups = tabs.some(([k]) => k === tab) ? (tab as keyof typeof groups) : "active";
  const rows = groups[current];

  return (
    <main className="mx-auto max-w-4xl px-4 py-8 sm:py-10">
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="font-display text-3xl font-bold">My listings</h1>
        <div className="flex flex-wrap items-center gap-2">
          <Link href="/dashboard/promotions" className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[var(--line)] bg-white px-3.5 text-xs font-semibold hover:bg-slate-50 sm:h-10 sm:px-4 sm:text-sm"><Sparkles className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden />Promotions</Link>
          <Link href="/dashboard/analytics" className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[var(--line)] bg-white px-3.5 text-xs font-semibold hover:bg-slate-50 sm:h-10 sm:px-4 sm:text-sm"><BarChart3 className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden />Analytics</Link>
          <Link href="/listings/new" className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[var(--tea)] px-4 text-xs font-semibold text-white hover:bg-[var(--tea-dark)] sm:h-10 sm:px-5 sm:text-sm"><Plus className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden />New listing</Link>
        </div>
      </div>

      <div role="tablist" aria-label="Listing status" className="mb-5 flex gap-1 overflow-x-auto border-b border-[var(--line)]">
        {tabs.map(([key, label]) => (
          <Link key={key} href={`/dashboard?tab=${key}`} role="tab" aria-selected={current === key}
            className={`-mb-px shrink-0 whitespace-nowrap border-b-2 px-3.5 py-2.5 text-sm font-medium sm:px-4 ${current === key ? "border-[var(--tea)] text-[var(--tea)]" : "border-transparent text-slate-600 hover:text-[var(--ink)]"}`}>
            {label} <span className="text-slate-400">({groups[key].length})</span>
          </Link>
        ))}
      </div>

      {rows.length === 0 ? (
        current === "active" ? <EmptyState title="No active listings" text="List something you no longer need and reach buyers across Sri Lanka." href="/listings/new" cta="Sell an item" />
        : <EmptyState title={`No ${current} listings`} text={current === "sold" ? "Items you mark as sold will appear here." : "Nothing here."} />
      ) : (
        <ul className="space-y-3">
          {rows.map((l) => {
            const cover = [...l.listing_images].sort((a, b) => a.position - b.position)[0];
            return (
              <li key={l.id} className="flex gap-3.5 rounded-xl border border-[var(--line)] bg-white p-3.5 sm:gap-4">
                <div className="h-20 w-20 shrink-0 overflow-hidden rounded-lg bg-slate-100 sm:h-24 sm:w-24">
                  {cover ? <img src={publicImageUrl(cover.storage_path)} alt="" className="h-full w-full object-cover" /> : <div className="flex h-full items-center justify-center text-slate-300"><ImageOff className="h-6 w-6" aria-label="No photo" /></div>}
                </div>
                <div className="min-w-0 flex-1 space-y-2">
                  <div>
                    {l.status === "removed" ? <p className="truncate font-medium">{l.title}</p> : <Link href={`/listings/${l.id}`} className="block truncate font-medium hover:underline">{l.title}</Link>}
                    <p className="font-display font-bold">{formatLKR(l.price)}</p>
                    <p className="text-xs text-slate-500">
                      {l.status === "sold" && l.sold_at ? `Sold ${timeAgo(l.sold_at)}` : `Posted ${timeAgo(l.created_at)}`}
                      {l.status === "removed" && " · Removed by a moderator for breaking the rules"}
                      {l.status === "pending_review" && " · Waiting for a quick review before it goes live"}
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
