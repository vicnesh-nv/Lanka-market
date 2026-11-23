import { BadgeCheck, ShieldCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getI18n } from "@/lib/i18n/server";

// Public badge. It reads only the public status table: never any documents or phone numbers.
export default async function VerificationBadge({ sellerId }: { sellerId: string }) {
  const { t } = await getI18n();
  const supabase = await createClient();
  const { data } = await supabase.from("seller_verification").select("level").eq("seller_id", sellerId).maybeSingle();
  const level = data?.level ?? 0;
  if (level === 0) return null;
  if (level === 1) return <span className="mt-0.5 block text-xs text-slate-500">{t("verify.emailPhone")}</span>;
  const trusted = level === 3;
  const Icon = trusted ? ShieldCheck : BadgeCheck;
  return (
    <span className={`mt-1 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${trusted ? "bg-amber-50 text-amber-800" : "bg-emerald-50 text-[var(--tea-dark)]"}`}>
      <Icon className="h-3.5 w-3.5" aria-hidden />{trusted ? t("verify.trusted") : t("verify.verified")}
    </span>
  );
}
