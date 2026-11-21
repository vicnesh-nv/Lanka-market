/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { notFound } from "next/navigation";
import { getAdmin, shortDate } from "@/lib/admin";
import { ACTION_LABELS, FLAG_INFO, describeFlag } from "@/lib/moderation";
import { USER_REPORT_REASONS } from "@/lib/validation/messaging";
import { formatLKR, publicImageUrl, timeAgo } from "@/lib/utils";
import ActionButton from "@/components/admin/ActionButton";
import RejectListingButton from "@/components/admin/RejectListingButton";
import { approveListing, removeListingFromFlag, resolveFlag, resolveUserReport, suspendFromFlag } from "@/app/admin/moderation/actions";

type Flag = { id: string; subject_type: "listing" | "user"; subject_id: string; subject_user_id: string | null; kind: string; severity: number; details: Record<string, unknown>; created_at: string };
const SEVERITY = ["", "Info", "Medium", "High"];
const VIEWS = ["approval", "flags", "users", "log"] as const;

function FlagChips({ flags }: { flags: Flag[] }) {
  return (
    <ul className="space-y-1.5">
      {flags.map((f) => (
        <li key={f.id} className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-950">
          <span className="font-medium">{FLAG_INFO[f.kind]?.label ?? f.kind}</span>
          <span className="ml-2 rounded-full bg-white/70 px-2 py-0.5 text-xs">{SEVERITY[f.severity]}</span>
          <span className="block break-words text-xs text-amber-900/80">{FLAG_INFO[f.kind]?.why} {describeFlag(f.kind, f.details)}</span>
        </li>
      ))}
    </ul>
  );
}

