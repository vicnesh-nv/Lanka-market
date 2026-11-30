import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { firstOf } from "@/lib/messaging";
import { getI18n } from "@/lib/i18n/server";
import MessagesShell from "@/components/messages/MessagesShell";
import ConversationLink, { type ConversationItem } from "@/components/messages/ConversationLink";
import RefreshOnMessage from "@/components/messages/RefreshOnMessage";

export const metadata = { title: "Messages · LankaMarket", robots: { index: false, follow: false } };

export default async function MessagesLayout({ children }: { children: React.ReactNode }) {
  const { t } = await getI18n();
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/messages");

  const { data: convs } = await supabase
    .from("conversations")
    .select("id, buyer_id, seller_id, last_message_at, last_message_preview, listings(title)")
    .not("last_message_at", "is", null)
    .order("last_message_at", { ascending: false })
    .limit(50);
  const rows = convs ?? [];

  const otherIds = [...new Set(rows.map((c) => (c.buyer_id === user.id ? c.seller_id : c.buyer_id)))];
  const [{ data: profiles }, { data: unreadRows }] = await Promise.all([
    otherIds.length ? supabase.from("profiles").select("id, full_name, avatar_url").in("id", otherIds) : Promise.resolve({ data: [] }),
    supabase.from("messages").select("conversation_id").is("read_at", null).neq("sender_id", user.id).limit(1000),
  ]);
  const byId = new Map((profiles ?? []).map((p) => [p.id as string, p]));
  const unread = new Map<string, number>();
  (unreadRows ?? []).forEach((r) => unread.set(r.conversation_id, (unread.get(r.conversation_id) ?? 0) + 1));

  const items: ConversationItem[] = rows.map((c) => {
    const other = byId.get(c.buyer_id === user.id ? c.seller_id : c.buyer_id);
    return {
      id: c.id, otherName: other?.full_name ?? "", otherAvatar: other?.avatar_url ?? null,
      listingTitle: firstOf(c.listings as { title: string } | { title: string }[] | null)?.title ?? null,
      preview: c.last_message_preview ?? "", at: c.last_message_at as string, unread: unread.get(c.id) ?? 0,
    };
  });

  const list = (
    <>
      <h1 className="font-display border-b border-[var(--line)] px-4 py-3.5 text-xl font-bold">{t("nav.messages")}</h1>
      {items.length === 0 ? (
        <p className="px-4 py-10 text-center text-sm text-slate-600">{t("chat.noConversations")}</p>
      ) : (
        <ul>{items.map((c) => <li key={c.id}><ConversationLink c={c} /></li>)}</ul>
      )}
    </>
  );

  return (
    <>
      <RefreshOnMessage />
      <MessagesShell list={list}>{children}</MessagesShell>
    </>
  );
}
