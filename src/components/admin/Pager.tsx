import Link from "next/link";

export default function Pager({ basePath, page, totalPages, params }: { basePath: string; page: number; totalPages: number; params: Record<string, string> }) {
  if (totalPages <= 1) return null;
  const href = (p: number) => {
    const sp = new URLSearchParams(params);
    if (p > 1) sp.set("page", String(p)); else sp.delete("page");
    const qs = sp.toString();
    return `${basePath}${qs ? `?${qs}` : ""}`;
  };
  const btn = "rounded-lg border border-[var(--line)] bg-white px-4 py-2 text-sm font-medium hover:bg-slate-50";
  return (
    <nav aria-label="Pagination" className="mt-6 flex items-center justify-between">
      {page > 1 ? <Link href={href(page - 1)} className={btn}>Previous</Link> : <span />}
      <span className="text-sm text-slate-600">Page {page} of {totalPages}</span>
      {page < totalPages ? <Link href={href(page + 1)} className={btn}>Next</Link> : <span />}
    </nav>
  );
}
