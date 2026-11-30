"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { Loader2, MessageCircle } from "lucide-react";
import { startConversation } from "@/app/messages/actions";
import { useI18n } from "@/lib/i18n/client";

const base = "inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg px-4 font-semibold";

function Submit() {
  const { t } = useI18n();
  const { pending } = useFormStatus();
  return (
    <button disabled={pending} className={`${base} bg-[var(--tea)] text-white hover:bg-[var(--tea-dark)] disabled:opacity-70`}>
      {pending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <MessageCircle className="h-4 w-4" aria-hidden />}{t("listing.messageSeller")}
    </button>
  );
}

export default function ContactSellerButton({ listingId, loggedIn, available }: { listingId: string; loggedIn: boolean; available: boolean }) {
  const { t, tr } = useI18n();
  const pathname = usePathname();
  const [state, action] = useActionState(startConversation, null);

  if (!loggedIn) return <Link href={`/login?next=${encodeURIComponent(pathname)}`} className={`${base} bg-[var(--tea)] text-white hover:bg-[var(--tea-dark)]`}><MessageCircle className="h-4 w-4" aria-hidden />{t("listing.loginToMessage")}</Link>;
  if (!available) return <button disabled className={`${base} bg-slate-100 text-slate-500`}>{t("listing.noLongerAvailable")}</button>;

  return (
    <form action={action} className="space-y-2">
      <input type="hidden" name="listing_id" value={listingId} />
      <Submit />
      {state?.error && <p role="alert" className="text-sm text-[var(--danger)]">{tr(state.error)}</p>}
    </form>
  );
}
