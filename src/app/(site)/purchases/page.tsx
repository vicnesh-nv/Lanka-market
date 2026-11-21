import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { formatLKR } from "@/lib/utils";
import EmptyState from "@/components/listings/EmptyState";
import Stars from "@/components/reviews/Stars";

export const metadata = { title: "My purchases · LankaMarket", robots: { index: false, follow: false } };
const isReviewExpired = (createdAt: string) =>
  Date.now() - new Date(createdAt).getTime() > 60 * 24 * 3600 * 1000;

export default async function PurchasesPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/purchases");

  const { data } = await supabase
    .from("transactions").select("id, seller_id, listing_title, price, status, created_at")
    .eq("buyer_id", user.id).order("created_at", { ascending: false }).limit(50);
  const rows = data ?? [];
  const ids = rows.map((t) => t.id as string);
  const sellerIds = [...new Set(rows.map((t) => t.seller_id as string))];

  const [{ data: reviews }, { data: sellers }] = await Promise.all([
    ids.length ? supabase.from("reviews").select("transaction_id, rating").in("transaction_id", ids) : Promise.resolve({ data: [] }),
    sellerIds.length ? supabase.from("profiles").select("id, full_name").in("id", sellerIds) : Promise.resolve({ data: [] }),
  ]);
  const ratingOf = new Map((reviews ?? []).map((r) => [r.transaction_id as string, r.rating as number]));
  const nameOf = new Map((sellers ?? []).map((s) => [s.id as string, s.full_name as string]));

  return (
    <main className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="font-display text-3xl font-bold">My purchases</h1>
      <p className="mb-6 mt-1.5 text-slate-600">Items sellers have recorded as sold to you. You can review each one.</p>
      {rows.length === 0 ? (
        <EmptyState title="No purchases yet" text="When a seller marks an item as sold to you, it will appear here so you can leave a review." href="/browse" cta="Browse listings" />
      ) : (
        <ul className="space-y-3">
          {rows.map((t) => {
            const rating = ratingOf.get(t.id);
            const expired = isReviewExpired(t.created_at);

            return (
              <li key={t.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--line)] bg-white p-4">
                <div className="min-w-0">
                  <p className="truncate font-medium">{t.listing_title}</p>
                  <p className="text-sm text-slate-600">{formatLKR(t.price)} · from <Link href={`/sellers/${t.seller_id}`} className="hover:underline">{nameOf.get(t.seller_id) || "the seller"}</Link></p>
                </div>
                <div className="text-sm">
                  {rating ? <span className="flex items-center gap-2 text-slate-600">Reviewed <Stars value={rating} /></span>
                    : t.status === "completed" && !expired ? <Link href={`/review/${t.id}`} className="inline-flex h-9 items-center rounded-lg bg-[var(--tea)] px-4 font-semibold text-white hover:bg-[var(--tea-dark)]">Leave a review</Link>
                    : <span className="text-slate-500">{t.status === "completed" ? "Review window closed" : t.status === "declined" ? "Marked as not yours" : "Cancelled"}</span>}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}
