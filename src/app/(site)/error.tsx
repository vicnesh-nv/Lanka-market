"use client";

export default function SiteError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="mx-auto max-w-md px-4 py-24 text-center">
      <h1 className="font-display text-2xl font-bold">Something went wrong</h1>
      <p className="mt-2 text-slate-600">An unexpected error happened. You can try again, and if it keeps happening please come back a little later.</p>
      <button onClick={reset} className="mt-6 h-10 rounded-full bg-[var(--tea)] px-5 text-sm font-semibold text-white hover:bg-[var(--tea-dark)]">Try again</button>
    </main>
  );
}
