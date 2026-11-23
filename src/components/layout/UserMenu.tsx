"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { BadgeCheck, Bell, ChevronDown, LayoutDashboard, LogOut, ShieldCheck, ShoppingBag, User } from "lucide-react";
import Avatar from "./Avatar";
import { logout } from "@/app/auth/actions";
import { forgetThisDevice } from "@/lib/push-client";
import { useI18n } from "@/lib/i18n/client";

export default function UserMenu({ name, avatarUrl, isAdmin }: { name: string; avatarUrl: string | null; isAdmin: boolean }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const logoutForm = useRef<HTMLFormElement>(null);

  useEffect(() => {
    const onDown = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onDown); document.removeEventListener("keydown", onKey); };
  }, []);

  const item = "flex w-full items-center gap-2.5 px-3.5 py-2.5 text-sm text-[var(--ink)] hover:bg-slate-50";

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-haspopup="menu" aria-label={t("nav.accountMenu")}
        className="flex items-center gap-1.5 rounded-full p-0.5 pr-1.5 hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[color:var(--tea)]"
      >
        <Avatar name={name} url={avatarUrl} />
        <ChevronDown className="h-4 w-4 text-slate-500" aria-hidden />
      </button>
      {open && (
        <div role="menu" className="absolute right-0 z-50 mt-2 w-56 overflow-hidden rounded-xl border border-[var(--line)] bg-white py-1 shadow-lg">
          <p className="truncate border-b border-[var(--line)] px-3.5 py-2.5 text-sm font-semibold">{name || t("nav.yourAccount")}</p>
          <Link href="/dashboard" className={item} onClick={() => setOpen(false)}><LayoutDashboard className="h-4 w-4" aria-hidden />{t("nav.myListings")}</Link>
          <Link href="/purchases" className={item} onClick={() => setOpen(false)}><ShoppingBag className="h-4 w-4" aria-hidden />{t("nav.myPurchases")}</Link>
          <Link href="/verification" className={item} onClick={() => setOpen(false)}><BadgeCheck className="h-4 w-4" aria-hidden />{t("nav.verification")}</Link>
          <Link href="/settings/notifications" className={item} onClick={() => setOpen(false)}><Bell className="h-4 w-4" aria-hidden />{t("nav.notificationSettings")}</Link>
          <Link href="/profile" className={item} onClick={() => setOpen(false)}><User className="h-4 w-4" aria-hidden />{t("nav.editProfile")}</Link>
          {isAdmin && <Link href="/admin" className={item} onClick={() => setOpen(false)}><ShieldCheck className="h-4 w-4" aria-hidden />{t("nav.admin")}</Link>}
          <form ref={logoutForm} action={logout} className="border-t border-[var(--line)]">
            <button type="button" className={item} onClick={async () => { await forgetThisDevice(); logoutForm.current?.requestSubmit(); }}><LogOut className="h-4 w-4" aria-hidden />{t("nav.logout")}</button>
          </form>
        </div>
      )}
    </div>
  );
}
