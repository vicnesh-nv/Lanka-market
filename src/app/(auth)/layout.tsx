import Link from "next/link";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <aside className="hidden flex-col justify-between bg-[var(--tea-dark)] p-12 text-white lg:flex">
        <Link href="/" className="font-display text-2xl font-bold">
          Lanka<span className="text-[var(--saffron)]">Market</span>
        </Link>
        <div className="max-w-md space-y-4">
          <h2 className="font-display text-4xl font-bold leading-tight">
            Sell what you don&apos;t need. Find what you do, from Jaffna to Galle.
          </h2>
          <p className="text-emerald-100/80">
            Free to list, priced in rupees, and every listing comes from a real person near you.
          </p>
        </div>
        <p className="text-sm text-emerald-100/60">Meet in public places and check items before you pay.</p>
      </aside>
      <main className="flex items-center justify-center px-5 py-10">
        <div className="w-full max-w-sm">{children}</div>
      </main>
    </div>
  );
}
