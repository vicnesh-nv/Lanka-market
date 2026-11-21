import Link from "next/link";

export default function Footer() {
  return (
    <footer className="mt-16 border-t border-[var(--line)] pt-8 pb-24 md:pb-8 text-sm text-slate-600">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 sm:flex-row sm:items-center sm:justify-between">
        <p>© {new Date().getFullYear()} LankaMarket. We connect buyers and sellers; we don&apos;t sell items ourselves.</p>
        <p>Meet in public places and check items before you pay. <Link href="/browse" className="font-medium text-[var(--tea)] hover:underline">Browse listings</Link></p>
      </div>
    </footer>
  );
}
