"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { recordPromotionPayment } from "@/app/admin/promotions/actions";

const METHODS = { bank_transfer: "Bank transfer", cash: "Cash", mobile_wallet: "Mobile wallet", card: "Card", other: "Other" };
const field = "w-full rounded-lg border border-[var(--line)] bg-white px-3 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-[color:var(--tea)]";

export default function RecordPaymentButton({ promotionId, due }: { promotionId: string; due: number }) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const [amount, setAmount] = useState(String(due));
  const [method, setMethod] = useState("bank_transfer");
  const [reference, setReference] = useState("");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError(null);
    const res = await recordPromotionPayment(promotionId, { amount: Number(amount), method, reference, notes });
    setBusy(false);
    if (!res.ok) return setError(res.error ?? "Something went wrong.");
    dialog.current?.close();
    router.refresh();
  }
  return (
    <>
      <button type="button" onClick={() => dialog.current?.showModal()} className="inline-flex h-8 items-center rounded-lg bg-[var(--tea)] px-3 text-sm font-semibold text-white hover:bg-[var(--tea-dark)]">Record payment</button>
      <dialog ref={dialog} aria-labelledby={`rp-${promotionId}`} onClick={(e) => { if (e.target === dialog.current) dialog.current?.close(); }} className="m-auto w-[min(92vw,26rem)] rounded-xl p-0 backdrop:bg-black/40">
        <form onSubmit={submit} className="space-y-4 p-6">
          <h2 id={`rp-${promotionId}`} className="font-display text-xl font-bold">Record the payment</h2>
          <p className="text-sm text-slate-600">Only record money you have actually received. The listing is featured as soon as you save.</p>
          {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-[var(--danger)]">{error}</p>}
          <div><label htmlFor={`rpa-${promotionId}`} className="mb-1 block text-sm font-medium">Amount received (LKR)</label><input id={`rpa-${promotionId}`} type="number" min={0} step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} className={`${field} h-10`} /></div>
          <div><label htmlFor={`rpm-${promotionId}`} className="mb-1 block text-sm font-medium">Method</label>
            <select id={`rpm-${promotionId}`} value={method} onChange={(e) => setMethod(e.target.value)} className={`${field} h-10`}>{Object.entries(METHODS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></div>
          <div><label htmlFor={`rpr-${promotionId}`} className="mb-1 block text-sm font-medium">Receipt or transfer reference</label><input id={`rpr-${promotionId}`} value={reference} onChange={(e) => setReference(e.target.value)} maxLength={100} placeholder="e.g. bank transaction number" className={`${field} h-10`} /></div>
          <div><label htmlFor={`rpn-${promotionId}`} className="mb-1 block text-sm font-medium">Notes (optional)</label><textarea id={`rpn-${promotionId}`} value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} maxLength={500} className={`${field} py-2`} /></div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => dialog.current?.close()} className="h-10 rounded-lg border border-[var(--line)] px-4 text-sm font-medium hover:bg-slate-50">Cancel</button>
            <button disabled={busy} className="inline-flex h-10 items-center gap-2 rounded-lg bg-[var(--tea)] px-4 text-sm font-semibold text-white disabled:opacity-70">{busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}Save and activate</button>
          </div>
        </form>
      </dialog>
    </>
  );
}
