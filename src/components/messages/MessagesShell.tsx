"use client";

import { usePathname } from "next/navigation";
import { useI18n } from "@/lib/i18n/client";

// Two panes on desktop (list + chat). On phones, one at a time.
export default function MessagesShell({ list, children }: { list: React.ReactNode; children: React.ReactNode }) {
  const { t } = useI18n();
  const onIndex = usePathname() === "/messages";
  return (
    <div className="mx-auto h-[calc(100dvh-10.5rem)] min-h-[28rem] max-w-6xl px-0 py-0 md:h-[calc(100dvh-8rem)] md:px-4 md:py-4">
      <div className="grid h-full overflow-hidden border-[var(--line)] bg-white md:grid-cols-[22rem_minmax(0,1fr)] md:rounded-xl md:border">
        <aside className={`${onIndex ? "block" : "hidden"} overflow-y-auto border-[var(--line)] md:block md:border-r`} aria-label={t("chat.conversations")}>{list}</aside>
        <section className={`${onIndex ? "hidden" : "block"} min-h-0 md:block`}>{children}</section>
      </div>
    </div>
  );
}
