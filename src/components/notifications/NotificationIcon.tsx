import { AlertTriangle, BadgeCheck, Bell, CheckCircle2, Clock, Megaphone, MessageCircle, RotateCcw, ShieldCheck, Sparkles, Star, Tag, type LucideIcon } from "lucide-react";

// Unknown types fall back to a bell, so adding new notification types later never breaks the page.
const META: Record<string, { Icon: LucideIcon; tone: string }> = {
  listing_removed: { Icon: AlertTriangle, tone: "bg-red-50 text-red-600" },
  listing_restored: { Icon: RotateCcw, tone: "bg-emerald-50 text-emerald-700" },
  favorite_sold: { Icon: CheckCircle2, tone: "bg-slate-100 text-slate-600" },
  favorite_price_drop: { Icon: Tag, tone: "bg-amber-50 text-amber-700" },
  message: { Icon: MessageCircle, tone: "bg-emerald-50 text-emerald-700" },
  review_request: { Icon: Star, tone: "bg-amber-50 text-amber-700" },
  review_received: { Icon: Star, tone: "bg-amber-50 text-amber-700" },
  review_removed: { Icon: AlertTriangle, tone: "bg-red-50 text-red-600" },
  listing_pending: { Icon: Clock, tone: "bg-amber-50 text-amber-700" },
  listing_approved: { Icon: CheckCircle2, tone: "bg-emerald-50 text-emerald-700" },
  listing_rejected: { Icon: AlertTriangle, tone: "bg-red-50 text-red-600" },
  verification_approved: { Icon: BadgeCheck, tone: "bg-emerald-50 text-emerald-700" },
  verification_rejected: { Icon: AlertTriangle, tone: "bg-red-50 text-red-600" },
  verification_revoked: { Icon: AlertTriangle, tone: "bg-red-50 text-red-600" },
  verification_level: { Icon: ShieldCheck, tone: "bg-amber-50 text-amber-700" },
  promotion_active: { Icon: Sparkles, tone: "bg-amber-50 text-amber-700" },
  promotion_ended: { Icon: AlertTriangle, tone: "bg-red-50 text-red-600" },
  promotion_expiring: { Icon: Clock, tone: "bg-amber-50 text-amber-700" },
  announcement: { Icon: Megaphone, tone: "bg-sky-50 text-sky-700" },
};

export default function NotificationIcon({ type }: { type: string }) {
  const { Icon, tone } = META[type] ?? { Icon: Bell, tone: "bg-slate-100 text-slate-600" };
  return (
    <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${tone}`} aria-hidden>
      <Icon className="h-5 w-5" />
    </span>
  );
}
