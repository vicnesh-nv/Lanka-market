import Link from "next/link";
import { notFound } from "next/navigation";
import { getAdmin, one, shortDate } from "@/lib/admin";
import { formatLKR } from "@/lib/utils";
import ActionButton from "@/components/admin/ActionButton";
import RecordPaymentButton from "@/components/admin/RecordPaymentButton";
import PromotionSettings from "@/components/admin/PromotionSettings";
import { endPromotion } from "@/app/admin/promotions/actions";

export const metadata = { robots: { index: false, follow: false } };
const TABS = [["awaiting", "Awaiting payment"], ["active", "Running"], ["history", "History"], ["settings", "Packages and settings"]] as const;

type L = { id: string; title: string; status: string };
type P = { id: string; listing_id: string | null; listing_title: string; seller_id: string; package_name: string; days: number; price_lkr: number; reference_code: string; status: string; starts_at: string | null; ends_at: string | null; created_at: string; listings: L | L[] | null };
const COLS = "id, listing_id, listing_title, seller_id, package_name, days, price_lkr, reference_code, status, starts_at, ends_at, created_at, listings(id, title, status)";
const thirtyDaysAgoIso = () => new Date(Date.now() - 30 * 86400000).toISOString();

export default async function AdminPromotions({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const admin = await getAdmin();
  if (!admin) notFound();
  const sp = await searchParams;
  const tab = TABS.some(([k]) => k === sp.tab) ? (sp.tab as (typeof TABS)[number][0]) : "awaiting";
  const db = admin.supabase;
  const nowIso = new Date().toISOString();
 const since = thirtyDaysAgoIso();


  const [awaiting, running, revenue] = await Promise.all([
    db.from("listing_promotions").select("id", { count: "exact", head: true }).eq("status", "awaiting_payment"),
    db.from("listing_promotions").select("id", { count: "exact", head: true }).eq("status", "active").lte("starts_at", nowIso).gt("ends_at", nowIso),
    db.from("promotion_payments").select("amount_lkr").eq("status", "verified").gte("created_at", since),
  ]);
  const revenue30 = (revenue.data ?? []).reduce((s, r) => s + Number(r.amount_lkr), 0);

  const names = async (ids: string[]) => {
    if (!ids.length) return new Map<string, string>();
    const { data } = await db.from("profiles").select("id, full_name").in("id", [...new Set(ids)]);
    return new Map((data ?? []).map((p) => [p.id as string, p.full_name as string]));
  };
  const card = "space-y-2 rounded-xl border border-[var(--line)] bg-white p-4";
  const empty = (t: string) => <p className="rounded-xl border border-dashed border-[var(--line)] bg-white px-6 py-12 text-center text-slate-600">{t}</p>;
  const title = (p: P) => { const l = one(p.listings); return l && l.status === "active" ? <Link href={`/listings/${l.id}`} className="font-medium hover:underline">{p.listing_title}</Link> : <span className="font-medium">{p.listing_title}</span>; };
  let body: React.ReactNode = null;

  if (tab === "awaiting") {
    const { data } = await db.from("listing_promotions").select(COLS).eq("status", "awaiting_payment").order("created_at").limit(50);
    const rows = (data ?? []) as P[];
    const who = await names(rows.map((r) => r.seller_id));
    body = rows.length === 0 ? empty("No requests waiting for payment.") : (
      <ul className="space-y-3">
        {rows.map((p) => (
          <li key={p.id} className={card}>
            <p className="text-sm">{title(p)} · <Link href={`/sellers/${p.seller_id}`} className="hover:underline">{who.get(p.seller_id) || "(no name)"}</Link></p>
            <p className="text-sm text-slate-600">{p.package_name} ({p.days} days) · <strong>{formatLKR(p.price_lkr)}</strong> due · reference <strong className="font-mono">{p.reference_code}</strong> · requested {shortDate(p.created_at)}</p>
            {one(p.listings)?.status !== "active" && <p className="text-xs text-[var(--danger)]">This listing is no longer active, so a payment can&apos;t be activated. Cancel the request.</p>}
            <div className="flex flex-wrap gap-2">
              {one(p.listings)?.status === "active" && <RecordPaymentButton promotionId={p.id} due={Number(p.price_lkr)} />}
              <ActionButton label="Cancel request" action={endPromotion.bind(null, p.id, null)} confirmText="Cancel this request?" />
            </div>
          </li>
        ))}
      </ul>
    );
  }

  if (tab === "active") {
    const { data } = await db.from("listing_promotions").select(COLS).eq("status", "active").gt("ends_at", nowIso).order("ends_at").limit(60);
    const rows = (data ?? []) as P[];
    const who = await names(rows.map((r) => r.seller_id));
    body = rows.length === 0 ? empty("Nothing is featured right now.") : (
      <ul className="space-y-3">
        {rows.map((p) => (
          <li key={p.id} className={card}>
            <p className="text-sm">{title(p)} · <Link href={`/sellers/${p.seller_id}`} className="hover:underline">{who.get(p.seller_id) || "(no name)"}</Link></p>
            <p className="text-sm text-slate-600">{p.package_name} · {new Date(p.starts_at as string) > new Date() ? `starts ${shortDate(p.starts_at as string)}` : "featured now"} · ends {shortDate(p.ends_at as string)} · ref <span className="font-mono">{p.reference_code}</span></p>
            <ActionButton label="End early and refund" danger confirmText="End this promotion and mark the payment refunded?" action={endPromotion.bind(null, p.id, null)} />
          </li>
        ))}
      </ul>
    );
  }

  if (tab === "history") {
    const { data } = await db.from("listing_promotions").select(COLS).or(`status.in.(cancelled,refunded),and(status.eq.active,ends_at.lte.${nowIso})`).order("created_at", { ascending: false }).limit(50);
    const rows = (data ?? []) as P[];
    const who = await names(rows.map((r) => r.seller_id));
    body = rows.length === 0 ? empty("No past promotions yet.") : (
      <ul className="divide-y divide-[var(--line)] rounded-xl border border-[var(--line)] bg-white">
        {rows.map((p) => (
          <li key={p.id} className="px-4 py-3 text-sm">
            <p>{title(p)} · {who.get(p.seller_id) || "(no name)"}</p>
            <p className="text-slate-600">{p.package_name} · {formatLKR(p.price_lkr)} · {p.status === "active" ? `expired ${shortDate(p.ends_at as string)}` : p.status === "refunded" ? "ended early, refunded" : "cancelled"} · <span className="font-mono">{p.reference_code}</span></p>
          </li>
        ))}
      </ul>
    );
  }

  if (tab === "settings") {
    const [{ data: pkgs }, { data: st }] = await Promise.all([
      db.from("promotion_packages").select("id, name, days, price_lkr, sort_order, is_active").order("sort_order"),
      db.from("app_settings").select("key, value").in("key", ["homepage_featured_slots", "search_featured_slots", "promotion_payment_instructions"]),
    ]);
    const get = (k: string, d: string) => st?.find((s) => s.key === k)?.value ?? d;
    body = (
      <PromotionSettings
        packages={(pkgs ?? []).map((p) => ({ ...p, price_lkr: Number(p.price_lkr) }))}
        settings={{ homepage: get("homepage_featured_slots", "8"), search: get("search_featured_slots", "4"), instructions: get("promotion_payment_instructions", "") }}
      />
    );
  }

  return (
    <>
      <ul className="mb-5 grid grid-cols-3 gap-3">
        <li className="rounded-xl border border-[var(--line)] bg-white p-4"><p className="font-display text-2xl font-bold">{awaiting.count ?? 0}</p><p className="text-sm text-slate-600">Awaiting payment</p></li>
        <li className="rounded-xl border border-[var(--line)] bg-white p-4"><p className="font-display text-2xl font-bold">{running.count ?? 0}</p><p className="text-sm text-slate-600">Featured now</p></li>
        <li className="rounded-xl border border-[var(--line)] bg-white p-4"><p className="font-display text-2xl font-bold">{formatLKR(revenue30)}</p><p className="text-sm text-slate-600">Received, last 30 days</p></li>
      </ul>
      <div role="tablist" aria-label="Promotions" className="mb-5 flex flex-wrap gap-1">
        {TABS.map(([k, label]) => (
          <Link key={k} role="tab" aria-selected={tab === k} href={`/admin/promotions?tab=${k}`} className={`rounded-full px-3.5 py-1.5 text-sm font-medium ${tab === k ? "bg-[var(--tea)] text-white" : "border border-[var(--line)] bg-white hover:bg-slate-50"}`}>
            {label}{k === "awaiting" && (awaiting.count ?? 0) > 0 && <span className="ml-1.5 opacity-80">({awaiting.count})</span>}
          </Link>
        ))}
      </div>
      {body}
    </>
  );
}
