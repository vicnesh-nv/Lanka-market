/* eslint-disable @next/next/no-img-element */
import { initials } from "@/lib/utils";

export default function Avatar({ name, url, size = 36 }: { name: string; url?: string | null; size?: number }) {
  const style = { width: size, height: size, fontSize: size * 0.4 };
  return url ? (
    <img src={url} alt="" style={style} className="shrink-0 rounded-full object-cover" />
  ) : (
    <span
      aria-hidden
      style={style}
      className="inline-flex shrink-0 items-center justify-center rounded-full bg-[var(--tea)] font-semibold text-white"
    >
      {initials(name)}
    </span>
  );
}
