"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Heart } from "lucide-react";
import { setFavorite } from "@/app/favorites/actions";
import { useI18n } from "@/lib/i18n/client";

export default function FavoriteButton({
  listingId, initial, loggedIn, variant = "icon",
}: { listingId: string; initial: boolean; loggedIn: boolean; variant?: "icon" | "button" }) {
  const { t } = useI18n();
  const router = useRouter();
  const pathname = usePathname();
  const [fav, setFav] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [, start] = useTransition();

  const iconCls = "flex h-9 w-9 items-center justify-center rounded-full bg-white/90 shadow-sm hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-[color:var(--tea)]";
  const btnCls = "inline-flex h-11 items-center gap-2 rounded-lg border border-[var(--line)] bg-white px-4 text-sm font-medium hover:bg-slate-50";
  const cls = variant === "icon" ? iconCls : btnCls;
  const heart = <Heart className={`h-5 w-5 ${fav ? "fill-rose-500 text-rose-500" : "text-slate-600"}`} aria-hidden />;

  if (!loggedIn) {
    return (
      <Link href={`/login?next=${encodeURIComponent(pathname)}`} aria-label={t("listing.loginToSave")} className={cls}>
        {heart}{variant === "button" && t("listing.save")}
      </Link>
    );
  }

  function toggle(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    const next = !fav;
    setFav(next); // optimistic: update instantly, undo if the server says no
    setError(null);
    start(async () => {
      const res = await setFavorite(listingId, next);
      if (!res.ok) { setFav(!next); setError(res.error ?? "Something went wrong."); return; }
      router.refresh();
    });
  }

  return (
    <>
      <button
        type="button" onClick={toggle} aria-pressed={fav}
        aria-label={variant === "icon" ? (fav ? t("listing.removeFromFavorites") : t("listing.saveToFavorites")) : undefined}
        className={cls}
      >
        {heart}{variant === "button" && (fav ? t("listing.saved") : t("listing.save"))}
      </button>
      {error && <span role="alert" className="sr-only">{error}</span>}
    </>
  );
}
