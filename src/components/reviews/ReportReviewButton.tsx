"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Flag, Loader2 } from "lucide-react";
import { reportReview } from "@/app/reviews/actions";
import { REVIEW_REPORT_REASONS } from "@/lib/validation/reviews";

export default function ReportReviewButton({ reviewId, loggedIn }: { reviewId: string; loggedIn: boolean }) {
  const pathname = usePathname();
  const dialog = useRef<HTMLDialogElement>(null);
  const [reason, setReason] = useState("");
  const [details, setDetails] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const trigger = "inline-flex items-center gap-1 text-xs text-slate-500 hover:text-slate-800 hover:underline";

  if (!loggedIn) return <Link href={`/login?next=${encodeURIComponent(pathname)}`} className={trigger}><Flag className="h-3.5 w-3.5" aria-hidden />Report</Link>;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!reason) return setError("Choose a reason.");
    setBusy(true);
    const res = await reportReview({ review_id: reviewId, reason, details });
    setBusy(false);
    if (!res.ok) return setError(res.error ?? "Something went wrong.");
    setDone(true);
  }
  function close() {
    dialog.current?.close();
    setTimeout(() => { setDone(false); setReason(""); setDetails(""); setError(null); }, 200);
  }
  const field = "w-full rounded-lg border border-[var(--line)] bg-white px-3 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-[color:var(--tea)]";

  return (
    <>
      <button type="button" onClick={() => dialog.current?.showModal()} className={trigger}><Flag className="h-3.5 w-3.5" aria-hidden />Report</button>
      <dialog ref={dialog} aria-labelledby={`rr-${reviewId}`} onClick={(e) => { if (e.target === dialog.current) close(); }} className="m-auto w-[min(92vw,26rem)] rounded-xl p-0 backdrop:bg-black/40">
        <div className="p-6">
          {done ? (
            <div className="space-y-4 text-center">
              <h2 id={`rr-${reviewId}`} className="font-display text-xl font-bold">Thanks for letting us know</h2>
              <p className="text-sm text-slate-600">Our team will review this report.</p>
              <button type="button" onClick={close} className="h-10 rounded-lg bg-[var(--tea)] px-5 text-sm font-semibold text-white">Close</button>
            </div>
          ) : (
            <form onSubmit={submit} className="space-y-4">
              <h2 id={`rr-${reviewId}`} className="font-display text-xl font-bold">Report this review</h2>
              {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-[var(--danger)]">{error}</p>}
              <select aria-label="Reason" value={reason} onChange={(e) => setReason(e.target.value)} className={`${field} h-10`}>
                <option value="">Select a reason</option>
                {Object.entries(REVIEW_REPORT_REASONS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
              </select>
              <textarea aria-label="More details (optional)" placeholder="More details (optional)" value={details} onChange={(e) => setDetails(e.target.value)} rows={3} maxLength={1000} className={`${field} py-2`} />
              <div className="flex justify-end gap-2">
                <button type="button" onClick={close} className="h-10 rounded-lg border border-[var(--line)] px-4 text-sm font-medium hover:bg-slate-50">Cancel</button>
                <button disabled={busy} className="inline-flex h-10 items-center gap-2 rounded-lg bg-[var(--danger)] px-4 text-sm font-semibold text-white disabled:opacity-70">{busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}Send report</button>
              </div>
            </form>
          )}
        </div>
      </dialog>
    </>
  );
}
