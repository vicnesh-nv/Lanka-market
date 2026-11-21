"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";

export default function ActionButton({
  action, label, confirmText, danger = false,
}: { action: () => Promise<{ ok: boolean; error?: string }>; label: string; confirmText?: string; danger?: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const base = "inline-flex h-8 items-center rounded-lg border px-3 text-sm font-medium disabled:opacity-60";
  const tone = danger ? "border-red-200 text-[var(--danger)] hover:bg-red-50" : "border-[var(--line)] hover:bg-slate-50";

  function run() {
    setError(null);
    start(async () => {
      const res = await action();
      if (!res.ok) setError(res.error ?? "Something went wrong.");
      setConfirming(false);
      router.refresh();
    });
  }

  if (confirming) {
    return (
      <span className="inline-flex flex-wrap items-center gap-2 text-sm" role="group" aria-label="Confirm">
        {confirmText}
        <button disabled={pending} onClick={run} className={`${base} border-transparent bg-[var(--danger)] text-white`}>{pending ? "Working..." : "Yes"}</button>
        <button disabled={pending} onClick={() => setConfirming(false)} className={`${base} border-[var(--line)]`}>No</button>
      </span>
    );
  }
  return (
    <span className="inline-flex flex-col gap-1">
      <button disabled={pending} onClick={() => (confirmText ? setConfirming(true) : run())} className={`${base} ${tone}`}>{pending ? "Working..." : label}</button>
      {error && <span role="alert" className="text-xs text-[var(--danger)]">{error}</span>}
    </span>
  );
}
