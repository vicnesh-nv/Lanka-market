"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Camera, Loader2 } from "lucide-react";
import Avatar from "@/components/layout/Avatar";
import { createClient } from "@/lib/supabase/client";

const TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
const MAX_BYTES = 2 * 1024 * 1024;

export default function AvatarUploader({ userId, name, avatarUrl }: { userId: string; name: string; avatarUrl: string | null }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    if (!TYPES[file.type]) return setError("Use a JPG, PNG or WebP image.");
    if (file.size > MAX_BYTES) return setError("Image must be 2 MB or smaller.");

    setBusy(true);
    const supabase = createClient();
    // Folder must be the user's id: the storage policy only allows writes there.
    const path = `${userId}/avatar-${Date.now()}.${TYPES[file.type]}`;
    const { error: upErr } = await supabase.storage.from("avatars").upload(path, file, { contentType: file.type });
    if (upErr) { setBusy(false); return setError("Upload failed. Try again."); }

    const { data } = supabase.storage.from("avatars").getPublicUrl(path);
    const { error: dbErr } = await supabase.from("profiles").update({ avatar_url: data.publicUrl }).eq("id", userId);
    setBusy(false);
    if (dbErr) return setError("Photo uploaded but couldn't be saved. Try again.");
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
          {avatarUrl ? "Change photo" : "Add photo"}
        </button>
        <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" onChange={onChange} className="sr-only" aria-label="Profile photo" />
        <p className="mt-1.5 text-xs text-slate-500">JPG, PNG or WebP, up to 2 MB.</p>
        {error && <p role="alert" className="mt-1 text-sm text-[var(--danger)]">{error}</p>}
      </div>
    </div>
  );
}
