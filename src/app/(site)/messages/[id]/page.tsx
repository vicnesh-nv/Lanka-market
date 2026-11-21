import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { publicImageUrl } from "@/lib/utils";
import { firstOf, type Msg } from "@/lib/messaging";
import ChatView from "@/components/messages/ChatView";

const PAGE = 100;

export default async function ChatPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect(`/login?next=/messages/${id}`);

  // Row-level security: this only returns the conversation if you are one of its two people.
  const { data: conv } = await supabase.from("conversations").select("id, listing_id, buyer_id, seller_id").eq("id", id).maybeSingle();
  if (!conv) notFound();
  const otherId = conv.buyer_id === user.id ? conv.seller_id : conv.buyer_id;

  const [{ data: other }, listingRes, { data: msgs }, { data: myBlock }, { data: blockedEither }] = await Promise.all([
    supabase.from("profiles").select("id, full_name, avatar_url, is_suspended").eq("id", otherId).single(),
    conv.listing_id
      ? supabase.from("listings").select("id, title, price, status, listing_images(storage_path, position)").eq("id", conv.listing_id).maybeSingle()
      : Promise.resolve({ data: null }),
    supabase.from("messages").select("id, sender_id, body, image_path, created_at, read_at").eq("conversation_id", id).order("created_at", { ascending: false }).limit(PAGE),
    supabase.from("user_blocks").select("blocked_id").eq("blocker_id", user.id).eq("blocked_id", otherId).maybeSingle(),
    supabase.rpc("is_blocked_between", { a: user.id, b: otherId }),
  ]);
  if (!other) notFound();

  const l = listingRes.data as { id: string; title: string; price: number; status: string; listing_images: { storage_path: string; position: number }[] } | null;
  const cover = l ? firstOf([...l.listing_images].sort((a, b) => a.position - b.position)) : null;
  const ordered = [...((msgs ?? []) as Msg[])].reverse();

  return (
    <ChatView
      conversationId={id}
      userId={user.id}
      other={{ id: other.id, full_name: other.full_name, avatar_url: other.avatar_url }}
      listing={l && l.status !== "removed" ? { id: l.id, title: l.title, price: l.price, status: l.status, coverUrl: cover ? publicImageUrl(cover.storage_path) : null } : null}
      initialMessages={ordered}
      hasMore={(msgs ?? []).length === PAGE}
      blockedByMe={!!myBlock}
      blockedEither={!!blockedEither}
      otherSuspended={!!other.is_suspended}
    />
  );
}
