const TONES: Record<string, string> = {
  active: "bg-emerald-50 text-emerald-800", sold: "bg-slate-100 text-slate-700", removed: "bg-red-50 text-red-700", pending_review: "bg-amber-50 text-amber-800",
  suspended: "bg-red-50 text-red-700", open: "bg-amber-50 text-amber-800", reviewed: "bg-sky-50 text-sky-800",
  dismissed: "bg-slate-100 text-slate-700", action_taken: "bg-emerald-50 text-emerald-800",
};
const LABELS: Record<string, string> = { action_taken: "Action taken", pending_review: "Pending review" };

export default function StatusBadge({ status }: { status: string }) {
  return (
    <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${TONES[status] ?? "bg-slate-100"}`}>
      {LABELS[status] ?? status}
    </span>
  );
}
