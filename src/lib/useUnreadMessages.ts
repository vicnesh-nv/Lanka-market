"use client";

import { useEffect, useId, useState } from "react";
import { createClient } from "@/lib/supabase/client";

export function useUnreadMessages(userId: string, initial: number) {
  const [count, setCount] = useState(initial);
  const [prevInitial, setPrevInitial] = useState(initial);
  const uid = useId();

  if (initial !== prevInitial) {
    setPrevInitial(initial);
    setCount(initial);
  }

  useEffect(() => {
    const supabase = createClient();
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout>;
    let activeChannel: ReturnType<typeof supabase.channel> | null = null;

    const refetch = () => {
      clearTimeout(timer);
      timer = setTimeout(async () => {
        const { count: c } = await supabase
          .from("messages")
          .select("id", { count: "exact", head: true })
          .is("read_at", null)
          .neq("sender_id", userId);
        if (!cancelled) {
          setCount(c ?? 0);
        }
      }, 300);
    };

    window.addEventListener("messages-read", refetch);

    async function setupRealtime() {
      const { data: { session } } = await supabase.auth.getSession();
      if (cancelled) return;

      if (session?.access_token) {
        supabase.realtime.setAuth(session.access_token);
      }

      activeChannel = supabase
        .channel(`unread-messages:${userId}:${uid}:${Date.now()}`)
        .on("postgres_changes", { event: "*", schema: "public", table: "messages" }, refetch)
        .subscribe();
    }

    void setupRealtime();

    return () => {
      cancelled = true;
      clearTimeout(timer);
      window.removeEventListener("messages-read", refetch);
      if (activeChannel) {
        supabase.removeChannel(activeChannel);
      }
    };
  }, [userId, uid]);

  return count;
}
