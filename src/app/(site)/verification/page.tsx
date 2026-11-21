import { redirect } from "next/navigation";
import { CheckCircle2, Circle } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { LEVEL_NAMES } from "@/lib/validation/verification";
import PhoneVerifyCard from "@/components/verification/PhoneVerifyCard";
import IdentityVerifyCard from "@/components/verification/IdentityVerifyCard";

export const metadata = { title: "Verification · LankaMarket", robots: { index: false, follow: false } };

type Progress = {
  email_verified: boolean; phone_verified: boolean; identity_verified: boolean; level: number;
  completed_sales: number; review_count: number; rating_avg: number | null; account_days: number; good_standing: boolean;
  thresholds: { sales: number; reviews: number; rating: number; account_days: number; clean_days: number };
};

function Check({ ok, children }: { ok: boolean; children: React.ReactNode }) {
  return (
    <li className="flex items-start gap-2 text-sm">
      {ok ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--tea)]" aria-label="Done" /> : <Circle className="mt-0.5 h-4 w-4 shrink-0 text-slate-300" aria-label="Not yet" />}
      <span className={ok ? "text-slate-700" : "text-slate-600"}>{children}</span>
    </li>
  );
}

export default async function VerificationPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/verification");

  const [{ data: prog }, { data: reqs }, { data: support }] = await Promise.all([
    supabase.rpc("my_trust_progress"),
    supabase.from("verification_requests").select("id, kind, status, phone_number, phone_code, rejection_reason, created_at").eq("user_id", user.id).order("created_at", { ascending: false }).limit(10),
    supabase.from("app_settings").select("value").eq("key", "support_contact").maybeSingle(),
  ]);
  const p = (prog ?? {}) as Partial<Progress>;
  const t = p.thresholds ?? { sales: 5, reviews: 3, rating: 4, account_days: 30, clean_days: 90 };
  const rows = reqs ?? [];
  const latest = (kind: string) => rows.find((r) => r.kind === kind);
  const phoneReq = latest("phone"); const idReq = latest("identity");
  const phonePending = phoneReq?.status === "pending" ? { id: phoneReq.id as string, phone: phoneReq.phone_number as string, code: phoneReq.phone_code as string } : null;
  const idOpen = idReq && (idReq.status === "pending") ? (idReq.id as string) : null;
  const level = p.level ?? 0;
  const idState = p.identity_verified ? "verified" : idOpen ? "pending" : level < 1 ? "locked" : "form";
  const card = "space-y-4 rounded-xl border border-[var(--line)] bg-white p-5";

  return (
    <main className="mx-auto max-w-2xl px-4 py-10">
      <h1 className="font-display text-3xl font-bold">Verification</h1>
      <p className="mb-6 mt-1.5 text-slate-600">Your level: <strong className="text-[var(--ink)]">{LEVEL_NAMES[level]}</strong>. Buyers see a badge on your profile and listings once you reach Level 2.</p>

      <div className="space-y-4">
        <section className={card} aria-labelledby="l1">
          <h2 id="l1" className="font-display text-xl font-bold">Level 1: Basic account</h2>
          <ul className="space-y-2">
            <Check ok={!!p.email_verified}>Email address confirmed{!p.email_verified && ". Check your inbox for the confirmation link."}</Check>
            <Check ok={!!p.phone_verified}>Phone number verified</Check>
          </ul>
          <PhoneVerifyCard verified={!!p.phone_verified} pending={phonePending}
            rejectedReason={phoneReq?.status === "rejected" ? phoneReq.rejection_reason : null} supportContact={support?.value ?? ""} />
        </section>

        <section className={card} aria-labelledby="l2">
          <h2 id="l2" className="font-display text-xl font-bold">Level 2: Verified seller</h2>
          <p className="text-sm text-slate-600">Confirm who you are with a government ID. A moderator reviews it, and you get a Verified badge and fewer review holds on your listings.</p>
          <IdentityVerifyCard userId={user.id} state={idState} pendingId={idOpen} rejectedReason={idReq?.status === "rejected" ? idReq.rejection_reason : null} />
        </section>

        <section className={card} aria-labelledby="l3">
          <h2 id="l3" className="font-display text-xl font-bold">Level 3: Trusted seller</h2>
          <p className="text-sm text-slate-600">You can&apos;t apply for this one. It&apos;s awarded automatically once you are a Verified seller and meet all of these:</p>
          <ul className="space-y-2">
            <Check ok={(p.completed_sales ?? 0) >= t.sales}>{p.completed_sales ?? 0} of {t.sales} completed sales</Check>
            <Check ok={(p.review_count ?? 0) >= t.reviews}>{p.review_count ?? 0} of {t.reviews} reviews</Check>
            <Check ok={Number(p.rating_avg ?? 0) >= t.rating}>Average rating {p.rating_avg ? Number(p.rating_avg).toFixed(1) : "none yet"} (needs {Number(t.rating).toFixed(1)} or more)</Check>
            <Check ok={(p.account_days ?? 0) >= t.account_days}>Account older than {t.account_days} days ({p.account_days ?? 0} so far)</Check>
            <Check ok={!!p.good_standing}>No rule violations in the last {t.clean_days} days</Check>
          </ul>
        </section>
      </div>
    </main>
  );
}
