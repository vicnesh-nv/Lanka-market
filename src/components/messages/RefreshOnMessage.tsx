"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

// Keeps the conversation list (previews, unread dots) fresh when messages arrive or get read.
export default function RefreshOnMessage() {
  const router = useRouter();
  useEffect(() => {
    const supabase = createClient();
    let timer: ReturnType<typeof setTimeout>;
    const channel = supabase
      .channel("messages-list-refresh")
      .on("postgres_changes", { event: "*", schema: "public", table: "messages" }, () => {
        clearTimeout(timer);
        timer = setTimeout(() => router.refresh(), 800);
      })
      .subscribe();
    return () => { clearTimeout(timer); supabase.removeChannel(channel); };
  }, [router]);
  return null;
}
