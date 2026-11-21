"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Ban, Flag, Loader2, MoreVertical } from "lucide-react";
import { blockUser, reportUser, unblockUser } from "@/app/messages/actions";
import { USER_REPORT_REASONS } from "@/lib/validation/messaging";

export default function ChatMenu({ otherId, otherName, conversationId, blockedByMe }: { otherId: string; otherName: string; conversationId: string; blockedByMe: boolean }) {
  const router = useRouter();
  const wrap = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  const [details, setDetails] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    const onDown = (e: MouseEvent) => { if (wrap.current && !wrap.current.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onDown); document.removeEventListener("keydown", onKey); };
  }, []);

  function toggleBlock() {
    setOpen(false);
    if (!blockedByMe && !window.confirm(`Block ${otherName || "this person"}? You won't be able to message each other.`)) return;
    start(async () => {
      const res = blockedByMe ? await unblockUser(otherId) : await blockUser(otherId);
      if (!res.ok) window.alert(res.error);
      router.refresh();
    });
  }

  async function submitReport(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!reason) return setError("Choose a reason.");
    setBusy(true);
    const res = await reportUser({ reported_id: otherId, conversation_id: conversationId, reason, details });
    setBusy(false);
    if (!res.ok) return setError(res.error ?? "Something went wrong.");
    setDone(true);
  }
  function closeDialog() {
    dialog.current?.close();
    setTimeout(() => { setDone(false); setReason(""); setDetails(""); setError(null); }, 200);
  }

  const item = "flex w-full items-center gap-2.5 px-3.5 py-2.5 text-left text-sm hover:bg-slate-50";
  const field = "w-full rounded-lg border border-[var(--line)] bg-white px-3 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-[color:var(--tea)]";

  return (
    <div ref={wrap} className="relative">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-haspopup="menu" aria-expanded={open} aria-label="Conversation options" disabled={pending}
        className="rounded-full p-2 text-slate-600 hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[color:var(--tea)]">
        {pending ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden /> : <MoreVertical className="h-5 w-5" aria-hidden />}
      </button>
      {open && (
        <div role="menu" className="absolute right-0 z-30 mt-1 w-52 overflow-hidden rounded-xl border border-[var(--line)] bg-white py-1 shadow-lg">
          <button role="menuitem" className={item} onClick={() => { setOpen(false); dialog.current?.showModal(); }}><Flag className="h-4 w-4" aria-hidden />Report user</button>
          <button role="menuitem" className={`${item} ${blockedByMe ? "" : "text-[var(--danger)]"}`} onClick={toggleBlock}><Ban className="h-4 w-4" aria-hidden />{blockedByMe ? "Unblock user" : "Block user"}</button>
        </div>
      )}

      <dialog ref={dialog} aria-labelledby="ru-title" onClick={(e) => { if (e.target === dialog.current) closeDialog(); }}
        className="m-auto w-[min(92vw,28rem)] rounded-xl p-0 backdrop:bg-black/40">
        <div className="p-6">
          {done ? (
            <div className="space-y-4 text-center">
              <h2 id="ru-title" className="font-display text-xl font-bold">Thanks for letting us know</h2>
              <p className="text-sm text-slate-600">Our team will review your report along with the recent messages. You can also block this person from the same menu.</p>
              <button type="button" onClick={closeDialog} className="h-10 rounded-lg bg-[var(--tea)] px-5 text-sm font-semibold text-white">Close</button>
            </div>
          ) : (
            <form onSubmit={submitReport} className="space-y-4">
              <h2 id="ru-title" className="font-display text-xl font-bold">Report {otherName || "this user"}</h2>
              <p className="text-sm text-slate-600">We&apos;ll send our moderators the last 20 messages of this chat. Nobody else can read your conversations.</p>
              {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-[var(--danger)]">{error}</p>}
              <div>
                <label htmlFor="ru-reason" className="mb-1 block text-sm font-medium">What happened?</label>
                <select id="ru-reason" value={reason} onChange={(e) => setReason(e.target.value)} className={`${field} h-10`}>
                  <option value="">Select a reason</option>
                  {Object.entries(USER_REPORT_REASONS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
                </select>
              </div>
              <div>
                <label htmlFor="ru-details" className="mb-1 block text-sm font-medium">More details (optional)</label>
                <textarea id="ru-details" value={details} onChange={(e) => setDetails(e.target.value)} rows={3} maxLength={1000} className={`${field} py-2`} />
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={closeDialog} className="h-10 rounded-lg border border-[var(--line)] px-4 text-sm font-medium hover:bg-slate-50">Cancel</button>
                <button disabled={busy} className="inline-flex h-10 items-center gap-2 rounded-lg bg-[var(--danger)] px-4 text-sm font-semibold text-white disabled:opacity-70">
                  {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}Send report
                </button>
              </div>
            </form>
          )}
        </div>
      </dialog>
    </div>
  );
}