export default async function AdminModeration({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  const admin = await getAdmin();
  if (!admin) notFound();
  const sp = await searchParams;
  const view = (VIEWS as readonly string[]).includes(sp.view ?? "") ? (sp.view as (typeof VIEWS)[number]) : "approval";
  const db = admin.supabase;

  const [pend, flg, urep] = await Promise.all([
    db.from("listings").select("id", { count: "exact", head: true }).eq("status", "pending_review"),
    db.from("flags").select("id", { count: "exact", head: true }).eq("status", "open"),
    db.from("user_reports").select("id", { count: "exact", head: true }).eq("status", "open"),
  ]);
  const tabs: [(typeof VIEWS)[number], string, number | null][] = [
    ["approval", "Needs approval", pend.count ?? 0], ["flags", "Automated signals", flg.count ?? 0], ["users", "User reports", urep.count ?? 0], ["log", "Decision log", null],
  ];

  const names = async (ids: string[]) => {
    if (!ids.length) return new Map<string, { full_name: string; created_at: string; is_suspended: boolean }>();
    const { data } = await db.from("profiles").select("id, full_name, created_at, is_suspended").in("id", [...new Set(ids)]);
    return new Map((data ?? []).map((p) => [p.id as string, p]));
  };
  const card = "space-y-3 rounded-xl border border-[var(--line)] bg-white p-4";
  let body: React.ReactNode = null;

  if (view === "approval") {
    const { data } = await db.from("listings").select("id, title, description, price, created_at, seller_id, listing_images(storage_path, position)")
      .eq("status", "pending_review").order("created_at", { ascending: true }).limit(30);
    const rows = data ?? [];
    const [{ data: fl }, people] = await Promise.all([
      rows.length ? db.from("flags").select("id, subject_type, subject_id, subject_user_id, kind, severity, details, created_at").eq("subject_type", "listing").eq("status", "open").in("subject_id", rows.map((r) => r.id)) : Promise.resolve({ data: [] }),
      names(rows.map((r) => r.seller_id)),
    ]);
    body = rows.length === 0 ? <p className="rounded-xl border border-dashed border-[var(--line)] bg-white px-6 py-12 text-center text-slate-600">Nothing is waiting for approval.</p> : (
      <ul className="space-y-3">
        {rows.map((l) => {
          const cover = [...l.listing_images].sort((a: { position: number }, b: { position: number }) => a.position - b.position)[0];
          const seller = people.get(l.seller_id);
          return (
            <li key={l.id} className={card}>
              <div className="flex gap-4">
                <div className="h-24 w-24 shrink-0 overflow-hidden rounded-lg bg-slate-100">{cover && <img src={publicImageUrl(cover.storage_path)} alt="" className="h-full w-full object-cover" />}</div>
                <div className="min-w-0 flex-1">
                  <Link href={`/listings/${l.id}`} className="font-medium hover:underline">{l.title}</Link>
                  <p className="font-display font-bold">{formatLKR(l.price)}</p>
                  <p className="text-xs text-slate-500">Seller <Link href={`/sellers/${l.seller_id}`} className="hover:underline">{seller?.full_name || "(no name)"}</Link>{seller && <> · account created {timeAgo(seller.created_at)}</>} · submitted {timeAgo(l.created_at)}</p>
                </div>
              </div>
              <p className="line-clamp-4 whitespace-pre-line break-words rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-700">{l.description}</p>
              <FlagChips flags={((fl ?? []) as Flag[]).filter((f) => f.subject_id === l.id)} />
              <p className="text-xs text-slate-500">Automated signals are hints, not findings. Use your judgment.</p>
              <div className="flex flex-wrap gap-2">
                <ActionButton label="Approve" action={approveListing.bind(null, l.id)} />
                <RejectListingButton listingId={l.id} />
              </div>
            </li>
          );
        })}
      </ul>
    );
  }

  if (view === "flags") {
    const { data } = await db.from("flags").select("id, subject_type, subject_id, subject_user_id, kind, severity, details, created_at").eq("status", "open").order("severity", { ascending: false }).order("created_at", { ascending: false }).limit(60);
    const flags = (data ?? []) as Flag[];
    const listingIds = flags.filter((f) => f.subject_type === "listing").map((f) => f.subject_id);
    const { data: ls } = listingIds.length ? await db.from("listings").select("id, title, status").in("id", listingIds) : { data: [] };
    const lmap = new Map((ls ?? []).map((l) => [l.id as string, l]));
    const shown = flags.filter((f) => !(f.subject_type === "listing" && lmap.get(f.subject_id)?.status === "pending_review")); // those live under "Needs approval"
    const people = await names(shown.filter((f) => f.subject_user_id).map((f) => f.subject_user_id as string));
    body = shown.length === 0 ? <p className="rounded-xl border border-dashed border-[var(--line)] bg-white px-6 py-12 text-center text-slate-600">No open signals.</p> : (
      <>
        <p className="mb-3 max-w-2xl text-sm text-slate-600">These are automatic hints that a human should glance at. They are <strong>not</strong> proof that anyone did anything wrong, and nobody is penalized because of one.</p>
        <ul className="space-y-3">
          {shown.map((f) => {
            const l = f.subject_type === "listing" ? lmap.get(f.subject_id) : null;
            const u = f.subject_user_id ? people.get(f.subject_user_id) : null;
            return (
              <li key={f.id} className={card}>
                <FlagChips flags={[f]} />
                <p className="text-sm">
                  {l ? <>Listing: {l.status === "removed" ? <span className="font-medium">{l.title}</span> : <Link href={`/listings/${l.id}`} className="font-medium hover:underline">{l.title}</Link>}</> : null}
                  {f.subject_user_id && <> {l ? "· " : ""}Account: <Link href={`/sellers/${f.subject_user_id}`} className="font-medium hover:underline">{u?.full_name || "(no name)"}</Link>{u?.is_suspended && " (suspended)"}</>}
                  <span className="text-xs text-slate-500"> · {shortDate(f.created_at)}</span>
                </p>
                <div className="flex flex-wrap gap-2">
                  <ActionButton label="No action needed" action={resolveFlag.bind(null, f.id, "no_action")} />
                  {l && l.status !== "removed" && <ActionButton label="Remove listing" danger confirmText="Remove this listing?" action={removeListingFromFlag.bind(null, f.id, l.id)} />}
                  {!l && f.subject_user_id && !u?.is_suspended && <ActionButton label="Suspend user" danger confirmText="Suspend after your own review?" action={suspendFromFlag.bind(null, f.id, f.subject_user_id)} />}
                </div>
              </li>
            );
          })}
        </ul>
      </>
    );
  }

  if (view === "users") {
    const { data } = await db.from("user_reports").select("id, reason, details, evidence, created_at, reporter_id, reported_id").eq("status", "open").order("created_at", { ascending: false }).limit(40);
    const rows = data ?? [];
    const people = await names(rows.flatMap((r) => [r.reporter_id as string, r.reported_id as string]));
    body = rows.length === 0 ? <p className="rounded-xl border border-dashed border-[var(--line)] bg-white px-6 py-12 text-center text-slate-600">No open user reports.</p> : (
      <ul className="space-y-3">
        {rows.map((r) => {
          const reported = people.get(r.reported_id); const reporter = people.get(r.reporter_id);
          const ev = (Array.isArray(r.evidence) ? r.evidence : []) as { sender_id: string; body: string | null; has_image: boolean; at: string }[];
          return (
            <li key={r.id} className={card}>
              <p className="text-sm"><span className="font-medium">{USER_REPORT_REASONS[r.reason as keyof typeof USER_REPORT_REASONS] ?? r.reason}</span> · about <Link href={`/sellers/${r.reported_id}`} className="font-medium hover:underline">{reported?.full_name || "(no name)"}</Link>{reported?.is_suspended && " (suspended)"}</p>
              {r.details && <p className="rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-700">&ldquo;{r.details}&rdquo;</p>}
              {ev.length > 0 && (
                <details className="rounded-lg border border-[var(--line)] px-3 py-2 text-sm">
                  <summary className="cursor-pointer font-medium">Last {ev.length} messages (copied when reported)</summary>
                  <ul className="mt-2 space-y-1.5">
                    {ev.map((m, i) => (
                      <li key={i} className="break-words"><span className={`text-xs font-semibold ${m.sender_id === r.reported_id ? "text-[var(--danger)]" : "text-slate-500"}`}>{m.sender_id === r.reported_id ? "Reported user" : "Reporter"}:</span> {m.body ?? ""}{m.has_image && <em className="text-slate-500"> [photo]</em>}</li>
                    ))}
                  </ul>
                </details>
              )}
              <p className="text-xs text-slate-500">Reported by {reporter?.full_name || "a user"} on {shortDate(r.created_at)}</p>
              <div className="flex flex-wrap gap-2">
                <ActionButton label="Mark reviewed" action={resolveUserReport.bind(null, r.id, "reviewed")} />
                <ActionButton label="Dismiss" action={resolveUserReport.bind(null, r.id, "dismissed")} />
                {!reported?.is_suspended && <ActionButton label="Suspend user" danger confirmText="Suspend this user?" action={resolveUserReport.bind(null, r.id, "suspend")} />}
              </div>
            </li>
          );
        })}
      </ul>
    );
  }

  if (view === "log") {
    const { data } = await db.from("moderation_actions").select("id, actor_id, action, subject_type, subject_id, subject_user_id, note, created_at").order("created_at", { ascending: false }).limit(60);
    const rows = data ?? [];
    const people = await names(rows.flatMap((r) => [r.actor_id, r.subject_user_id].filter(Boolean) as string[]));
    body = rows.length === 0 ? <p className="rounded-xl border border-dashed border-[var(--line)] bg-white px-6 py-12 text-center text-slate-600">No decisions recorded yet.</p> : (
      <ul className="divide-y divide-[var(--line)] rounded-xl border border-[var(--line)] bg-white">
        {rows.map((r) => (
          <li key={r.id} className="px-4 py-3 text-sm">
            <p><span className="font-medium">{ACTION_LABELS[r.action] ?? r.action}</span> · {r.subject_user_id ? <Link href={`/sellers/${r.subject_user_id}`} className="hover:underline">{people.get(r.subject_user_id)?.full_name || "(no name)"}</Link> : r.subject_type}</p>
            {r.note && <p className="text-slate-600">Reason: {r.note}</p>}
            <p className="text-xs text-slate-500">By {people.get(r.actor_id ?? "")?.full_name || "an admin"} · {shortDate(r.created_at)}</p>
          </li>
        ))}
      </ul>
    );
  }

  return (
    <>
      <div role="tablist" aria-label="Moderation" className="mb-5 flex flex-wrap gap-1">
        {tabs.map(([k, label, n]) => (
          <Link key={k} role="tab" aria-selected={view === k} href={`/admin/moderation?view=${k}`}
            className={`rounded-full px-3.5 py-1.5 text-sm font-medium ${view === k ? "bg-[var(--tea)] text-white" : "border border-[var(--line)] bg-white hover:bg-slate-50"}`}>
            {label}{n !== null && n > 0 && <span className="ml-1.5 opacity-80">({n})</span>}
          </Link>
        ))}
        <Link href="/admin/reports" className="rounded-full border border-[var(--line)] bg-white px-3.5 py-1.5 text-sm font-medium hover:bg-slate-50">Listing reports →</Link>
        <Link href="/admin/reviews" className="rounded-full border border-[var(--line)] bg-white px-3.5 py-1.5 text-sm font-medium hover:bg-slate-50">Review reports →</Link>
      </div>
      {body}
    </>
  );
}
