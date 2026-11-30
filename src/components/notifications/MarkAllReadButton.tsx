"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { markAllNotificationsRead } from "@/app/notifications/actions";
import { useI18n } from "@/lib/i18n/client";

export default function MarkAllReadButton() {
  const { t } = useI18n();
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <button
      disabled={pending}
      onClick={() => start(async () => { await markAllNotificationsRead(); router.refresh(); })}
      className="h-9 rounded-lg border border-[var(--line)] bg-white px-4 text-sm font-medium hover:bg-slate-50 disabled:opacity-60"
    >
      {pending ? t("notif.marking") : t("notif.markAll")}
    </button>
  );
}
