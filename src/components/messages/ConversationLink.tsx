"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import Avatar from "@/components/layout/Avatar";
import { timeAgo } from "@/lib/i18n/format";
import { useI18n } from "@/lib/i18n/client";

export type ConversationItem = {
  id: string;
  otherName: string;
  otherAvatar: string | null;
  listingTitle: string | null;
  preview: string;
  at: string;
  unread: number;
};

export default function ConversationLink({ c }: { c: ConversationItem }) {
  const { t, locale } = useI18n();
  const pathname = usePathname();
  const router = useRouter();
  const active = pathname === `/messages/${c.id}`;
  const targetUnread = active ? 0 : c.unread;
  const [unread, setUnread] = useState(targetUnread);
  const [prevTarget, setPrevTarget] = useState(targetUnread);

  if (targetUnread !== prevTarget) {
    setPrevTarget(targetUnread);
    setUnread(targetUnread);
  }

  useEffect(() => {
    const onRead = () => {
      if (active) setUnread(0);
      router.refresh();
    };
    window.addEventListener("messages-read", onRead);
    return () => window.removeEventListener("messages-read", onRead);
  }, [active, router]);

  return (
    <Link
      href={`/messages/${c.id}`}
      aria-current={active ? "page" : undefined}
      className={`flex gap-3 border-b border-[var(--line)] px-4 py-3 hover:bg-slate-50 ${active ? "bg-emerald-50/70" : ""}`}
    >
      <Avatar name={c.otherName} url={c.otherAvatar} size={44} />
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-2">
          <p className={`truncate ${unread ? "font-semibold" : "font-medium"}`}>{c.otherName || t("ui.userFallback")}</p>
          <span suppressHydrationWarning className="shrink-0 text-xs text-slate-500">{timeAgo(c.at, locale)}</span>
        </div>
        {c.listingTitle && <p className="truncate text-xs text-[var(--tea)]">{c.listingTitle}</p>}
        <div className="flex items-center justify-between gap-2">
          <p className={`truncate text-sm ${unread ? "font-medium text-[var(--ink)]" : "text-slate-600"}`}>{c.preview}</p>
          {unread > 0 && (
            <span
              className="min-w-5 shrink-0 rounded-full bg-[var(--tea)] px-1.5 text-center text-xs font-semibold leading-5 text-white"
              aria-label={t("chat.unreadCount", { count: unread })}
            >
              {unread}
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}
