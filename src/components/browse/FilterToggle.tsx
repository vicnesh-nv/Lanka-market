"use client";

import { useState } from "react";
import { SlidersHorizontal } from "lucide-react";
import { useI18n } from "@/lib/i18n/client";

// On phones the filters collapse behind a button; on large screens they are always visible.
export default function FilterToggle({ children, activeCount }: { children: React.ReactNode; activeCount: number }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  return (
    <div>
      <button
        type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-controls="filters"
        className="inline-flex h-10 items-center gap-2 rounded-lg border border-[var(--line)] bg-white px-4 text-sm font-medium lg:hidden"
      >
        <SlidersHorizontal className="h-4 w-4" aria-hidden />
        {t("browse.filters")}{activeCount > 0 ? ` (${activeCount})` : ""}
      </button>
      <div id="filters" className={`${open ? "block" : "hidden"} mt-3 lg:mt-0 lg:block`}>{children}</div>
    </div>
  );
}
