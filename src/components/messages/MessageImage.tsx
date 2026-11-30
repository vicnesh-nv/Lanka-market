/* eslint-disable @next/next/no-img-element */
"use client";

import { useEffect, useState } from "react";
import { ImageOff } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useI18n } from "@/lib/i18n/client";

// Chat photos live in a PRIVATE bucket, so each one needs a short-lived signed link.
const cache = new Map<string, string>();

export default function MessageImage({ path }: { path: string }) {
  const { t } = useI18n();
  const [url, setUrl] = useState<string | null>(cache.get(path) ?? null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (url) return;
    let alive = true;
    createClient().storage.from("message-images").createSignedUrl(path, 3600).then(({ data, error }) => {
      if (!alive) return;
      if (error || !data) return setFailed(true);
      cache.set(path, data.signedUrl);
      setUrl(data.signedUrl);
    });
    return () => { alive = false; };
  }, [path, url]);

  if (failed) return <div className="flex h-24 w-32 items-center justify-center rounded-lg bg-slate-100 text-slate-400"><ImageOff className="h-6 w-6" aria-label={t("chat.photoUnavailable")} /></div>;
  if (!url) return <div className="h-40 w-48 animate-pulse rounded-lg bg-slate-200" aria-hidden />;
  return (
    <a href={url} target="_blank" rel="noopener noreferrer" aria-label={t("chat.openPhoto")}>
      <img src={url} alt={t("chat.photoInChat")} className="max-h-64 max-w-full rounded-lg object-cover" />
    </a>
  );
}
