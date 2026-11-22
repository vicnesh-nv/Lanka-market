import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import NotificationItem from "@/components/notifications/NotificationItem";
import MarkAllReadButton from "@/components/notifications/MarkAllReadButton";
import EmptyState from "@/components/listings/EmptyState";

export const metadata = { title: "Notifications · LankaMarket" };

export default async function NotificationsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/notifications");

  const { data, error } = await supabase
    .from("notifications")
    .select("id, type, title, body, link, is_read, created_at")
    .order("created_at", { ascending: false })
    .limit(50);
  const items = data ?? [];
  const unread = items.filter((n) => !n.is_read).length;

  return (
    <main className="mx-auto max-w-2xl px-4 py-8 sm:py-10">
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="font-display text-3xl font-bold">Notifications</h1>
        <div className="flex flex-wrap items-center gap-2 [&>button]:whitespace-nowrap [&>button]:shrink-0">
          <Link href="/settings/notifications" className="inline-flex h-9 shrink-0 items-center whitespace-nowrap rounded-lg border border-[var(--line)] bg-white px-4 text-sm font-medium hover:bg-slate-50">Settings</Link>
          {unread > 0 && <MarkAllReadButton />}
        </div>
      </div>
      {error ? (
        <EmptyState title="Couldn't load notifications" text="Refresh the page to try again." />
      ) : items.length === 0 ? (
        <EmptyState title="You're all caught up" text="We'll tell you here when a listing you saved gets cheaper or sells, and about anything important on your account." />
      ) : (
        <ul className="space-y-2.5">{items.map((n) => <li key={n.id}><NotificationItem n={n} /></li>)}</ul>
      )}
      {items.length === 50 && <p className="mt-4 text-center text-sm text-slate-500">Showing your 50 most recent notifications.</p>}
    </main>
  );
}
