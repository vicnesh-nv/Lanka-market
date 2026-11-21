import Link from "next/link";
import { notFound } from "next/navigation";
import { getAdmin, one, shortDate } from "@/lib/admin";
import { dismissReviewReport, hideReview, restoreReview } from "@/app/admin/reviews/actions";
import { REVIEW_REPORT_REASONS } from "@/lib/validation/reviews";
import ActionButton from "@/components/admin/ActionButton";
import StatusBadge from "@/components/admin/StatusBadge";
import Stars from "@/components/reviews/Stars";

type Rev = { id: string; rating: number; body: string | null; status: string; seller_id: string; buyer_id: string; listing_title: string };
type Report = { id: string; reason: keyof typeof REVIEW_REPORT_REASONS; details: string | null; created_at: string; reporter_id: string; reviews: Rev | Rev[] | null };

export default async function AdminReviews({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const admin = await getAdmin();
  if (!admin) notFound();
  const tab = (await searchParams).tab === "hidden" ? "hidden" : "open";

  let reports: Report[] = [];
  let hidden: Rev[] = [];
  if (tab === "open") {
    const { data } = await admin.supabase
      .from("review_reports").select("id, reason, details, created_at, reporter_id, reviews(id, rating, body, status, seller_id, buyer_id, listing_title)")
      .eq("status", "open").order("created_at", { ascending: false }).limit(50);
    reports = (data ?? []) as Report[];
  } else {
    const { data } = await admin.supabase
      .from("reviews").select("id, rating, body, status, seller_id, buyer_id, listing_title").eq("status", "hidden").order("updated_at", { ascending: false }).limit(50);
    hidden = (data ?? []) as Rev[];
  }

  const ids = new Set<string>();
  reports.forEach((r) => { ids.add(r.reporter_id); const v = one(r.reviews); if (v) { ids.add(v.buyer_id); ids.add(v.seller_id); } });
  hidden.forEach((v) => { ids.add(v.buyer_id); ids.add(v.seller_id); });
  const { data: people } = ids.size ? await admin.supabase.from("profiles").select("id, full_name").in("id", [...ids]) : { data: [] };
  const name = (id: string) => (people ?? []).find((p) => p.id === id)?.full_name || "a user";

  const tabCls = (on: boolean) => `rounded-full px-3.5 py-1.5 text-sm font-medium ${on ? "bg-[var(--tea)] text-white" : "border border-[var(--line)] bg-white hover:bg-slate-50"}`;

  return (
    <>
      <div role="tablist" className="mb-5 flex gap-1">
        <Link role="tab" aria-selected={tab === "open"} href="/admin/reviews" className={tabCls(tab === "open")}>Reported</Link>
        <Link role="tab" aria-selected={tab === "hidden"} href="/admin/reviews?tab=hidden" className={tabCls(tab === "hidden")}>Hidden reviews</Link>
      </div>

      {tab === "open" ? (
        reports.length === 0 ? <p className="rounded-xl border border-dashed border-[var(--line)] bg-white px-6 py-12 text-center text-slate-600">No reported reviews.</p> : (
          <ul className="space-y-3">
            {reports.map((r) => {
              const v = one(r.reviews);
              return (
                <li key={r.id} className="space-y-2 rounded-xl border border-[var(--line)] bg-white p-4">
                  <p className="text-sm font-medium">{REVIEW_REPORT_REASONS[r.reason] ?? r.reason}</p>
                  {r.details && <p className="rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-700">&ldquo;{r.details}&rdquo;</p>}
                  {v ? (
                    <div className="rounded-lg border border-[var(--line)] p-3">
                      <p className="flex items-center gap-2 text-sm"><Stars value={v.rating} size={14} /><StatusBadge status={v.status === "hidden" ? "removed" : "active"} /></p>
                      <p className="mt-1 whitespace-pre-line break-words text-sm">{v.body || <span className="text-slate-500">(no written review)</span>}</p>
                      <p className="mt-1 text-xs text-slate-500">By <Link className="hover:underline" href={`/sellers/${v.buyer_id}`}>{name(v.buyer_id)}</Link> about <Link className="hover:underline" href={`/sellers/${v.seller_id}#reviews`}>{name(v.seller_id)}</Link> · {v.listing_title}</p>
                    </div>
                  ) : <p className="text-sm text-slate-500">This review no longer exists.</p>}
                  <p className="text-xs text-slate-500">Reported by {name(r.reporter_id)} on {shortDate(r.created_at)}</p>
                  <div className="flex flex-wrap gap-2">
                    {v && v.status === "published" && <ActionButton label="Hide review" danger confirmText="Hide this review?" action={hideReview.bind(null, v.id)} />}
                    <ActionButton label="Dismiss report" action={dismissReviewReport.bind(null, r.id)} />
                  </div>
                </li>
              );
            })}
          </ul>
        )
      ) : hidden.length === 0 ? <p className="rounded-xl border border-dashed border-[var(--line)] bg-white px-6 py-12 text-center text-slate-600">No hidden reviews.</p> : (
        <ul className="space-y-3">
          {hidden.map((v) => (
            <li key={v.id} className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-[var(--line)] bg-white p-4">
              <div className="min-w-0">
                <Stars value={v.rating} size={14} />
                <p className="mt-1 whitespace-pre-line break-words text-sm">{v.body || <span className="text-slate-500">(no written review)</span>}</p>
                <p className="mt-1 text-xs text-slate-500">By {name(v.buyer_id)} about {name(v.seller_id)} · {v.listing_title}</p>
              </div>
              <ActionButton label="Restore" action={restoreReview.bind(null, v.id)} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
