/* eslint-disable @next/next/no-img-element */
"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight, ImageOff } from "lucide-react";
import { useI18n } from "@/lib/i18n/client";

export default function ImageGallery({ images, title }: { images: string[]; title: string }) {
  const { t } = useI18n();
  const [i, setI] = useState(0);
  const n = images.length;

  if (n === 0) {
    return (
      <div className="flex aspect-[4/3] items-center justify-center rounded-xl bg-slate-100 text-slate-300">
        <ImageOff className="h-12 w-12" aria-label={t("gallery.none")} />
      </div>
    );
  }
  const go = (d: number) => setI((x) => (x + d + n) % n);
  const arrow = "absolute top-1/2 -translate-y-1/2 rounded-full bg-white/90 p-2 shadow hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-[color:var(--tea)]";

  return (
    <div
      role="group" aria-roledescription="carousel" aria-label={t("gallery.group", { title })} tabIndex={0}
      onKeyDown={(e) => { if (e.key === "ArrowLeft") go(-1); if (e.key === "ArrowRight") go(1); }}
      className="space-y-3 outline-none focus-visible:rounded-xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--tea)]"
    >
      <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-slate-100">
        <img src={images[i]} alt={t("gallery.alt", { title, n: i + 1, total: n })} className="h-full w-full object-contain" />
        {n > 1 && (
          <>
            <button type="button" onClick={() => go(-1)} aria-label={t("gallery.previous")} className={`${arrow} left-3`}><ChevronLeft className="h-5 w-5" aria-hidden /></button>
            <button type="button" onClick={() => go(1)} aria-label={t("gallery.next")} className={`${arrow} right-3`}><ChevronRight className="h-5 w-5" aria-hidden /></button>
            <span className="absolute bottom-3 right-3 rounded-full bg-black/60 px-2.5 py-0.5 text-xs text-white" aria-hidden>{i + 1} / {n}</span>
          </>
        )}
      </div>
      {n > 1 && (
        <ul className="flex gap-2 overflow-x-auto pb-1">
          {images.map((src, idx) => (
            <li key={src} className="shrink-0">
              <button
                type="button" onClick={() => setI(idx)} aria-label={t("gallery.show", { n: idx + 1 })} aria-current={idx === i}
                className={`block h-16 w-16 overflow-hidden rounded-lg border-2 ${idx === i ? "border-[var(--tea)]" : "border-transparent opacity-70 hover:opacity-100"}`}
              >
                <img src={src} alt="" className="h-full w-full object-cover" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
