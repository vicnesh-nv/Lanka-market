import Link from "next/link";

export default function EmptyState({ title, text, href, cta }: { title: string; text: string; href?: string; cta?: string }) {
  return (
    <div className="rounded-xl border border-dashed border-[var(--line)] bg-white px-6 py-14 text-center">
      <h3 className="font-display text-xl font-bold">{title}</h3>
      <p className="mx-auto mt-1.5 max-w-sm text-slate-600">{text}</p>
      {href && cta && (
        <Link href={href} className="mt-5 inline-flex h-10 items-center rounded-full bg-[var(--tea)] px-5 text-sm font-semibold text-white hover:bg-[var(--tea-dark)]">{cta}</Link>
      )}
    </div>
  );
}
