import { Star } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getI18n } from "@/lib/i18n/server";

export default async function RatingBadge({ sellerId }: { sellerId: string }) {
  const { t, tp, locale } = await getI18n();
  const supabase = await createClient();
  const { data } = await supabase.from("seller_stats").select("review_count, rating_avg").eq("seller_id", sellerId).maybeSingle();
  if (!data || data.review_count === 0) return <span className="block text-xs text-slate-500">{t("rating.none")}</span>;
  return (
    <span className="mt-0.5 flex items-center gap-1 text-sm">
      <Star className="h-4 w-4 fill-[var(--saffron)] text-[var(--saffron)]" aria-hidden />
      <span className="font-semibold">{Number(data.rating_avg).toLocaleString(locale === "en" ? "en-LK" : locale === "si" ? "si-LK" : "ta-LK", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}</span>
      <span className="text-slate-500">{tp("rating.count", data.review_count)}</span>
    </span>
  );
}
