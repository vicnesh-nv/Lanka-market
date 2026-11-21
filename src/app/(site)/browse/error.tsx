"use client";

export default function BrowseError({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="mx-auto max-w-md px-4 py-20 text-center">
      <h1 className="font-display text-2xl font-bold">Something went wrong</h1>
      <p className="mt-2 text-slate-600">We couldn&apos;t load the listings. Please try again.</p>
      <button onClick={reset} className="mt-5 h-10 rounded-full bg-[var(--tea)] px-5 text-sm font-semibold text-white hover:bg-[var(--tea-dark)]">Try again</button>
    </main>
  );
}
