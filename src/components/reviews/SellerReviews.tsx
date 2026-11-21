import { BadgeCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getViewerFavorites } from "@/lib/favorites";
import Avatar from "@/components/layout/Avatar";
import Stars from "./Stars";
import ReportReviewButton from "./ReportReviewButton";

const date = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

export default async function SellerReviews({ sellerId }: { sellerId: string }) {
  const supabase = await createClient();
  const viewer = await getViewerFavorites(); // cached per request; we only need who is looking

  const [{ data: stats }, { data: reviews }] = await Promise.all([
    supabase.from("seller_stats").select("review_count, rating_avg, completed_sales").eq("seller_id", sellerId).maybeSingle(),
    supabase.from("reviews").select("id, rating, body, listing_title, created_at, buyer_id")
      .eq("seller_id", sellerId).eq("status", "published").order("created_at", { ascending: false }).limit(20),
  ]);
  const rows = reviews ?? [];
  const ids = [...new Set(rows.map((r) => r.buyer_id as string))];
  const { data: people } = ids.length ? await supabase.from("profiles").select("id, full_name, avatar_url").in("id", ids) : { data: [] };
  const byId = new Map((people ?? []).map((p) => [p.id as string, p]));

  return (
    <section id="reviews" className="mt-10 scroll-mt-24">
      <h2 className="font-display mb-1 text-2xl font-bold">Reviews</h2>
      {stats && stats.review_count > 0 ? (
        <p className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-slate-600">
          <Stars value={Number(stats.rating_avg)} size={18} />
          <span><strong className="text-[var(--ink)]">{Number(stats.rating_avg).toFixed(1)}</strong> from {stats.review_count} review{stats.review_count === 1 ? "" : "s"}</span>
          <span>· {stats.completed_sales} completed sale{stats.completed_sales === 1 ? "" : "s"}</span>
        </p>
      ) : (
        <p className="mb-4 text-sm text-slate-600">No reviews yet. Only buyers who completed a purchase can leave one.</p>
      )}
      <ul className="space-y-3">
        {rows.map((r) => {
          const who = byId.get(r.buyer_id);
          return (
            <li key={r.id} className="rounded-xl border border-[var(--line)] bg-white p-4">
              <div className="flex items-center gap-3">
                <Avatar name={who?.full_name ?? ""} url={who?.avatar_url ?? null} size={36} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{who?.full_name || "LankaMarket user"}</p>
                  <p className="flex items-center gap-2 text-xs text-slate-500"><Stars value={r.rating} size={14} />{date(r.created_at)}</p>
                </div>
              </div>
              {r.body && <p className="mt-2 whitespace-pre-line break-words text-[15px] text-slate-700">{r.body}</p>}
              <div className="mt-2 flex items-center justify-between gap-3">
                <p className="flex items-center gap-1 text-xs text-[var(--tea)]"><BadgeCheck className="h-3.5 w-3.5" aria-hidden />Verified purchase: {r.listing_title}</p>
                {viewer.userId !== r.buyer_id && <ReportReviewButton reviewId={r.id} loggedIn={!!viewer.userId} />}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
