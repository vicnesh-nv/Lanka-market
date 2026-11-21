"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { rejectVerification } from "@/app/admin/verification/actions";

export default function RejectVerificationButton({ requestId }: { requestId: string }) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError(null);
    const res = await rejectVerification(requestId, reason);
    setBusy(false);
    if (!res.ok) return setError(res.error ?? "Something went wrong.");
    dialog.current?.close();
    router.refresh();
  }
  return (
    <>
      <button type="button" onClick={() => dialog.current?.showModal()} className="inline-flex h-8 items-center rounded-lg border border-red-200 px-3 text-sm font-medium text-[var(--danger)] hover:bg-red-50">Reject</button>
      <dialog ref={dialog} aria-labelledby={`rv-${requestId}`} onClick={(e) => { if (e.target === dialog.current) dialog.current?.close(); }} className="m-auto w-[min(92vw,26rem)] rounded-xl p-0 backdrop:bg-black/40">
        <form onSubmit={submit} className="space-y-4 p-6">
          <h2 id={`rv-${requestId}`} className="font-display text-xl font-bold">Reject this request</h2>
          <p className="text-sm text-slate-600">The person is told it wasn&apos;t approved, with your reason, and can apply again. Any photos are deleted.</p>
          {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-[var(--danger)]">{error}</p>}
          <label htmlFor={`rvr-${requestId}`} className="block text-sm font-medium">Reason shown to the person</label>
          <textarea id={`rvr-${requestId}`} value={reason} onChange={(e) => setReason(e.target.value)} rows={3} maxLength={300} placeholder="e.g. The name on the document doesn't match your profile."
            className="w-full rounded-lg border border-[var(--line)] px-3 py-2 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-[color:var(--tea)]" />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => dialog.current?.close()} className="h-10 rounded-lg border border-[var(--line)] px-4 text-sm font-medium hover:bg-slate-50">Cancel</button>
            <button disabled={busy} className="inline-flex h-10 items-center gap-2 rounded-lg bg-[var(--danger)] px-4 text-sm font-semibold text-white disabled:opacity-70">{busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}Reject</button>
          </div>
        </form>
      </dialog>
    </>
  );
}
