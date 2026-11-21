/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { notFound } from "next/navigation";
import { getAdmin, shortDate } from "@/lib/admin";
import { DOC_TYPES, LEVEL_NAMES } from "@/lib/validation/verification";
import { timeAgo } from "@/lib/utils";
import ActionButton from "@/components/admin/ActionButton";
import RejectVerificationButton from "@/components/admin/RejectVerificationButton";
import { approveVerification, recalculateLevels, revokeVerification } from "@/app/admin/verification/actions";

export const metadata = { robots: { index: false, follow: false } };
const TABS = [["phone", "Phone numbers"], ["identity", "Identity documents"], ["verified", "Verified users"]] as const;

export default async function AdminVerification({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const admin = await getAdmin();
  if (!admin) notFound();
  const sp = await searchParams;
  const tab = TABS.some(([k]) => k === sp.tab) ? (sp.tab as (typeof TABS)[number][0]) : "phone";
  const db = admin.supabase;

  const [phoneCount, idCount] = await Promise.all([
    db.from("verification_requests").select("id", { count: "exact", head: true }).eq("status", "pending").eq("kind", "phone"),
    db.from("verification_requests").select("id", { count: "exact", head: true }).eq("status", "pending").eq("kind", "identity"),
  ]);
  const counts: Record<string, number> = { phone: phoneCount.count ?? 0, identity: idCount.count ?? 0, verified: 0 };

  const names = async (ids: string[]) => {
    if (!ids.length) return new Map<string, { full_name: string; created_at: string }>();
    const { data } = await db.from("profiles").select("id, full_name, created_at").in("id", [...new Set(ids)]);
    return new Map((data ?? []).map((p) => [p.id as string, p]));
  };
  const card = "space-y-3 rounded-xl border border-[var(--line)] bg-white p-4";
  let body: React.ReactNode = null;

  if (tab === "phone") {
    const { data } = await db.from("verification_requests").select("id, user_id, phone_number, phone_code, created_at").eq("kind", "phone").eq("status", "pending").order("created_at").limit(40);
    const rows = data ?? [];
    const people = await names(rows.map((r) => r.user_id));
    body = rows.length === 0 ? <p className="rounded-xl border border-dashed border-[var(--line)] bg-white px-6 py-12 text-center text-slate-600">No phone numbers waiting.</p> : (
      <>
        <p className="mb-3 max-w-2xl text-sm text-slate-600">Approve a number only after the code below reached you <strong>from that phone number</strong> (WhatsApp or SMS to your support number). That proves the person controls it.</p>
        <ul className="space-y-3">
          {rows.map((r) => (
            <li key={r.id} className={card}>
              <p className="text-sm"><Link href={`/sellers/${r.user_id}`} className="font-medium hover:underline">{people.get(r.user_id)?.full_name || "(no name)"}</Link> · asked {timeAgo(r.created_at)}</p>
              <p className="font-display text-xl font-bold">{r.phone_number}</p>
              <p className="text-sm text-slate-600">Expected code: <strong className="tracking-widest text-[var(--ink)]">{r.phone_code}</strong></p>
              <div className="flex flex-wrap gap-2"><ActionButton label="Approve" action={approveVerification.bind(null, r.id)} /><RejectVerificationButton requestId={r.id} /></div>
            </li>
          ))}
        </ul>
      </>
    );
  }

  if (tab === "identity") {
    const { data } = await db.from("verification_requests").select("id, user_id, document_type, front_path, back_path, selfie_path, created_at").eq("kind", "identity").eq("status", "pending").order("created_at").limit(20);
    const rows = data ?? [];
    const people = await names(rows.map((r) => r.user_id));
    const paths = rows.flatMap((r) => [r.front_path, r.back_path, r.selfie_path]).filter(Boolean) as string[];
    const { data: signed } = paths.length ? await db.storage.from("verification-docs").createSignedUrls(paths, 300) : { data: [] };   // links last 5 minutes
    const urlOf = new Map((signed ?? []).map((s) => [s.path as string, s.signedUrl as string]));
    body = rows.length === 0 ? <p className="rounded-xl border border-dashed border-[var(--line)] bg-white px-6 py-12 text-center text-slate-600">No identity documents waiting.</p> : (
      <>
        <p className="mb-3 max-w-2xl text-sm text-slate-600">Check that the name and photo on the document match the profile and the selfie. These photos are private: don&apos;t download or share them. <strong>They are deleted automatically when you approve or reject.</strong></p>
        <ul className="space-y-3">
          {rows.map((r) => {
            const person = people.get(r.user_id);
            const docs: [string, string | null][] = [["Front", r.front_path], ["Back", r.back_path], ["Selfie", r.selfie_path]];
            return (
              <li key={r.id} className={card}>
                <p className="text-sm"><Link href={`/sellers/${r.user_id}`} className="font-medium hover:underline">{person?.full_name || "(no name)"}</Link> · {DOC_TYPES[r.document_type as keyof typeof DOC_TYPES] ?? r.document_type} · submitted {timeAgo(r.created_at)}</p>
                <p className="text-xs text-slate-500">Profile name to match: <strong>{person?.full_name || "(none)"}</strong> · account created {shortDate(person?.created_at ?? r.created_at)}</p>
                <ul className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {docs.filter(([, p]) => p).map(([label, p]) => (
                    <li key={label}>
                      <p className="mb-1 text-xs font-medium text-slate-500">{label}</p>
                      {urlOf.get(p as string) ? (
                        <a href={urlOf.get(p as string)} target="_blank" rel="noopener noreferrer" referrerPolicy="no-referrer"><img src={urlOf.get(p as string)} alt={`${label} of the document`} referrerPolicy="no-referrer" className="h-40 w-full rounded-lg border border-[var(--line)] object-contain bg-slate-50" /></a>
                      ) : <p className="text-xs text-[var(--danger)]">Couldn&apos;t load this photo.</p>}
                    </li>
                  ))}
                </ul>
                <div className="flex flex-wrap gap-2"><ActionButton label="Approve identity" action={approveVerification.bind(null, r.id)} /><RejectVerificationButton requestId={r.id} /></div>
              </li>
            );
          })}
        </ul>
      </>
    );
  }

  if (tab === "verified") {
    const [{ data }, { data: settings }] = await Promise.all([
      db.from("seller_verification").select("seller_id, level, phone_verified, identity_verified, updated_at").or("phone_verified.eq.true,identity_verified.eq.true").order("updated_at", { ascending: false }).limit(50),
      db.from("app_settings").select("key, value").like("key", "trusted_%").order("key"),
    ]);
    const rows = data ?? [];
    const people = await names(rows.map((r) => r.seller_id));
    body = (
      <div className="space-y-5">
        <div className="rounded-xl border border-[var(--line)] bg-white p-4 text-sm">
          <p className="font-medium">Trusted seller rules (change them in the app_settings table)</p>
          <ul className="mt-1.5 grid gap-x-6 sm:grid-cols-2">{(settings ?? []).map((s) => <li key={s.key} className="text-slate-600">{s.key.replace("trusted_", "").replaceAll("_", " ")}: <strong className="text-[var(--ink)]">{s.value}</strong></li>)}</ul>
          <div className="mt-3"><ActionButton label="Recalculate everyone's level" action={recalculateLevels} /></div>
        </div>
        {rows.length === 0 ? <p className="rounded-xl border border-dashed border-[var(--line)] bg-white px-6 py-12 text-center text-slate-600">No verified users yet.</p> : (
          <ul className="space-y-3">
            {rows.map((r) => (
              <li key={r.seller_id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--line)] bg-white p-4">
                <p className="text-sm"><Link href={`/sellers/${r.seller_id}`} className="font-medium hover:underline">{people.get(r.seller_id)?.full_name || "(no name)"}</Link> · <strong>{LEVEL_NAMES[r.level]}</strong></p>
                <div className="flex flex-wrap gap-2">
                  {r.phone_verified && <ActionButton label="Revoke phone" danger confirmText="Remove phone verification?" action={revokeVerification.bind(null, r.seller_id, "phone")} />}
                  {r.identity_verified && <ActionButton label="Revoke identity" danger confirmText="Remove identity verification?" action={revokeVerification.bind(null, r.seller_id, "identity")} />}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    );
  }

  return (
    <>
      <div role="tablist" aria-label="Verification" className="mb-5 flex flex-wrap gap-1">
        {TABS.map(([k, label]) => (
          <Link key={k} role="tab" aria-selected={tab === k} href={`/admin/verification?tab=${k}`}
            className={`rounded-full px-3.5 py-1.5 text-sm font-medium ${tab === k ? "bg-[var(--tea)] text-white" : "border border-[var(--line)] bg-white hover:bg-slate-50"}`}>
            {label}{counts[k] > 0 && <span className="ml-1.5 opacity-80">({counts[k]})</span>}
          </Link>
        ))}
      </div>
      {body}
    </>
  );
}
