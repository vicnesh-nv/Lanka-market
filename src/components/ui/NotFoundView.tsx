import Link from "next/link";

export default function NotFoundView() {
  return (
    <main className="mx-auto flex max-w-md flex-col items-center px-4 py-24 text-center">
      <p className="font-display text-6xl font-bold text-[var(--tea)]">404</p>
      <h1 className="font-display mt-3 text-2xl font-bold">We couldn&apos;t find that page</h1>
      <p className="mt-2 text-slate-600">The link may be old, or the listing may have been sold or removed.</p>
      <div className="mt-6 flex gap-3">
        <Link href="/" className="inline-flex h-10 items-center rounded-full bg-[var(--tea)] px-5 text-sm font-semibold text-white hover:bg-[var(--tea-dark)]">Go home</Link>
        <Link href="/browse" className="inline-flex h-10 items-center rounded-full border border-[var(--line)] bg-white px-5 text-sm font-semibold hover:bg-slate-50">Browse listings</Link>
      </div>
    </main>
  );
}
