import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getI18n } from "@/lib/i18n/server";
import NotificationItem from "@/components/notifications/NotificationItem";
import MarkAllReadButton from "@/components/notifications/MarkAllReadButton";
import EmptyState from "@/components/listings/EmptyState";

export const metadata = { title: "Notifications · LankaMarket" };

export default async function NotificationsPage() {
  const { t } = await getI18n();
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
    <main className="mx-auto max-w-2xl px-4 py-10">
      <div className="mb-6 flex items-center justify-between gap-3">
        <h1 className="font-display text-3xl font-bold">{t("notif.title")}</h1>
        <div className="flex items-center gap-2">
          <Link href="/settings/notifications" className="h-9 rounded-lg border border-[var(--line)] bg-white px-4 text-sm font-medium leading-9 hover:bg-slate-50">{t("notif.settings")}</Link>
          {unread > 0 && <MarkAllReadButton />}
        </div>
      </div>
      {error ? (
        <EmptyState title={t("notif.loadError")} text={t("notif.refresh")} />
      ) : items.length === 0 ? (
        <EmptyState title={t("notif.caughtUp")} text={t("notif.caughtUpText")} />
      ) : (
        <ul className="space-y-2.5">{items.map((n) => <li key={n.id}><NotificationItem n={n} /></li>)}</ul>
      )}
      {items.length === 50 && <p className="mt-4 text-center text-sm text-slate-500">{t("notif.showing50")}</p>}
    </main>
  );
}
