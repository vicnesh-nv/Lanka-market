/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { notFound } from "next/navigation";
import { getAdmin, one, shortDate } from "@/lib/admin";
import { resolveReport } from "@/app/admin/actions";
import { REPORT_REASONS } from "@/lib/validation/report";
import { publicImageUrl } from "@/lib/utils";
import ActionButton from "@/components/admin/ActionButton";
import StatusBadge from "@/components/admin/StatusBadge";
import Pager from "@/components/admin/Pager";

const PAGE_SIZE = 15;
const TABS = [["open", "Open"], ["reviewed", "Reviewed"], ["dismissed", "Dismissed"], ["action_taken", "Action taken"]] as const;
type L = { id: string; title: string; status: string; listing_images: { storage_path: string; position: number }[] };
type Row = { id: string; reason: keyof typeof REPORT_REASONS; details: string | null; status: string; created_at: string; listings: L | L[] | null; profiles: { full_name: string } | { full_name: string }[] | null };

export default async function AdminReports({ searchParams }: { searchParams: Promise<{ status?: string; page?: string }> }) {
  const admin = await getAdmin();
  if (!admin) notFound();
  const sp = await searchParams;
  const status = TABS.some(([k]) => k === sp.status) ? (sp.status as string) : "open";
  const page = Math.max(1, Math.floor(Number(sp.page)) || 1);

  const { data, count, error } = await admin.supabase
    .from("reports")
    .select("id, reason, details, status, created_at, listings(id, title, status, listing_images(storage_path, position)), profiles(full_name)", { count: "exact" })
    .eq("status", status)
    .order("created_at", { ascending: false })
    .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  const rows = (data ?? []) as Row[];

  return (
    <>
      <div role="tablist" aria-label="Report status" className="mb-5 flex flex-wrap gap-1">
        {TABS.map(([k, label]) => (
          <Link key={k} role="tab" aria-selected={status === k} href={`/admin/reports?status=${k}`}
            className={`rounded-full px-3.5 py-1.5 text-sm font-medium ${status === k ? "bg-[var(--tea)] text-white" : "border border-[var(--line)] bg-white hover:bg-slate-50"}`}>{label}</Link>
        ))}
      </div>
      {error && <p role="alert" className="mb-4 text-sm text-[var(--danger)]">Couldn&apos;t load reports.</p>}
      {rows.length === 0 ? (
        <p className="rounded-xl border border-dashed border-[var(--line)] bg-white px-6 py-12 text-center text-slate-600">No {status.replace("_", " ")} reports.</p>
      ) : (
        <ul className="space-y-3">
          {rows.map((r) => {
            const listing = one(r.listings);
            const cover = listing ? [...listing.listing_images].sort((a, b) => a.position - b.position)[0] : null;
            return (
              <li key={r.id} className="flex flex-col gap-4 rounded-xl border border-[var(--line)] bg-white p-4 sm:flex-row">
                <div className="h-20 w-20 shrink-0 overflow-hidden rounded-lg bg-slate-100">
                  {cover && <img src={publicImageUrl(cover.storage_path)} alt="" className="h-full w-full object-cover" />}
                </div>
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={r.status} />
                    <span className="text-sm font-medium">{REPORT_REASONS[r.reason] ?? r.reason}</span>
                  </div>
                  {listing ? (
                    <p className="text-sm">Listing:{" "}
                      {listing.status === "removed" ? <span className="font-medium">{listing.title}</span> : <Link href={`/listings/${listing.id}`} className="font-medium hover:underline">{listing.title}</Link>}{" "}
                      <StatusBadge status={listing.status} />
                    </p>
                  ) : <p className="text-sm text-slate-500">Listing no longer exists.</p>}
                  {r.details && <p className="whitespace-pre-line break-words rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-700">{r.details}</p>}
                  <p className="text-xs text-slate-500">Reported by {one(r.profiles)?.full_name || "a user"} on {shortDate(r.created_at)}</p>
                  {r.status === "open" && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {listing && listing.status !== "removed" && <ActionButton label="Remove listing" danger confirmText="Remove the listing and close its reports?" action={resolveReport.bind(null, r.id, "remove_listing")} />}
                      <ActionButton label="Mark reviewed" action={resolveReport.bind(null, r.id, "reviewed")} />
                      <ActionButton label="Dismiss" action={resolveReport.bind(null, r.id, "dismissed")} />
                    </div>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
      <Pager basePath="/admin/reports" page={page} totalPages={Math.max(1, Math.ceil((count ?? 0) / PAGE_SIZE))} params={{ status }} />
    </>
  );
}
