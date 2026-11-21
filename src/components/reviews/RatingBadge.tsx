import { Star } from "lucide-react";
import { createClient } from "@/lib/supabase/server";

export default async function RatingBadge({ sellerId }: { sellerId: string }) {
  const supabase = await createClient();
  const { data } = await supabase.from("seller_stats").select("review_count, rating_avg").eq("seller_id", sellerId).maybeSingle();
  if (!data || data.review_count === 0) return <span className="block text-xs text-slate-500">No reviews yet</span>;
  return (
    <span className="mt-0.5 flex items-center gap-1 text-sm">
      <Star className="h-4 w-4 fill-[var(--saffron)] text-[var(--saffron)]" aria-hidden />
      <span className="font-semibold">{Number(data.rating_avg).toFixed(1)}</span>
      <span className="text-slate-500">({data.review_count} review{data.review_count === 1 ? "" : "s"})</span>
    </span>
  );
}
