/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { redirect } from "next/navigation";
import { Eye, Heart, ImageOff, MessageCircle, Package, CheckCircle2 } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { formatLKR, publicImageUrl } from "@/lib/utils";
import { BarChart, LineChart } from "@/components/analytics/Charts";
import EmptyState from "@/components/listings/EmptyState";

export const metadata = { title: "Analytics · LankaMarket", robots: { index: false, follow: false } };

type Dash = {
  days: number; tracking_since: string | null; active_listings: number; sold_listings: number;
  views: number; views_prev: number; favorites_total: number; favorites_period: number; enquiries: number; enquiries_prev: number;
  daily: { day: string; views: number }[];
  monthly: { month: string; label: string; listed: number; sold: number; views: number; enquiries: number }[];
  top: { id: string; title: string; price: number; status: string; cover: string | null; views: number; favorites: number; enquiries: number }[];
};

const n = (v: number) => v.toLocaleString("en-LK");
const shortDay = (iso: string) => new Date(iso + "T00:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });

function Trend({ now, prev }: { now: number; prev: number }) {
  if (now === 0 && prev === 0) return <span className="text-xs text-slate-500">No activity yet</span>;
  if (prev === 0) return <span className="text-xs font-medium text-[var(--tea)]">New activity</span>;
  const pct = Math.round(((now - prev) / prev) * 100);
  if (pct === 0) return <span className="text-xs text-slate-500">Same as the period before</span>;
  return <span className={`text-xs font-medium ${pct > 0 ? "text-[var(--tea)]" : "text-[var(--danger)]"}`}>{pct > 0 ? "▲" : "▼"} {Math.abs(pct)}% vs the period before</span>;
}

function Stat({ icon: Icon, label, value, sub }: { icon: typeof Eye; label: string; value: string; sub: React.ReactNode }) {
  return (
    <li className="rounded-xl border border-[var(--line)] bg-white p-4">
      <p className="flex items-center gap-2 text-sm text-slate-600"><Icon className="h-4 w-4" aria-hidden />{label}</p>
      <p className="font-display mt-1 text-3xl font-bold">{value}</p>
      <p className="mt-0.5">{sub}</p>
    </li>
  );
}

export default async function AnalyticsPage({ searchParams }: { searchParams: Promise<{ range?: string }> }) {
  const sp = await searchParams;
  const range = [7, 30, 90].includes(Number(sp.range)) ? Number(sp.range) : 30;

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/dashboard/analytics");

  // The database function only ever reads the logged-in seller's own rows.
  const { data, error } = await supabase.rpc("seller_dashboard", { p_days: range });
  if (error || !data) {
    return (
      <main className="mx-auto max-w-4xl px-4 py-10">
        <EmptyState title="Couldn't load your analytics" text="Check that upgrade_06_analytics.sql has been run, then refresh the page." />
      </main>
    );
  }
  const d = data as Dash;
  const noListings = d.active_listings + d.sold_listings === 0;
  const maxTopViews = Math.max(1, ...d.top.map((t) => t.views));
  const tab = (r: number) => `rounded-full px-3.5 py-1.5 text-sm font-medium ${range === r ? "bg-[var(--tea)] text-white" : "border border-[var(--line)] bg-white hover:bg-slate-50"}`;
  const card = "rounded-xl border border-[var(--line)] bg-white p-5";

  return (
    <main className="mx-auto max-w-5xl px-4 py-10">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link href="/dashboard" className="text-sm font-medium text-[var(--tea)] hover:underline">← My listings</Link>
          <h1 className="font-display text-3xl font-bold">Analytics</h1>
        </div>
        <nav aria-label="Time range" className="flex gap-1">
          {[7, 30, 90].map((r) => <Link key={r} href={`/dashboard/analytics?range=${r}`} aria-current={range === r ? "true" : undefined} className={tab(r)}>{r} days</Link>)}
        </nav>
      </div>

      {noListings ? (
        <EmptyState title="Nothing to analyse yet" text="Post your first listing and its views, saves and enquiries will show up here." href="/listings/new" cta="Sell an item" />
      ) : (
        <div className="space-y-6">
          <ul className="grid grid-cols-2 gap-3 lg:grid-cols-5">
            <Stat icon={Package} label="Active listings" value={n(d.active_listings)} sub={<span className="text-xs text-slate-500">On sale right now</span>} />
            <Stat icon={CheckCircle2} label="Sold" value={n(d.sold_listings)} sub={<span className="text-xs text-slate-500">All time</span>} />
            <Stat icon={Eye} label={`Views, ${range} days`} value={n(d.views)} sub={<Trend now={d.views} prev={d.views_prev} />} />
            <Stat icon={Heart} label="Saved by buyers" value={n(d.favorites_total)} sub={<span className="text-xs text-slate-500">{d.favorites_period > 0 ? `+${n(d.favorites_period)} in ${range} days` : "No new saves lately"}</span>} />
            <Stat icon={MessageCircle} label={`Enquiries, ${range} days`} value={n(d.enquiries)} sub={<Trend now={d.enquiries} prev={d.enquiries_prev} />} />
          </ul>

          <section className={card} aria-labelledby="views-h">
            <h2 id="views-h" className="font-display mb-1 text-xl font-bold">Views per day</h2>
            <p className="mb-3 text-sm text-slate-500">
              {d.tracking_since ? `Counting since ${shortDay(d.tracking_since)}.` : "Views will start to appear as people visit your listings."} Each visitor counts once per listing per day, and your own visits are ignored.
            </p>
            <LineChart title={`Views per day, last ${range} days`} valueLabel="Views" data={d.daily.map((p) => ({ label: shortDay(p.day), value: p.views }))} />
          </section>

          <div className="grid gap-6 md:grid-cols-2">
            <section className={card} aria-labelledby="lst-h">
              <h2 id="lst-h" className="font-display mb-3 text-xl font-bold">Listings posted and sold</h2>
              <BarChart title="Listings posted and sold per month, last 6 months" series={[{ name: "Posted", color: "var(--tea)" }, { name: "Sold", color: "var(--saffron)" }]}
                data={d.monthly.map((m) => ({ label: m.label, values: [m.listed, m.sold] }))} />
            </section>
            <section className={card} aria-labelledby="enq-h">
              <h2 id="enq-h" className="font-display mb-3 text-xl font-bold">Enquiries per month</h2>
              <BarChart title="Enquiries per month, last 6 months" series={[{ name: "Enquiries", color: "#0ea5e9" }]}
                data={d.monthly.map((m) => ({ label: m.label, values: [m.enquiries] }))} />
            </section>
          </div>

          <section className={card} aria-labelledby="mon-h">
            <h2 id="mon-h" className="font-display mb-3 text-xl font-bold">Monthly performance</h2>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[420px] text-left text-sm">
                <thead className="border-b border-[var(--line)] text-slate-500"><tr><th className="py-2 font-medium">Month</th><th className="py-2 font-medium">Posted</th><th className="py-2 font-medium">Sold</th><th className="py-2 font-medium">Views</th><th className="py-2 font-medium">Enquiries</th></tr></thead>
                <tbody>{[...d.monthly].reverse().map((m) => (
                  <tr key={m.month} className="border-b border-[var(--line)] last:border-0"><td className="py-2 font-medium">{m.label} {m.month.slice(0, 4)}</td><td className="py-2">{n(m.listed)}</td><td className="py-2">{n(m.sold)}</td><td className="py-2">{n(m.views)}</td><td className="py-2">{n(m.enquiries)}</td></tr>
                ))}</tbody>
              </table>
            </div>
          </section>

          <section className={card} aria-labelledby="top-h">
            <h2 id="top-h" className="font-display mb-3 text-xl font-bold">Most popular listings</h2>
            <ol className="space-y-3">
              {d.top.map((t, i) => (
                <li key={t.id} className="flex items-center gap-3">
                  <span className="w-5 text-center text-sm font-semibold text-slate-400">{i + 1}</span>
                  <div className="h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-slate-100">
                    {t.cover ? <img src={publicImageUrl(t.cover)} alt="" className="h-full w-full object-cover" /> : <div className="flex h-full items-center justify-center text-slate-300"><ImageOff className="h-5 w-5" aria-label="No photo" /></div>}
                  </div>
                  <div className="min-w-0 flex-1">
                    <Link href={`/listings/${t.id}`} className="block truncate font-medium hover:underline">{t.title}{t.status === "sold" && <span className="ml-2 rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">Sold</span>}</Link>
                    <p className="text-xs text-slate-500">{formatLKR(t.price)} · {n(t.favorites)} saves · {n(t.enquiries)} enquiries</p>
                    <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-100" aria-hidden><div className="h-full rounded-full bg-[var(--tea)]" style={{ width: `${(t.views / maxTopViews) * 100}%` }} /></div>
                  </div>
                  <p className="w-20 shrink-0 text-right text-sm"><strong>{n(t.views)}</strong> <span className="text-slate-500">views</span></p>
                </li>
              ))}
            </ol>
            <p className="mt-3 text-xs text-slate-500">Ranked by views in the last {range} days, then saves and enquiries.</p>
          </section>
        </div>
      )}
    </main>
  );
}
