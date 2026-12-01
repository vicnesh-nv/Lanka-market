import Link from "next/link";
import { Heart, Plus, Search } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getI18n } from "@/lib/i18n/server";
import UserMenu from "./UserMenu";
import MobileNav from "./MobileNav";
import PushSync from "@/components/push/PushSync";
import MessagesLink from "@/components/messages/MessagesLink";
import NotificationBell from "@/components/notifications/NotificationBell";
import LanguageSwitcher from "@/components/i18n/LanguageSwitcher";

function SearchBox({ className = "", placeholder, label }: { className?: string; placeholder: string; label: string }) {
  return (
    <form action="/browse" role="search" className={`relative ${className}`}>
      <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden />
      <input
        name="q" type="search" placeholder={placeholder} aria-label={label}
        className="h-10 w-full rounded-full border border-[var(--line)] bg-white pl-10 pr-4 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-[color:var(--tea)]"
      />
    </form>
  );
}

export default async function Navbar() {
  const { t } = await getI18n();
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const { data: profile } = user
    ? await supabase.from("profiles").select("full_name, avatar_url, roles").eq("id", user.id).single()
    : { data: null };
  const { count: unread } = user
    ? await supabase.from("notifications").select("id", { count: "exact", head: true }).eq("user_id", user.id).eq("is_read", false)
    : { count: 0 };
  const { count: unreadMsgs } = user
    ? await supabase.from("messages").select("id", { count: "exact", head: true }).is("read_at", null).neq("sender_id", user.id)
    : { count: 0 };

  return (
    <>
    <header className="site-header sticky top-0 z-40 border-b backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3 sm:gap-5">
        <Link href="/" className="brand-mark font-display shrink-0 text-xl font-bold sm:text-[1.35rem]">
          Lanka<span className="text-[var(--tea)]">Market</span>
        </Link>
        <SearchBox className="site-search mx-4 hidden max-w-md flex-1 md:block" placeholder={t("nav.searchPlaceholder")} label={t("nav.searchLabel")} />
        <nav className="ml-auto flex items-center gap-2" aria-label={t("nav.main")}>
          <LanguageSwitcher compact />
          {user && <NotificationBell key={unread ?? 0} userId={user.id} initialCount={unread ?? 0} />}
          {user && <MessagesLink key={`m${unreadMsgs ?? 0}`} userId={user.id} initialCount={unreadMsgs ?? 0} />}
          {user && (
            <Link href="/favorites" aria-label={t("nav.favorites")} className="rounded-full p-2 text-slate-600 hover:bg-slate-100">
              <Heart className="h-5 w-5" aria-hidden />
            </Link>
          )}
          <Link href="/listings/new" className="hidden h-10 items-center gap-1.5 rounded-full bg-[var(--saffron)] px-4 text-sm font-semibold text-[var(--ink)] transition-colors hover:brightness-95 md:inline-flex">
            <Plus className="h-4 w-4" aria-hidden />{t("nav.sell")}
          </Link>
          {user ? (
            <UserMenu name={profile?.full_name ?? ""} avatarUrl={profile?.avatar_url ?? null} isAdmin={!!profile?.roles?.includes("admin")} />
          ) : (
            <Link href="/login" className="inline-flex h-10 items-center rounded-full px-4 text-sm font-semibold hover:bg-slate-100">{t("nav.login")}</Link>
          )}
        </nav>
      </div>
      <div className="site-search px-4 pb-3 md:hidden"><SearchBox placeholder={t("nav.searchPlaceholder")} label={t("nav.searchLabel")} /></div>
    </header>
    <MobileNav loggedIn={!!user} userId={user?.id ?? null} unreadMessages={unreadMsgs ?? 0} />
    {user && <PushSync userId={user.id} />}
    </>
  );
}
