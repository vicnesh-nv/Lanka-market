"use client";

import { useEffect } from "react";
import { createClient } from "@/lib/supabase/client";

// Counts one view per visitor per listing per day, a moment after the page opens.
// The random id below lives only in this browser; the server turns it into a hash that changes daily.
export default function ViewTracker({ listingId, enabled }: { listingId: string; enabled: boolean }) {
  useEffect(() => {
    if (!enabled) return;
    let visitor: string | null = null;
    try {
      visitor = localStorage.getItem("lm_vid");
      if (!visitor) {
        visitor = crypto.randomUUID();
        localStorage.setItem("lm_vid", visitor);
      }
    } catch {
      visitor = crypto.randomUUID();
    }

    const timer = setTimeout(async () => {
      const supabase = createClient();
      const { error } = await supabase.rpc("record_listing_view", {
        p_listing: listingId,
        p_visitor: visitor,
      });
      if (error) {
        console.error("record_listing_view error:", error.message);
      }
    }, 1500);

    return () => clearTimeout(timer);
  }, [listingId, enabled]);

  return null;
}
