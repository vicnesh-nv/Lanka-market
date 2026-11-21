import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { formatLKR } from "@/lib/utils";
import PromoteForm from "@/components/promotions/PromoteForm";
import ActionButton from "@/components/admin/ActionButton";
import { cancelPromotionRequest } from "@/app/promotions/actions";

export const metadata = { title: "Promotions · LankaMarket", robots: { index: false, follow: false } };

type Promo = { id: string; listing_id: string | null; listing_title: string; package_name: string; days: number; price_lkr: number; reference_code: string; status: string; paid_at: string | null; starts_at: string | null; ends_at: string | null; created_at: string };
const date = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

function describe(p: Promo): { label: string; tone: string; detail: string } {
  const now = Date.now();
  if (p.status === "awaiting_payment") return { label: "Awaiting payment", tone: "bg-amber-50 text-amber-800", detail: "Not featured yet" };
  if (p.status === "cancelled") return { label: "Cancelled", tone: "bg-slate-100 text-slate-600", detail: "" };
  if (p.status === "refunded") return { label: "Ended early", tone: "bg-slate-100 text-slate-600", detail: "Payment refunded" };
  const start = new Date(p.starts_at as string).getTime(), end = new Date(p.ends_at as string).getTime();
  if (end <= now) return { label: "Expired", tone: "bg-slate-100 text-slate-600", detail: `Ended ${date(p.ends_at as string)}` };
  if (start > now) return { label: "Scheduled", tone: "bg-sky-50 text-sky-800", detail: `Starts ${date(p.starts_at as string)}, ends ${date(p.ends_at as string)}` };
  return { label: "Featured now", tone: "bg-emerald-50 text-[var(--tea-dark)]", detail: `Until ${date(p.ends_at as string)}` };
}

export default async function PromotionsPage({ searchParams }: { searchParams: Promise<{ listing?: string }> }) {
  const sp = await searchParams;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/dashboard/promotions");

  const [{ data: listings }, { data: packages }, { data: promos }, { data: instr }] = await Promise.all([
    supabase.from("listings").select("id, title").eq("seller_id", user.id).eq("status", "active").order("created_at", { ascending: false }),
    supabase.from("promotion_packages").select("id, name, days, price_lkr").eq("is_active", true).order("sort_order"),
    supabase.from("listing_promotions").select("id, listing_id, listing_title, package_name, days, price_lkr, reference_code, status, paid_at, starts_at, ends_at, created_at").eq("seller_id", user.id).order("created_at", { ascending: false }).limit(50),
    supabase.from("app_settings").select("value").eq("key", "promotion_payment_instructions").maybeSingle(),
  ]);
  const rows = (promos ?? []) as Promo[];
  const ids = rows.map((p) => p.id);
  const { data: pays } = ids.length ? await supabase.from("promotion_payments").select("promotion_id, amount_lkr, reference, created_at, status").in("promotion_id", ids) : { data: [] };
  const payOf = new Map((pays ?? []).filter((p) => p.status === "verified").map((p) => [p.promotion_id as string, p]));
  const card = "space-y-4 rounded-xl border border-[var(--line)] bg-white p-5";

  return (
    <main className="mx-auto max-w-3xl px-4 py-10">
      <Link href="/dashboard" className="text-sm font-medium text-[var(--tea)] hover:underline">← My listings</Link>
      <h1 className="font-display text-3xl font-bold">Promote a listing</h1>
      <p className="mb-6 mt-1.5 text-slate-600">Posting is always free. A featured listing gets a <strong>Featured</strong> badge, a spot on the homepage, and appears above other results when people search.</p>

      <div className="space-y-6">
        <section className={card} aria-labelledby="new-h">
          <h2 id="new-h" className="font-display text-xl font-bold">New promotion</h2>
          <PromoteForm listings={listings ?? []} packages={(packages ?? []).map((p) => ({ ...p, price_lkr: Number(p.price_lkr) }))} initialListing={sp.listing ?? ""} />
        </section>

        <section aria-labelledby="my-h">
          <h2 id="my-h" className="font-display mb-3 text-xl font-bold">Your promotions</h2>
          {rows.length === 0 ? (
            <p className="rounded-xl border border-dashed border-[var(--line)] bg-white px-6 py-10 text-center text-slate-600">No promotions yet.</p>
          ) : (
            <ul className="space-y-3">
              {rows.map((p) => {
                const d = describe(p);
                const pay = payOf.get(p.id);
                return (
                  <li key={p.id} className="space-y-2 rounded-xl border border-[var(--line)] bg-white p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="min-w-0 truncate font-medium">{p.listing_id ? <Link href={`/listings/${p.listing_id}`} className="hover:underline">{p.listing_title}</Link> : p.listing_title}</p>
                      <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${d.tone}`}>{d.label}</span>
                    </div>
                    <p className="text-sm text-slate-600">{p.package_name} · {formatLKR(p.price_lkr)}{d.detail && ` · ${d.detail}`}</p>
                    {p.status === "awaiting_payment" && (
                      <div className="space-y-2 rounded-lg bg-amber-50 px-3.5 py-3 text-sm text-amber-950">
                        <p>Pay <strong>{formatLKR(p.price_lkr)}</strong> and quote this reference: <strong className="font-mono tracking-wide">{p.reference_code}</strong></p>
                        <p className="whitespace-pre-line break-words">{instr?.value || "Our team will contact you with payment details shortly."}</p>
                        <p className="text-xs">Your listing is featured only after we receive and record your payment.</p>
                        <ActionButton label="Cancel request" action={cancelPromotionRequest.bind(null, p.id)} confirmText="Cancel this request?" />
                      </div>
                    )}
                    {pay && <p className="text-xs text-slate-500">Payment of {formatLKR(Number(pay.amount_lkr))} received on {date(pay.created_at)} (ref {pay.reference}). Reference code {p.reference_code}.</p>}
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </main>
  );
}
