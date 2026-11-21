import { AlertTriangle } from "lucide-react";
import { findLinks } from "@/lib/links";

// A plain warning (no client code needed). Links stay un-clickable text on purpose.
export default function LinkWarning({ text, compact = false }: { text: string; compact?: boolean }) {
  const { hasLinks, shortened, offPlatform } = findLinks(text);
  if (!hasLinks) return null;
  const message = shortened
    ? "Shortened link: you can't tell where it leads. Don't open it."
    : offPlatform
    ? "This asks you to move to another app. Stay on LankaMarket until you trust the person."
    : "Contains a link. Be careful and never enter passwords or card details.";
  return (
    <p role="note" className={`mt-1.5 flex items-start gap-1.5 rounded-md bg-amber-50 px-2 py-1 text-amber-900 ${compact ? "text-[11px]" : "mb-3 px-3 py-2 text-sm"}`}>
      <AlertTriangle className={`mt-0.5 shrink-0 ${compact ? "h-3 w-3" : "h-4 w-4"}`} aria-hidden />{message}
    </p>
  );
}
