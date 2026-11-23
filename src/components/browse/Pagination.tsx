import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { getI18n } from "@/lib/i18n/server";

export default async function Pagination({ page, totalPages, params }: { page: number; totalPages: number; params: Record<string, string> }) {
  if (totalPages <= 1) return null;
  const { t } = await getI18n();
  const href = (p: number) => {
    const sp = new URLSearchParams(params);
    if (p > 1) sp.set("page", String(p)); else sp.delete("page");
    const qs = sp.toString();
    return `/browse${qs ? `?${qs}` : ""}`;
  };
  const btn = "inline-flex h-10 items-center gap-1 rounded-lg border border-[var(--line)] bg-white px-4 text-sm font-medium hover:bg-slate-50";
  return (
    <nav aria-label={t("paging.label")} className="mt-8 flex items-center justify-between">
      {page > 1 ? <Link href={href(page - 1)} className={btn}><ChevronLeft className="h-4 w-4" aria-hidden />{t("paging.previous")}</Link> : <span />}
      <span className="text-sm text-slate-600">{t("paging.pageOf", { page, total: totalPages })}</span>
      {page < totalPages ? <Link href={href(page + 1)} className={btn}>{t("paging.next")}<ChevronRight className="h-4 w-4" aria-hidden /></Link> : <span />}
    </nav>
  );
}
