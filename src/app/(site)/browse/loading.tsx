import { ListingCardSkeleton } from "@/components/listings/ListingCard";

export default function Loading() {
  return (
    <main className="mx-auto max-w-6xl px-4 py-8" aria-busy="true">
      <div className="grid gap-6 lg:grid-cols-[260px_minmax(0,1fr)]">
        <div className="hidden h-96 animate-pulse rounded-xl border border-[var(--line)] bg-white lg:block" />
        <div>
          <div className="mb-6 h-8 w-56 animate-pulse rounded bg-slate-200" />
          <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => <ListingCardSkeleton key={i} />)}
          </div>
        </div>
      </div>
    </main>
  );
}
