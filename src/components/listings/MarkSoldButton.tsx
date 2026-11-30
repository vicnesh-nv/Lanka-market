/* eslint-disable @next/next/no-img-element */
"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Loader2 } from "lucide-react";
import { getBuyerCandidates, markListingSold, type BuyerCandidate } from "@/app/transactions/actions";
import Avatar from "@/components/layout/Avatar";
import { useI18n } from "@/lib/i18n/client";

export default function MarkSoldButton({ listingId, className }: { listingId: string; className?: string }) {
  const router = useRouter();
  const { t, tr } = useI18n();
  const dialog = useRef<HTMLDialogElement>(null);
  const [cands, setCands] = useState<BuyerCandidate[] | null>(null);
  const [choice, setChoice] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function open() {
    setChoice(""); setError(null); setCands(null);
    dialog.current?.showModal();
    getBuyerCandidates(listingId).then((r) => setCands(r.candidates));
  }
  async function confirm() {
    if (!choice) return setError(t("mine.chooseBuyer"));
    setBusy(true); setError(null);
    const res = await markListingSold(listingId, choice === "elsewhere" ? null : choice);
    setBusy(false);
    if (!res.ok) return setError(res.error ? tr(res.error) : t("ui.somethingWrong"));
    dialog.current?.close();
    router.refresh();
  }

  const row = "flex cursor-pointer items-center gap-3 rounded-lg border px-3 py-2.5 has-[:checked]:border-[var(--tea)] has-[:checked]:bg-emerald-50 has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-[color:var(--tea)]";

  return (
    <>
      <button type="button" onClick={open} className={className}><CheckCircle2 className="h-4 w-4" aria-hidden />{t("mine.markSold")}</button>
      <dialog ref={dialog} aria-labelledby={`ms-${listingId}`} onClick={(e) => { if (e.target === dialog.current) dialog.current?.close(); }} className="m-auto w-[min(92vw,26rem)] rounded-xl p-0 backdrop:bg-black/40">
        <div className="space-y-4 p-6">
          <h2 id={`ms-${listingId}`} className="font-display text-xl font-bold">{t("mine.whoBought")}</h2>
          <p className="text-sm text-slate-600">{t("mine.whoBoughtHint")}</p>
          {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-[var(--danger)]">{error}</p>}
          <fieldset className="space-y-2">
            <legend className="sr-only">{t("mine.buyer")}</legend>
            {cands === null ? <p className="py-3 text-center text-sm text-slate-500">{t("ui.loading")}</p> : cands.map((c) => (
              <label key={c.id} className={row}>
                <input type="radio" name="buyer" value={c.id} checked={choice === c.id} onChange={() => setChoice(c.id)} className="sr-only" />
                <Avatar name={c.name} url={c.avatar} size={36} /><span className="truncate font-medium">{c.name}</span>
              </label>
            ))}
            {cands !== null && (
              <label className={row}>
                <input type="radio" name="buyer" value="elsewhere" checked={choice === "elsewhere"} onChange={() => setChoice("elsewhere")} className="sr-only" />
                <span className="text-sm">{t("mine.soldElsewhere")} <span className="block text-xs text-slate-500">{t("mine.noReviewPossible")}</span></span>
              </label>
            )}
          </fieldset>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => dialog.current?.close()} className="h-10 rounded-lg border border-[var(--line)] px-4 text-sm font-medium hover:bg-slate-50">{t("ui.cancel")}</button>
            <button type="button" onClick={confirm} disabled={busy || cands === null} className="inline-flex h-10 items-center gap-2 rounded-lg bg-[var(--tea)] px-4 text-sm font-semibold text-white disabled:opacity-60">
              {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}{t("mine.confirmSale")}
            </button>
          </div>
        </div>
      </dialog>
    </>
  );
}
