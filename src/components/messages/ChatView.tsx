/* eslint-disable @next/next/no-img-element */
"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ImagePlus, Loader2, Send } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { compressImage } from "@/lib/image";
import { IMAGE_TYPES, MAX_IMAGE_BYTES } from "@/lib/validation/listing";
import { formatLKR } from "@/lib/i18n/format";
import { INTL } from "@/lib/i18n/config";
import { useI18n } from "@/lib/i18n/client";
import type { Msg } from "@/lib/messaging";
import Avatar from "@/components/layout/Avatar";
import MessageImage from "./MessageImage";
import LinkWarning from "@/components/ui/LinkWarning";
import ChatMenu from "./ChatMenu";

type Props = {
  conversationId: string;
  userId: string;
  other: { id: string; full_name: string; avatar_url: string | null };
  listing: { id: string; title: string; price: number; status: string; coverUrl: string | null } | null;
  initialMessages: Msg[];
  hasMore: boolean;
  blockedByMe: boolean;
  blockedEither: boolean;
  otherSuspended: boolean;
};

const COLUMNS = "id, sender_id, body, image_path, created_at, read_at";

export default function ChatView({ conversationId, userId, other, listing, initialMessages, hasMore, blockedByMe, blockedEither, otherSuspended }: Props) {
  const { t, locale } = useI18n();
  const dayLabel = (iso: string) => new Date(iso).toLocaleDateString(INTL[locale], { weekday: "short", day: "numeric", month: "short", timeZone: "Asia/Colombo" });
  const timeLabel = (iso: string) => new Date(iso).toLocaleTimeString(INTL[locale], { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Colombo" });
  const supabase = useMemo(() => createClient(), []);
  const [messages, setMessages] = useState<Msg[]>(initialMessages);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  const add = useCallback((m: Msg) => setMessages((p) => (p.some((x) => x.id === m.id) ? p : [...p, m])), []);
  const markRead = useCallback(async () => {
    if (document.visibilityState === "visible") {
      await supabase.rpc("mark_conversation_read", { p_conversation: conversationId });
      window.dispatchEvent(new Event("messages-read"));
    }
  }, [supabase, conversationId]);

  // Mark everything as read when the chat is open and visible.
  useEffect(() => {
    void markRead();
    document.addEventListener("visibilitychange", markRead);
    return () => document.removeEventListener("visibilitychange", markRead);
  }, [markRead]);

  // Live messages and live "seen" updates.
  useEffect(() => {
    let cancelled = false;
    let activeChannel: ReturnType<typeof supabase.channel> | null = null;

    async function setupRealtime() {
      const { data: { session } } = await supabase.auth.getSession();
      if (cancelled) return;

      if (session?.access_token) {
        supabase.realtime.setAuth(session.access_token);
      }

      activeChannel = supabase
        .channel(`chat:${conversationId}:${Date.now()}`)
        .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages", filter: `conversation_id=eq.${conversationId}` }, (payload) => {
          const m = payload.new as Msg;
          add(m);
          if (m.sender_id !== userId) void markRead();
        })
        .on("postgres_changes", { event: "UPDATE", schema: "public", table: "messages", filter: `conversation_id=eq.${conversationId}` }, (payload) => {
          const m = payload.new as Msg;
          setMessages((p) => p.map((x) => (x.id === m.id ? { ...x, read_at: m.read_at } : x)));
        })
        .subscribe();
    }

    void setupRealtime();

    return () => {
      cancelled = true;
      if (activeChannel) {
        supabase.removeChannel(activeChannel);
      }
    };
  }, [supabase, conversationId, userId, add, markRead]);

  useEffect(() => {
    const el = scroller.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages.length]);

  const canSend = !blockedEither && !otherSuspended;

  async function insertMessage(values: { body?: string; image_path?: string }) {
    const { data, error: err } = await supabase
      .from("messages").insert({ conversation_id: conversationId, sender_id: userId, ...values }).select(COLUMNS).single();
    if (err || !data) {
      setError(err?.message.includes("rate_limit") ? t("errors.tooFast") : t("errors.sendFailed"));
      return false;
    }
    add(data as Msg);
    return true;
  }

  async function onSend(e: React.FormEvent) {
    e.preventDefault();
    const body = text.trim();
    if (!body || sending || !canSend) return;
    if (body.length > 2000) return setError(t("errors.msgTooLong"));
    setSending(true);
    setError(null);
    if (await insertMessage({ body })) setText("");
    setSending(false);
  }

  async function onPickImage(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !canSend) return;
    setError(null);
    if (!IMAGE_TYPES[file.type]) return setError(t("errors.badImage"));
    if (file.size > MAX_IMAGE_BYTES) return setError(t("errors.imageTooBig5"));
    setSending(true);
    const img = await compressImage(file);
    const path = `${conversationId}/${crypto.randomUUID()}.${img.ext}`;
    const up = await supabase.storage.from("message-images").upload(path, img.blob, { contentType: img.blob.type });
    if (up.error) { setSending(false); return setError(t("errors.photoUploadFailed")); }
    await insertMessage({ image_path: path });
    setSending(false);
  }

  const lastMine = [...messages].reverse().find((m) => m.sender_id === userId);

  return (
    <div className="flex h-full flex-col">
      <header className="flex items-center gap-3 border-b border-[var(--line)] px-3 py-2.5">
        <Link href="/messages" aria-label={t("chat.back")} className="rounded-full p-2 hover:bg-slate-100 md:hidden"><ArrowLeft className="h-5 w-5" aria-hidden /></Link>
        <Link href={`/sellers/${other.id}`} className="flex min-w-0 flex-1 items-center gap-3 hover:underline">
          <Avatar name={other.full_name} url={other.avatar_url} size={40} />
          <span className="truncate font-semibold">{other.full_name || t("ui.userFallback")}</span>
        </Link>
        <ChatMenu otherId={other.id} otherName={other.full_name} conversationId={conversationId} blockedByMe={blockedByMe} />
      </header>

      {listing ? (
        <Link href={`/listings/${listing.id}`} className="flex items-center gap-3 border-b border-[var(--line)] bg-slate-50 px-3 py-2.5 hover:bg-slate-100">
          <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-slate-200">{listing.coverUrl && <img src={listing.coverUrl} alt="" className="h-full w-full object-cover" />}</div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{listing.title}</p>
            <p className="text-sm text-slate-600">{formatLKR(listing.price, locale)}{listing.status === "sold" && <span className="ml-2 rounded-full bg-[var(--ink)] px-2 py-0.5 text-xs font-medium text-white">{t("listing.sold")}</span>}</p>
          </div>
        </Link>
      ) : (
        <p className="border-b border-[var(--line)] bg-slate-50 px-3 py-2.5 text-sm text-slate-500">{t("errors.listingUnavailable")}</p>
      )}

      <div ref={scroller} className="flex-1 space-y-1.5 overflow-y-auto px-3 py-4" role="log" aria-live="polite" aria-label={t("nav.messages")}>
        {hasMore && <p className="pb-2 text-center text-xs text-slate-500">{t("chat.showingLatest", { count: initialMessages.length })}</p>}
        {messages.length === 0 && <p className="py-10 text-center text-sm text-slate-500">{t("chat.sayHello")}</p>}
        {messages.map((m, i) => {
          const mine = m.sender_id === userId;
          const newDay = i === 0 || dayLabel(messages[i - 1].created_at) !== dayLabel(m.created_at);
          return (
            <div key={m.id}>
              {newDay && <p className="py-2 text-center text-xs text-slate-500"><time suppressHydrationWarning>{dayLabel(m.created_at)}</time></p>}
              <div className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                <div className={`max-w-[80%] rounded-2xl px-3.5 py-2 ${mine ? "rounded-br-md bg-[var(--tea)] text-white" : "rounded-bl-md border border-[var(--line)] bg-white"}`}>
                  {m.image_path && <MessageImage path={m.image_path} />}
                  {m.body && <p className={`whitespace-pre-wrap break-words text-[15px] ${m.image_path ? "mt-1.5" : ""}`}>{m.body}</p>}
                  {m.body && <LinkWarning text={m.body} compact />}
                  <p className={`mt-0.5 text-right text-[11px] ${mine ? "text-emerald-100" : "text-slate-400"}`}><time suppressHydrationWarning>{timeLabel(m.created_at)}</time></p>
                </div>
              </div>
              {mine && lastMine?.id === m.id && m.read_at && <p className="pr-1 text-right text-[11px] text-slate-500">{t("chat.seen")}</p>}
            </div>
          );
        })}
      </div>

            <div className="border-t border-[var(--line)] p-3">
        {!canSend ? (
          <p className="rounded-lg bg-slate-50 px-3.5 py-3 text-center text-sm text-slate-600">
            {otherSuspended ? t("chat.suspendedNote") : blockedByMe ? t("chat.youBlocked") : t("chat.cantSend")}
          </p>
        ) : (
          <form onSubmit={onSend} className="flex items-end gap-2">
            <input ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp" onChange={onPickImage} className="sr-only" aria-label={t("chat.sendPhoto")} />
            <button type="button" onClick={() => fileInput.current?.click()} disabled={sending} aria-label={t("chat.attachPhoto")} className="rounded-full p-2.5 text-slate-600 hover:bg-slate-100 disabled:opacity-50">
              <ImagePlus className="h-5 w-5" aria-hidden />
            </button>
            <textarea
              value={text} onChange={(e) => setText(e.target.value)} rows={1} maxLength={2000} placeholder={t("chat.writeMessage")} aria-label={t("chat.writeMessage")}
              onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && window.matchMedia("(pointer: fine)").matches) { e.preventDefault(); e.currentTarget.form?.requestSubmit(); } }}
              className="max-h-32 min-h-10 flex-1 resize-none rounded-2xl border border-[var(--line)] bg-white px-4 py-2 text-[15px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[color:var(--tea)]"
            />
            <button disabled={sending || !text.trim()} aria-label={t("chat.sendMessage")} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--tea)] text-white hover:bg-[var(--tea-dark)] disabled:opacity-50">
              {sending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Send className="h-4 w-4" aria-hidden />}
            </button>
          </form>
        )}
        {error && <p role="alert" className="mt-2 text-sm text-[var(--danger)]">{error}</p>}
      </div>
    </div>
  );
}
