"use client";

import { useState } from "react";
import { Share2 } from "lucide-react";
import { useI18n } from "@/lib/i18n/client";

export default function ShareButton({ title }: { title: string }) {
  const { t } = useI18n();
  const [msg, setMsg] = useState<string | null>(null);

  async function share() {
    const url = window.location.href;
    if (navigator.share) {
      try { await navigator.share({ title, url }); } catch { /* user cancelled */ }
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      setMsg(t("listing.linkCopied"));
    } catch {
      setMsg(t("listing.copyFailed"));
    }
    setTimeout(() => setMsg(null), 2500);
  }

  return (
    <div>
      <button type="button" onClick={share} className="inline-flex h-11 items-center gap-2 rounded-lg border border-[var(--line)] bg-white px-4 text-sm font-medium hover:bg-slate-50">
        <Share2 className="h-4 w-4" aria-hidden />{t("listing.share")}
      </button>
      <p role="status" className="sr-only">{msg}</p>
      {msg && <p className="mt-1 text-xs text-slate-600" aria-hidden>{msg}</p>}
    </div>
  );
}
