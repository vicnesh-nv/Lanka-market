import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { formatLKR } from "@/lib/utils";
import ReviewForm from "@/components/reviews/ReviewForm";
import Stars from "@/components/reviews/Stars";
import ActionButton from "@/components/admin/ActionButton";
import { declineTransaction } from "@/app/reviews/actions";

export const metadata = { title: "Review your purchase · LankaMarket", robots: { index: false, follow: false } };
const isReviewExpired = (createdAt: string) =>
  Date.now() - new Date(createdAt).getTime() > 60 * 24 * 3600 * 1000;

export default async function ReviewPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect(`/login?next=/review/${id}`);

  const { data: t } = await supabase.from("transactions").select("id, seller_id, buyer_id, listing_title, price, status, created_at").eq("id", id).maybeSingle();
  if (!t || t.buyer_id !== user.id) notFound(); // only the named buyer can open this page

  const [{ data: seller }, { data: existing }] = await Promise.all([
    supabase.from("profiles").select("full_name").eq("id", t.seller_id).single(),
    supabase.from("reviews").select("rating").eq("transaction_id", id).maybeSingle(),
  ]);
 const expired = isReviewExpired(t.created_at);


  let message: React.ReactNode = null;
  if (existing) message = <p className="flex items-center gap-2">You reviewed this purchase: <Stars value={existing.rating} /></p>;
  else if (t.status === "declined") message = <p>You told us this sale wasn&apos;t with you, so it can&apos;t be reviewed.</p>;
  else if (t.status === "cancelled") message = <p>The seller put this item back on sale, so this purchase can&apos;t be reviewed.</p>;
  else if (expired) message = <p>The 60-day window for reviewing this purchase has closed.</p>;

  return (
    <main className="mx-auto max-w-xl px-4 py-10">
      <h1 className="font-display text-3xl font-bold">Review your purchase</h1>
      <div className="mb-6 mt-4 rounded-xl border border-[var(--line)] bg-white p-4">
        <p className="font-medium">{t.listing_title}</p>
        <p className="text-sm text-slate-600">{formatLKR(t.price)} · from {seller?.full_name || "the seller"}</p>
      </div>
      {message ? (
        <div className="rounded-xl border border-[var(--line)] bg-white p-5 text-slate-700">
          {message}
          <Link href="/purchases" className="mt-3 inline-block text-sm font-medium text-[var(--tea)] hover:underline">Back to my purchases</Link>
        </div>
      ) : (
        <>
          <div className="rounded-xl border border-[var(--line)] bg-white p-5"><ReviewForm transactionId={id} /></div>
          <div className="mt-5 flex flex-wrap items-center gap-3 text-sm text-slate-600">
            Didn&apos;t buy this?
            <ActionButton label="This wasn't me" danger confirmText="Tell us this sale wasn't with you?" action={declineTransaction.bind(null, id)} />
          </div>
        </>
      )}
    </main>
  );
}
