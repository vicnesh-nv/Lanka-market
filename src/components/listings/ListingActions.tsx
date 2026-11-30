"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Pencil, RotateCcw, Sparkles, Trash2 } from "lucide-react";
import { deleteListing, setListingStatus } from "@/app/listings/actions";
import MarkSoldButton from "./MarkSoldButton";
import { useI18n } from "@/lib/i18n/client";

export default function ListingActions({ id, status }: { id: string; status: "active" | "sold" | "removed" | "pending_review" }) {
  const router = useRouter();
  const { t, tr } = useI18n();
  const [pending, start] = useTransition();
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const btn = "inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--line)] bg-white px-3 text-sm font-medium hover:bg-slate-50 disabled:opacity-60";

  function run(fn: () => Promise<{ ok: boolean; error?: string }>) {
    setError(null);
    start(async () => {
      const res = await fn();
      if (!res.ok) setError(res.error ? tr(res.error) : t("ui.somethingWrong"));
      setConfirming(false);
      router.refresh();
    });
  }

  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap gap-2">
        {status !== "removed" && status !== "pending_review" && (
          <Link href={`/listings/${id}/edit`} className={btn}><Pencil className="h-4 w-4" aria-hidden />{t("mine.edit")}</Link>
        )}
        {status === "active" && (
          <Link href={`/dashboard/promotions?listing=${id}`} className={btn}><Sparkles className="h-4 w-4" aria-hidden />{t("mine.promote")}</Link>
        )}
        {status === "active" && (
          <MarkSoldButton listingId={id} className={btn} />
        )}
        {status === "sold" && (
          <button disabled={pending} onClick={() => run(() => setListingStatus(id, "active"))} className={btn}><RotateCcw className="h-4 w-4" aria-hidden />{t("mine.relist")}</button>
        )}
        {!confirming ? (
          <button disabled={pending} onClick={() => setConfirming(true)} className={`${btn} text-[var(--danger)]`}><Trash2 className="h-4 w-4" aria-hidden />{t("mine.delete")}</button>
        ) : (
          <span className="inline-flex items-center gap-2 text-sm" role="group" aria-label={t("mine.confirmDelete")}>
            {t("mine.deleteForGood")}
            <button disabled={pending} onClick={() => run(() => deleteListing(id))} className="h-9 rounded-lg bg-[var(--danger)] px-3 font-medium text-white disabled:opacity-60">{pending ? t("mine.deleting") : t("mine.yesDelete")}</button>
            <button disabled={pending} onClick={() => setConfirming(false)} className={btn}>{t("ui.cancel")}</button>
          </span>
        )}
      </div>
      {error && <p role="alert" className="text-sm text-[var(--danger)]">{error}</p>}
    </div>
  );
}
