"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, LogIn, MessageCircle, Plus, Search, User } from "lucide-react";
import { useUnreadMessages } from "@/lib/useUnreadMessages";
import { useI18n } from "@/lib/i18n/client";

function ChatsTab({ userId, initial, active, cls }: { userId: string; initial: number; active: boolean; cls: string }) {
  const { t } = useI18n();
  const count = useUnreadMessages(userId, initial);
  return (
    <Link href="/messages" className={cls} aria-label={count > 0 ? t("nav.messagesUnread", { count }) : t("nav.messages")} aria-current={active ? "page" : undefined}>
      <span className="relative">
        <MessageCircle className="h-5 w-5" aria-hidden />
        {count > 0 && <span aria-hidden className="absolute -right-2 -top-1.5 min-w-4 rounded-full bg-[var(--danger)] px-1 text-center text-[10px] font-semibold leading-4 text-white">{count > 99 ? "99+" : count}</span>}
      </span>
      {t("nav.chats")}
    </Link>
  );
}

export default function MobileNav({ loggedIn, userId, unreadMessages }: { loggedIn: boolean; userId: string | null; unreadMessages: number }) {
  const { t } = useI18n();
  const pathname = usePathname();
  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));
  const item = (active: boolean) =>
    `relative flex flex-1 flex-col items-center gap-0.5 py-2 text-[11px] font-medium ${active ? "text-[var(--tea)]" : "text-slate-500"}`;

  return (
    <nav aria-label={t("nav.mobile")} className="fixed inset-x-0 bottom-0 z-40 border-t border-[var(--line)] bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
      <div className="mobile-nav-inner mx-auto max-w-md">
        <div className="mobile-nav-groups flex items-center justify-between">
          <div className="mobile-nav-group flex justify-around">
            <Link href="/" className={item(isActive("/"))} aria-current={isActive("/") ? "page" : undefined}><Home className="h-5 w-5" aria-hidden />{t("nav.home")}</Link>
            <Link href="/browse" className={item(isActive("/browse"))} aria-current={isActive("/browse") ? "page" : undefined}><Search className="h-5 w-5" aria-hidden />{t("nav.browse")}</Link>
          </div>
          <div className="mobile-nav-group flex justify-around">
            {loggedIn && userId ? (
              <>
                <ChatsTab userId={userId} initial={unreadMessages} active={isActive("/messages")} cls={item(isActive("/messages"))} />
                <Link href="/dashboard" className={item(isActive("/dashboard") || isActive("/profile"))}><User className="h-5 w-5" aria-hidden />{t("nav.me")}</Link>
              </>
            ) : (
              <Link href="/login" className={item(isActive("/login"))}><LogIn className="h-5 w-5" aria-hidden />{t("nav.login")}</Link>
            )}
          </div>
        </div>
        <Link href="/listings/new" className="mobile-sell-tab text-[11px] font-medium text-slate-700">
          <span className="mobile-sell-button"><Plus className="h-6 w-6" aria-hidden /></span>
          {t("nav.sell")}
        </Link>
      </div>
    </nav>
  );
}
