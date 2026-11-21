import Link from "next/link";
import { notFound } from "next/navigation";
import { getAdmin, shortDate } from "@/lib/admin";
import { setListingRemoved } from "@/app/admin/actions";
import { formatLKR } from "@/lib/utils";
import ActionButton from "@/components/admin/ActionButton";
import StatusBadge from "@/components/admin/StatusBadge";
import Pager from "@/components/admin/Pager";

const PAGE_SIZE = 20;
const TABS = [["all", "All"], ["active", "Active"], ["sold", "Sold"], ["removed", "Removed"]] as const;
type Row = {
  id: string;
  title: string;
  price: number;
  status: "active" | "sold" | "removed";
  created_at: string;
  seller_id: string;
};

export default async function AdminListings({ searchParams }: { searchParams: Promise<{ q?: string; status?: string; page?: string }> }) {
  const admin = await getAdmin();
  if (!admin) notFound();
  const sp = await searchParams;
  const q = (sp.q ?? "").trim().slice(0, 80).replace(/[,()%*\\"':]/g, "");
  const status = TABS.some(([k]) => k === sp.status) ? (sp.status as string) : "all";
  const page = Math.max(1, Math.floor(Number(sp.page)) || 1);

  let query = admin.supabase
    .from("listings")
    .select("id, title, price, status, created_at, seller_id", { count: "exact" })
    .order("created_at", { ascending: false })
    .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  if (status !== "all") query = query.eq("status", status);
  if (q) query = query.ilike("title", `%${q}%`);
  const { data, count, error } = await query;
  const rows = (data ?? []) as Row[];

  const sellerIds = [...new Set(rows.map((l) => l.seller_id))];
  const sellerNames: Record<string, string> = {};
  if (sellerIds.length > 0) {
    const { data: sellers } = await admin.supabase
      .from("profiles")
      .select("id, full_name")
      .in("id", sellerIds);
    for (const s of sellers ?? []) {
      sellerNames[s.id] = s.full_name || "Seller";
    }
  }

  const keep: Record<string, string> = {};
  if (q) keep.q = q;
  if (status !== "all") keep.status = status;

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div role="tablist" aria-label="Listing status" className="flex gap-1">
          {TABS.map(([k, label]) => (
            <Link key={k} role="tab" aria-selected={status === k} href={`/admin/listings?${new URLSearchParams({ ...(q ? { q } : {}), ...(k !== "all" ? { status: k } : {}) })}`}
              className={`rounded-full px-3.5 py-1.5 text-sm font-medium ${status === k ? "bg-[var(--tea)] text-white" : "border border-[var(--line)] bg-white hover:bg-slate-50"}`}>{label}</Link>
          ))}
        </div>
        <form role="search" className="flex gap-2">
          {status !== "all" && <input type="hidden" name="status" value={status} />}
          <input name="q" defaultValue={q} type="search" aria-label="Search listings by title" placeholder="Search title" className="h-10 rounded-lg border border-[var(--line)] bg-white px-3 text-sm" />
          <button className="h-10 rounded-lg bg-[var(--tea)] px-4 text-sm font-semibold text-white">Search</button>
        </form>
      </div>
      {error && <p role="alert" className="mb-4 text-sm text-[var(--danger)]">Couldn&apos;t load listings: {error.message}</p>}
      <p className="mb-3 text-sm text-slate-600">{count ?? 0} listing{count === 1 ? "" : "s"}</p>
      <div className="overflow-x-auto rounded-xl border border-[var(--line)] bg-white">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead className="border-b border-[var(--line)] bg-slate-50 text-slate-600">
            <tr><th className="px-4 py-3 font-medium">Listing</th><th className="px-4 py-3 font-medium">Seller</th><th className="px-4 py-3 font-medium">Price</th><th className="px-4 py-3 font-medium">Status</th><th className="px-4 py-3 font-medium">Posted</th><th className="px-4 py-3 font-medium">Action</th></tr>
          </thead>
          <tbody>
            {rows.map((l) => (
              <tr key={l.id} className="border-b border-[var(--line)] last:border-0">
                <td className="max-w-xs px-4 py-3">
                  {l.status === "removed" ? <span className="line-clamp-2">{l.title}</span> : <Link href={`/listings/${l.id}`} className="line-clamp-2 font-medium hover:underline">{l.title}</Link>}
                </td>
                <td className="px-4 py-3"><Link href={`/sellers/${l.seller_id}`} className="hover:underline">{sellerNames[l.seller_id] || "Seller"}</Link></td>
                <td className="px-4 py-3">{formatLKR(l.price)}</td>
                <td className="px-4 py-3"><StatusBadge status={l.status} /></td>
                <td className="px-4 py-3 text-slate-600">{shortDate(l.created_at)}</td>
                <td className="px-4 py-3">
                  {l.status === "removed"
                    ? <ActionButton label="Restore" action={setListingRemoved.bind(null, l.id, false)} />
                    : <ActionButton label="Remove" danger confirmText="Remove this listing?" action={setListingRemoved.bind(null, l.id, true)} />}
                </td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan={6} className="px-4 py-10 text-center text-slate-500">No listings found.</td></tr>}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-xs text-slate-500">Removed listings are hidden from everyone except admins and the seller. Restoring puts them back as active.</p>
      <Pager basePath="/admin/listings" page={page} totalPages={Math.max(1, Math.ceil((count ?? 0) / PAGE_SIZE))} params={keep} />
    </>
  );
}
