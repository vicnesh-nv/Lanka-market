"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Camera, Loader2 } from "lucide-react";
import Avatar from "@/components/layout/Avatar";
import { createClient } from "@/lib/supabase/client";
import { useI18n } from "@/lib/i18n/client";

const TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
const MAX_BYTES = 2 * 1024 * 1024;

export default function AvatarUploader({ userId, name, avatarUrl }: { userId: string; name: string; avatarUrl: string | null }) {
  const { t } = useI18n();
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    if (!TYPES[file.type]) return setError(t("errors.badImage"));
    if (file.size > MAX_BYTES) return setError(t("profile.img2mb"));

    setBusy(true);
    const supabase = createClient();
    // Folder must be the user's id: the storage policy only allows writes there.
    const path = `${userId}/avatar-${Date.now()}.${TYPES[file.type]}`;
    const { error: upErr } = await supabase.storage.from("avatars").upload(path, file, { contentType: file.type });
    if (upErr) { setBusy(false); return setError(t("profile.uploadFail")); }

    const { data } = supabase.storage.from("avatars").getPublicUrl(path);
    const { error: dbErr } = await supabase.from("profiles").update({ avatar_url: data.publicUrl }).eq("id", userId);
    setBusy(false);
    if (dbErr) return setError(t("profile.photoSaveFail"));
    router.refresh();
  }

  return (
    <div className="flex items-center gap-4">
      <Avatar name={name} url={avatarUrl} size={72} />
      <div>
        <button
          type="button" onClick={() => input.current?.click()} disabled={busy}
          className="inline-flex h-10 items-center gap-2 rounded-lg border border-[var(--line)] bg-white px-4 text-sm font-medium hover:bg-slate-50 disabled:opacity-60"
        >
          {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Camera className="h-4 w-4" aria-hidden />}
          {avatarUrl ? t("profile.changePhoto") : t("profile.addPhoto")}
        </button>
        <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" onChange={onChange} className="sr-only" aria-label={t("profile.photoLabel")} />
        <p className="mt-1.5 text-xs text-slate-500">{t("profile.photoHint")}</p>
        {error && <p role="alert" className="mt-1 text-sm text-[var(--danger)]">{error}</p>}
      </div>
    </div>
  );
}
