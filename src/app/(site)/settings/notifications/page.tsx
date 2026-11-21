import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import NotificationSettings, { type Prefs } from "@/components/push/NotificationSettings";

export const metadata = { title: "Notification settings · LankaMarket", robots: { index: false, follow: false } };

const DEFAULTS: Prefs = { messages: true, reviews: true, listings: true, verification: true, favorites: true, announcements: true };

export default async function NotificationSettingsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/settings/notifications");

  const { data } = await supabase.from("push_preferences").select("messages, reviews, listings, verification, favorites, announcements").eq("user_id", user.id).maybeSingle();

  return (
    <main className="mx-auto max-w-2xl px-4 py-10">
      <Link href="/notifications" className="text-sm font-medium text-[var(--tea)] hover:underline">← Notifications</Link>
      <h1 className="font-display mb-6 text-3xl font-bold">Notification settings</h1>
      <NotificationSettings userId={user.id} initialPrefs={{ ...DEFAULTS, ...(data ?? {}) }} />
    </main>
  );
}
