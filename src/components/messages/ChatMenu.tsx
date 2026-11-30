"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Ban, Flag, Loader2, MoreVertical } from "lucide-react";
import { blockUser, reportUser, unblockUser } from "@/app/messages/actions";
import { USER_REPORT_REASONS } from "@/lib/validation/messaging";
import { useI18n } from "@/lib/i18n/client";

const REASON_KEYS = { harassment: "chat.reasonHarassment", scam: "chat.reasonScam", spam: "chat.reasonSpam", inappropriate: "chat.reasonInappropriate", other: "chat.reasonOther" } as const;

export default function ChatMenu({ otherId, otherName, conversationId, blockedByMe }: { otherId: string; otherName: string; conversationId: string; blockedByMe: boolean }) {
  const router = useRouter();
  const { t, tr } = useI18n();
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
    if (!blockedByMe && !window.confirm(t("chat.blockConfirm", { name: otherName || t("chat.thisUser") }))) return;
    start(async () => {
      const res = blockedByMe ? await unblockUser(otherId) : await blockUser(otherId);
      if (!res.ok) window.alert(tr(res.error));
      router.refresh();
    });
  }

  async function submitReport(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!reason) return setError(t("errors.chooseReason"));
    setBusy(true);
    const res = await reportUser({ reported_id: otherId, conversation_id: conversationId, reason, details });
    setBusy(false);
    if (!res.ok) return setError(res.error ? tr(res.error) : t("ui.somethingWrong"));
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
      <button type="button" onClick={() => setOpen((o) => !o)} aria-haspopup="menu" aria-expanded={open} aria-label={t("chat.options")} disabled={pending}
        className="rounded-full p-2 text-slate-600 hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[color:var(--tea)]">
        {pending ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden /> : <MoreVertical className="h-5 w-5" aria-hidden />}
      </button>
      {open && (
        <div role="menu" className="absolute right-0 z-30 mt-1 w-52 overflow-hidden rounded-xl border border-[var(--line)] bg-white py-1 shadow-lg">
          <button role="menuitem" className={item} onClick={() => { setOpen(false); dialog.current?.showModal(); }}><Flag className="h-4 w-4" aria-hidden />{t("chat.reportUser")}</button>
          <button role="menuitem" className={`${item} ${blockedByMe ? "" : "text-[var(--danger)]"}`} onClick={toggleBlock}><Ban className="h-4 w-4" aria-hidden />{blockedByMe ? t("chat.unblockUser") : t("chat.blockUser")}</button>
        </div>
      )}

      <dialog ref={dialog} aria-labelledby="ru-title" onClick={(e) => { if (e.target === dialog.current) closeDialog(); }}
        className="m-auto w-[min(92vw,28rem)] rounded-xl p-0 backdrop:bg-black/40">
        <div className="p-6">
          {done ? (
            <div className="space-y-4 text-center">
              <h2 id="ru-title" className="font-display text-xl font-bold">{t("chat.thanksReport")}</h2>
              <p className="text-sm text-slate-600">{t("chat.reportDone")}</p>
              <button type="button" onClick={closeDialog} className="h-10 rounded-lg bg-[var(--tea)] px-5 text-sm font-semibold text-white">{t("ui.close")}</button>
            </div>
          ) : (
            <form onSubmit={submitReport} className="space-y-4">
              <h2 id="ru-title" className="font-display text-xl font-bold">{t("chat.reportTitle", { name: otherName || t("chat.thisUser") })}</h2>
              <p className="text-sm text-slate-600">{t("chat.reportIntro")}</p>
              {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-[var(--danger)]">{error}</p>}
              <div>
                <label htmlFor="ru-reason" className="mb-1 block text-sm font-medium">{t("chat.whatHappened")}</label>
                <select id="ru-reason" value={reason} onChange={(e) => setReason(e.target.value)} className={`${field} h-10`}>
                  <option value="">{t("chat.selectReason")}</option>
                  {(Object.keys(USER_REPORT_REASONS) as (keyof typeof USER_REPORT_REASONS)[]).map((k) => <option key={k} value={k}>{t(REASON_KEYS[k])}</option>)}
                </select>
              </div>
              <div>
                <label htmlFor="ru-details" className="mb-1 block text-sm font-medium">{t("chat.moreDetails")}</label>
                <textarea id="ru-details" value={details} onChange={(e) => setDetails(e.target.value)} rows={3} maxLength={1000} className={`${field} py-2`} />
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={closeDialog} className="h-10 rounded-lg border border-[var(--line)] px-4 text-sm font-medium hover:bg-slate-50">{t("ui.cancel")}</button>
                <button disabled={busy} className="inline-flex h-10 items-center gap-2 rounded-lg bg-[var(--danger)] px-4 text-sm font-semibold text-white disabled:opacity-70">
                  {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}{t("chat.sendReport")}
                </button>
              </div>
            </form>
          )}
        </div>
      </dialog>
    </div>
  );
}
