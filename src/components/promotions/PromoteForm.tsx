"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Sparkles } from "lucide-react";
import { requestPromotion } from "@/app/promotions/actions";
import { formatLKR } from "@/lib/utils";

type Pkg = { id: number; name: string; days: number; price_lkr: number };

export default function PromoteForm({ listings, packages, initialListing }: { listings: { id: string; title: string }[]; packages: Pkg[]; initialListing: string }) {
  const router = useRouter();
  const [listingId, setListingId] = useState(listings.some((l) => l.id === initialListing) ? initialListing : "");
  const [pkg, setPkg] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (listings.length === 0) return <p className="text-sm text-slate-600">You need an active listing to promote. Promotions are for listings that are live right now.</p>;
  if (packages.length === 0) return <p className="text-sm text-slate-600">Promotions aren&apos;t available right now. Please check back soon.</p>;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!listingId) return setError("Choose a listing.");
    if (!pkg) return setError("Choose a package.");
    setBusy(true);
    const res = await requestPromotion(listingId, pkg);
    setBusy(false);
    if (!res.ok) return setError(res.error ?? "Something went wrong.");
    setPkg(null);
    router.refresh();
  }

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-[var(--danger)]">{error}</p>}
      <div>
        <label htmlFor="pr-listing" className="mb-1 block text-sm font-medium">Listing to promote</label>
        <select id="pr-listing" value={listingId} onChange={(e) => setListingId(e.target.value)} className="h-11 w-full max-w-md rounded-lg border border-[var(--line)] bg-white px-3 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-[color:var(--tea)]">
          <option value="">Select a listing</option>
          {listings.map((l) => <option key={l.id} value={l.id}>{l.title}</option>)}
        </select>
      </div>
      <fieldset>
        <legend className="mb-2 text-sm font-medium">Package</legend>
        <div className="grid gap-2 sm:grid-cols-3">
          {packages.map((p) => (
            <label key={p.id} className="cursor-pointer rounded-xl border border-[var(--line)] bg-white p-4 text-center has-[:checked]:border-[var(--tea)] has-[:checked]:bg-emerald-50 has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-[color:var(--tea)]">
              <input type="radio" name="package" value={p.id} checked={pkg === p.id} onChange={() => setPkg(p.id)} className="sr-only" />
              <span className="block font-medium">{p.name}</span>
              <span className="font-display block text-2xl font-bold">{formatLKR(p.price_lkr)}</span>
              <span className="block text-xs text-slate-500">{formatLKR(p.price_lkr / p.days)} per day</span>
            </label>
          ))}
        </div>
      </fieldset>
      <button disabled={busy} className="inline-flex h-11 items-center gap-2 rounded-lg bg-[var(--tea)] px-6 font-semibold text-white hover:bg-[var(--tea-dark)] disabled:opacity-70">
        {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Sparkles className="h-4 w-4" aria-hidden />}Request this promotion
      </button>
      <p className="text-xs text-slate-500">You won&apos;t be charged online. You&apos;ll get a payment reference and instructions, and your listing is featured once we receive your payment.</p>
    </form>
  );
}
