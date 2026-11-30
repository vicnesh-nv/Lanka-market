"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Bell } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useI18n } from "@/lib/i18n/client";

// Shows the unread count and updates live when notifications arrive or are read (Supabase Realtime).
export default function NotificationBell({ userId, initialCount }: { userId: string; initialCount: number }) {
  const { t } = useI18n();
  const [count, setCount] = useState(initialCount);
  const [prevInitial, setPrevInitial] = useState(initialCount);

  if (initialCount !== prevInitial) {
    setPrevInitial(initialCount);
    setCount(initialCount);
  }

  useEffect(() => {
    const supabase = createClient();
    let cancelled = false;
    let activeChannel: ReturnType<typeof supabase.channel> | null = null;

    async function setupRealtime() {
      const { data: { session } } = await supabase.auth.getSession();
      if (cancelled) return;

      if (session?.access_token) {
        supabase.realtime.setAuth(session.access_token);
      }

      activeChannel = supabase
        .channel(`notifications:${userId}:${Date.now()}`)
        .on(
          "postgres_changes",
          { event: "INSERT", schema: "public", table: "notifications" },
          (payload) => {
            if (payload.new && payload.new.user_id === userId && !payload.new.is_read) {
              setCount((c) => c + 1);
            }
          }
        )
        .on(
          "postgres_changes",
          { event: "UPDATE", schema: "public", table: "notifications" },
          (payload) => {
            if (payload.new && payload.new.user_id === userId && payload.new.is_read) {
              setCount((c) => Math.max(0, c - 1));
            }
          }
        )
        .subscribe();
    }

    setupRealtime();

    return () => {
      cancelled = true;
      if (activeChannel) {
        supabase.removeChannel(activeChannel);
      }
    };
  }, [userId]);

  return (
    <Link
      href="/notifications"
      aria-label={count > 0 ? t("notif.bellUnread", { count }) : t("notif.title")}
      className="relative rounded-full p-2 text-slate-600 hover:bg-slate-100"
    >
      <Bell className="h-5 w-5" aria-hidden />
      {count > 0 && (
        <span aria-hidden className="absolute right-0.5 top-0.5 min-w-4 rounded-full bg-[var(--danger)] px-1 text-center text-[10px] font-semibold leading-4 text-white">
          {count > 99 ? "99+" : count}
        </span>
      )}
    </Link>
  );
}
