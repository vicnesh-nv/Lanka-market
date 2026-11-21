import { notFound } from "next/navigation";
import { getAdmin } from "@/lib/admin";
import AdminNav from "@/components/admin/AdminNav";

export const metadata = { title: "Admin · LankaMarket", robots: { index: false, follow: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await getAdmin();
  if (!admin) notFound(); // non-admins can't even tell this area exists

  const [{ count }, pending, userReports, verifPending, promoAwaiting] = await Promise.all([
    admin.supabase.from("reports").select("id", { count: "exact", head: true }).eq("status", "open"),
    admin.supabase.from("listings").select("id", { count: "exact", head: true }).eq("status", "pending_review"),
    admin.supabase.from("user_reports").select("id", { count: "exact", head: true }).eq("status", "open"),
    admin.supabase.from("verification_requests").select("id", { count: "exact", head: true }).eq("status", "pending"),
    admin.supabase.from("listing_promotions").select("id", { count: "exact", head: true }).eq("status", "awaiting_payment"),
  ]);
  const moderation = (pending.count ?? 0) + (userReports.count ?? 0);
  return (
    <main className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="font-display mb-5 text-3xl font-bold">Admin</h1>
      <AdminNav openReports={count ?? 0} moderation={moderation} verification={verifPending.count ?? 0} promotions={promoAwaiting.count ?? 0} />
      {children}
    </main>
  );
}
