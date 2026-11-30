"use client";

import Link from "next/link";
import { markNotificationRead } from "@/app/notifications/actions";
import { timeAgo } from "@/lib/i18n/format";
import { useI18n } from "@/lib/i18n/client";
import NotificationIcon from "./NotificationIcon";

type N = { id: string; type: string; title: string; body: string | null; link: string | null; is_read: boolean; created_at: string };

export default function NotificationItem({ n }: { n: N }) {
  const { t, locale } = useI18n();
  const inner = (
    <div className={`flex gap-3 rounded-xl border p-4 ${n.is_read ? "border-[var(--line)] bg-white" : "border-emerald-200 bg-emerald-50/60"}`}>
      <NotificationIcon type={n.type} />
      <div className="min-w-0 flex-1">
        <p className="flex items-start justify-between gap-2">
          <span className="font-medium">{n.title}</span>
          {!n.is_read && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[var(--tea)]" aria-label={t("ui.unread")} />}
        </p>
        {n.body && <p className="mt-0.5 break-words text-sm text-slate-600">{n.body}</p>}
        <p className="mt-1 text-xs text-slate-500">{timeAgo(n.created_at, locale)}</p>
      </div>
    </div>
  );
  const onOpen = () => { if (!n.is_read) void markNotificationRead(n.id); };

  return n.link ? (
    <Link href={n.link} onClick={onOpen} className="block rounded-xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--tea)]">{inner}</Link>
  ) : (
    <button type="button" onClick={onOpen} className="block w-full rounded-xl text-left">{inner}</button>
  );
}
