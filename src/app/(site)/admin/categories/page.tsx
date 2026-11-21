import { notFound } from "next/navigation";
import { getAdmin } from "@/lib/admin";
import CategoryAdmin from "@/components/admin/CategoryAdmin";

export default async function AdminCategories() {
  const admin = await getAdmin();
  if (!admin) notFound();
  // Admins can read hidden categories too (row-level security allows it).
  const { data } = await admin.supabase.from("categories").select("id, name, slug, parent_id, sort_order, is_active").order("sort_order").order("name");
  return <CategoryAdmin categories={data ?? []} />;
}
