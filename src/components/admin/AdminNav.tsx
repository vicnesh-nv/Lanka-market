"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/moderation", label: "Moderation" },
  { href: "/admin/verification", label: "Verification" },
  { href: "/admin/promotions", label: "Promotions" },
  { href: "/admin/users", label: "Users" },
  { href: "/admin/listings", label: "Listings" },
  { href: "/admin/categories", label: "Categories" },
  { href: "/admin/reports", label: "Reports" },
  { href: "/admin/reviews", label: "Reviews" },
  { href: "/admin/announcements", label: "Announcements" },
];

export default function AdminNav({ openReports, moderation = 0, verification = 0, promotions = 0 }: { openReports: number; moderation?: number; verification?: number; promotions?: number }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Admin" className="mb-6 flex gap-1 overflow-x-auto border-b border-[var(--line)]">
      {ITEMS.map((it) => {
        const active = it.href === "/admin" ? pathname === "/admin" : pathname.startsWith(it.href);
        return (
          <Link key={it.href} href={it.href} aria-current={active ? "page" : undefined}
            className={`-mb-px flex shrink-0 items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-medium ${active ? "border-[var(--tea)] text-[var(--tea)]" : "border-transparent text-slate-600 hover:text-[var(--ink)]"}`}>
            {it.label}
            {(it.href === "/admin/reports" ? openReports : it.href === "/admin/moderation" ? moderation : it.href === "/admin/verification" ? verification : it.href === "/admin/promotions" ? promotions : 0) > 0 && (
              <span className="rounded-full bg-[var(--danger)] px-1.5 text-xs font-semibold text-white">{it.href === "/admin/reports" ? openReports : it.href === "/admin/moderation" ? moderation : it.href === "/admin/verification" ? verification : promotions}</span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}
