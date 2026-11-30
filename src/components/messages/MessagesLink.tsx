"use client";

import Link from "next/link";
import { MessageCircle } from "lucide-react";
import { useUnreadMessages } from "@/lib/useUnreadMessages";
import { useI18n } from "@/lib/i18n/client";

export default function MessagesLink({ userId, initialCount }: { userId: string; initialCount: number }) {
  const { t } = useI18n();
  const count = useUnreadMessages(userId, initialCount);
  return (
    <Link href="/messages" aria-label={count > 0 ? t("nav.messagesUnread", { count }) : t("nav.messages")} className="relative hidden rounded-full p-2 text-slate-600 hover:bg-slate-100 md:block">
      <MessageCircle className="h-5 w-5" aria-hidden />
      {count > 0 && <span aria-hidden className="absolute right-0.5 top-0.5 min-w-4 rounded-full bg-[var(--danger)] px-1 text-center text-[10px] font-semibold leading-4 text-white">{count > 99 ? "99+" : count}</span>}
    </Link>
  );
}
