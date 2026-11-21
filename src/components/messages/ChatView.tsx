/* eslint-disable @next/next/no-img-element */
"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ImagePlus, Loader2, Send, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { compressImage } from "@/lib/image";
import { IMAGE_TYPES, MAX_IMAGE_BYTES } from "@/lib/validation/listing";
import { formatLKR } from "@/lib/utils";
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

type PendingImage = {
  id: string;
  file: File;
  previewUrl: string;
};

const MAX_CHAT_IMAGES = 5;
const COLUMNS = "id, sender_id, body, image_path, created_at, read_at";
const dayLabel = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
const timeLabel = (iso: string) =>
  new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });

export default function ChatView({
  conversationId,
  userId,
  other,
  listing,
  initialMessages,
  hasMore,
  blockedByMe,
  blockedEither,
  otherSuspended,
}: Props) {
  const supabase = useMemo(() => createClient(), []);
  const [messages, setMessages] = useState<Msg[]>(initialMessages);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pendingImages, setPendingImages] = useState<PendingImage[]>([]);
  const scroller = useRef<HTMLDivElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  const add = useCallback(
    (m: Msg) => setMessages((p) => (p.some((x) => x.id === m.id) ? p : [...p, m])),
    []
  );

  const markRead = useCallback(async () => {
    if (document.visibilityState === "visible") {
      await supabase.rpc("mark_conversation_read", { p_conversation: conversationId });
      window.dispatchEvent(new Event("messages-read"));
    }
  }, [supabase, conversationId]);

  useEffect(() => {
    void markRead();
    document.addEventListener("visibilitychange", markRead);
    return () => document.removeEventListener("visibilitychange", markRead);
  }, [markRead]);

  useEffect(() => {
    let cancelled = false;
    let activeChannel: ReturnType<typeof supabase.channel> | null = null;

    async function setupRealtime() {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (cancelled) return;
      if (session?.access_token) {
        supabase.realtime.setAuth(session.access_token);
      }

      activeChannel = supabase
        .channel(`chat:${conversationId}:${Date.now()}`)
        .on(
          "postgres_changes",
          {
            event: "INSERT",
            schema: "public",
            table: "messages",
            filter: `conversation_id=eq.${conversationId}`,
          },
          (payload) => {
            const m = payload.new as Msg;
            add(m);
            if (m.sender_id !== userId) void markRead();
          }
        )
        .on(
          "postgres_changes",
          {
            event: "UPDATE",
            schema: "public",
            table: "messages",
            filter: `conversation_id=eq.${conversationId}`,
          },
          (payload) => {
            const m = payload.new as Msg;
            setMessages((p) =>
              p.map((x) => (x.id === m.id ? { ...x, read_at: m.read_at } : x))
            );
          }
        )
        .subscribe();
    }

    void setupRealtime();
    return () => {
      cancelled = true;
      if (activeChannel) supabase.removeChannel(activeChannel);
    };
  }, [supabase, conversationId, userId, add, markRead]);

  useEffect(() => {
    const el = scroller.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages.length]);

  const canSend = !blockedEither && !otherSuspended;

  function removePendingImage(id: string) {
    setPendingImages((prev) => {
      const target = prev.find((img) => img.id === id);
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((img) => img.id !== id);
    });
  }

  function clearAllPendingImages() {
    setPendingImages((prev) => {
      prev.forEach((img) => URL.revokeObjectURL(img.previewUrl));
      return [];
    });
  }

  async function insertMessage(values: { body?: string; image_path?: string }) {
    const { data, error: err } = await supabase
      .from("messages")
      .insert({ conversation_id: conversationId, sender_id: userId, ...values })
      .select(COLUMNS)
      .single();

    if (err || !data) {
      setError(
        err?.message.includes("rate_limit")
          ? "You're sending messages too fast. Wait a little and try again."
          : "Couldn't send. You may no longer be able to message this person."
      );
      return false;
    }
    add(data as Msg);
    return true;
  }

  async function onSend(e: React.FormEvent) {
    e.preventDefault();
    const body = text.trim();
    if ((!body && pendingImages.length === 0) || sending || !canSend) return;
    if (body.length > 2000) return setError("Messages can be up to 2000 characters.");

    setSending(true);
    setError(null);

    if (pendingImages.length === 0) {
      const ok = await insertMessage({ body });
      if (ok) setText("");
      setSending(false);
      return;
    }

    const remaining: PendingImage[] = [];
    let textSent = false;

    for (let i = 0; i < pendingImages.length; i++) {
      const item = pendingImages[i];
      const img = await compressImage(item.file);
      const path = `${conversationId}/${crypto.randomUUID()}.${img.ext}`;
      const up = await supabase.storage
        .from("message-images")
        .upload(path, img.blob, { contentType: img.blob.type });

      if (up.error) {
        setError("One or more photos failed to upload. Try again.");
        remaining.push(...pendingImages.slice(i));
        break;
      }

      const caption = !textSent && body ? body : undefined;
      const ok = await insertMessage({
        ...(caption ? { body: caption } : {}),
        image_path: path,
      });

      if (!ok) {
        remaining.push(...pendingImages.slice(i));
        break;
      }

      URL.revokeObjectURL(item.previewUrl);
      if (caption) textSent = true;
    }

    setPendingImages(remaining);
    if (textSent || remaining.length === 0) {
      setText("");
    }
    setSending(false);
  }

  function onPickImages(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (files.length === 0 || !canSend) return;
    setError(null);

    const availableSlots = MAX_CHAT_IMAGES - pendingImages.length;
    if (availableSlots <= 0) {
      return setError(`You can attach up to ${MAX_CHAT_IMAGES} photos at once.`);
    }

    const validItems: PendingImage[] = [];
    for (const file of files.slice(0, availableSlots)) {
      if (!IMAGE_TYPES[file.type]) {
        setError("Only JPG, PNG, or WebP images are supported.");
        continue;
      }
      if (file.size > MAX_IMAGE_BYTES) {
        setError("Each image must be 5 MB or smaller.");
        continue;
      }
      validItems.push({
        id: crypto.randomUUID(),
        file,
        previewUrl: URL.createObjectURL(file),
      });
    }

    if (files.length > availableSlots) {
      setError(`Only the first ${availableSlots} photo(s) were added (max ${MAX_CHAT_IMAGES}).`);
    }

    if (validItems.length > 0) {
      setPendingImages((prev) => [...prev, ...validItems]);
    }
  }

  const lastMine = [...messages].reverse().find((m) => m.sender_id === userId);

  return (
    <div className="flex h-full flex-col">
      <header className="flex items-center gap-3 border-b border-[var(--line)] px-3 py-2.5">
        <Link
          href="/messages"
          aria-label="Back to conversations"
          className="rounded-full p-2 hover:bg-slate-100 md:hidden"
        >
          <ArrowLeft className="h-5 w-5" aria-hidden />
        </Link>
        <Link
          href={`/sellers/${other.id}`}
          className="flex min-w-0 flex-1 items-center gap-3 hover:underline"
        >
          <Avatar name={other.full_name} url={other.avatar_url} size={40} />
          <span className="truncate font-semibold">{other.full_name || "LankaMarket user"}</span>
        </Link>
        <ChatMenu
          otherId={other.id}
          otherName={other.full_name}
          conversationId={conversationId}
          blockedByMe={blockedByMe}
        />
      </header>

      {listing ? (
        <Link
          href={`/listings/${listing.id}`}
          className="flex items-center gap-3 border-b border-[var(--line)] bg-slate-50 px-3 py-2.5 hover:bg-slate-100"
        >
          <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-slate-200">
            {listing.coverUrl && (
              <img src={listing.coverUrl} alt="" className="h-full w-full object-cover" />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{listing.title}</p>
            <p className="text-sm text-slate-600">
              {formatLKR(listing.price)}
              {listing.status === "sold" && (
                <span className="ml-2 rounded-full bg-[var(--ink)] px-2 py-0.5 text-xs font-medium text-white">
                  Sold
                </span>
              )}
            </p>
          </div>
        </Link>
              ) : (
        <p className="border-b border-[var(--line)] bg-slate-50 px-3 py-2.5 text-sm text-slate-500">
          This listing is no longer available.
        </p>
      )}

      <div
        ref={scroller}
        className="flex-1 space-y-1.5 overflow-y-auto px-3 py-4"
        role="log"
        aria-live="polite"
        aria-label="Messages"
      >
        {hasMore && (
          <p className="pb-2 text-center text-xs text-slate-500">
            Showing the latest {initialMessages.length} messages.
          </p>
        )}
        {messages.length === 0 && (
          <p className="py-10 text-center text-sm text-slate-500">
            Say hello and ask about the item. Never pay in advance, and meet in a public place.
          </p>
        )}
        {messages.map((m, i) => {
          const mine = m.sender_id === userId;
          const newDay =
            i === 0 || dayLabel(messages[i - 1].created_at) !== dayLabel(m.created_at);
          return (
            <div key={m.id}>
              {newDay && (
                <p className="py-2 text-center text-xs text-slate-500">
                  <time suppressHydrationWarning>{dayLabel(m.created_at)}</time>
                </p>
              )}
              <div className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                <div
                  className={`max-w-[80%] rounded-2xl px-3.5 py-2 ${
                    mine
                      ? "rounded-br-md bg-[var(--tea)] text-white"
                      : "rounded-bl-md border border-[var(--line)] bg-white"
                  }`}
                >
                  {m.image_path && <MessageImage path={m.image_path} />}
                  {m.body && (
                    <p
                      className={`whitespace-pre-wrap break-words text-[15px] ${
                        m.image_path ? "mt-1.5" : ""
                      }`}
                    >
                      {m.body}
                    </p>
                  )}
                  {m.body && <LinkWarning text={m.body} compact />}
                  <p
                    className={`mt-0.5 text-right text-[11px] ${
                      mine ? "text-emerald-100" : "text-slate-400"
                    }`}
                  >
                    <time suppressHydrationWarning>{timeLabel(m.created_at)}</time>
                  </p>
                </div>
              </div>
              {mine && lastMine?.id === m.id && m.read_at && (
                <p className="pr-1 text-right text-[11px] text-slate-500">Seen</p>
              )}
            </div>
          );
        })}
      </div>

      {error && (
        <p role="alert" className="border-t border-red-200 bg-red-50 px-3 py-1.5 text-xs text-red-700">
          {error}
        </p>
      )}

      {pendingImages.length > 0 && (
        <div className="border-t border-[var(--line)] bg-slate-50 px-3 py-2">
          <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
            {pendingImages.map((img) => (
              <div
                key={img.id}
                className="relative h-16 w-16 shrink-0 overflow-hidden rounded-lg border border-[var(--line)] bg-white"
              >
                <img
                  src={img.previewUrl}
                  alt="Selected attachment preview"
                  className="h-full w-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => removePendingImage(img.id)}
                  aria-label="Remove selected photo"
                  className="absolute right-0.5 top-0.5 rounded-full bg-black/70 p-0.5 text-white hover:bg-black"
                >
                  <X className="h-3.5 w-3.5" aria-hidden />
                </button>
              </div>
            ))}
          </div>
          <div className="mt-1 flex items-center justify-between text-xs text-slate-600">
            <span>
              {pendingImages.length} of {MAX_CHAT_IMAGES} photo(s) ready. Add an optional message or press Send.
            </span>
            {pendingImages.length > 1 && (
              <button
                type="button"
                onClick={clearAllPendingImages}
                className="font-medium text-slate-700 underline hover:text-black"
              >
                Clear all
              </button>
            )}
          </div>
        </div>
      )}

      {!canSend ? (
        <p className="border-t border-[var(--line)] bg-slate-50 px-3 py-3 text-center text-sm text-slate-600">
          {otherSuspended
            ? "This account has been suspended."
            : blockedByMe
            ? "You blocked this person. Unblock them from the ⋯ menu to send messages."
            : "You can't send messages in this conversation."}
        </p>
      ) : (
        <form
          onSubmit={onSend}
          className="flex items-end gap-2 border-t border-[var(--line)] bg-white px-3 py-2.5"
        >
          <input
            ref={fileInput}
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp"
            onChange={onPickImages}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInput.current?.click()}
            disabled={sending || pendingImages.length >= MAX_CHAT_IMAGES}
            aria-label="Attach photos"
            className="rounded-full p-2.5 text-slate-600 hover:bg-slate-100 disabled:opacity-50"
          >
            <ImagePlus className="h-5 w-5" aria-hidden />
          </button>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={1}
            maxLength={2000}
            placeholder="Write a message"
            aria-label="Message"
            onKeyDown={(e) => {
              if (
                e.key === "Enter" &&
                !e.shiftKey &&
                window.matchMedia("(pointer: fine)").matches
              ) {
                e.preventDefault();
                e.currentTarget.form?.requestSubmit();
              }
            }}
            className="max-h-32 min-h-10 flex-1 resize-none rounded-2xl border border-[var(--line)] bg-white px-4 py-2 text-[15px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[color:var(--tea)]"
          />
          <button
            type="submit"
            disabled={sending || (!text.trim() && pendingImages.length === 0)}
            aria-label="Send message"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--tea)] text-white hover:bg-[var(--tea-dark)] disabled:opacity-50"
          >
            {sending ? (
              <Loader2 className="h-5 w-5 animate-spin" aria-hidden />
            ) : (
              <Send className="h-5 w-5" aria-hidden />
            )}
          </button>
        </form>
      )}
    </div>
  );
}
