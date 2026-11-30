import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getI18n } from "@/lib/i18n/server";
import ListingForm, { type EditableListing } from "@/components/listings/ListingForm";

export const metadata = { title: "Edit listing · LankaMarket" };

export default async function EditListingPage({ params }: { params: Promise<{ id: string }> }) {
  const { t } = await getI18n();
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect(`/login?next=/listings/${id}/edit`);

  const { data: listing } = await supabase
    .from("listings")
    .select("id, seller_id, status, title, description, price, category_id, subcategory_id, condition, district, city, is_negotiable, delivery_available, listing_images(id, storage_path, position)")
    .eq("id", id)
    .single();
  // Only the owner can edit; removed listings and listings under review can't be edited.
  if (!listing || listing.seller_id !== user.id || listing.status === "removed" || listing.status === "pending_review") notFound();

  const [{ data: categories }, { data: districts }] = await Promise.all([
    supabase.from("categories").select("*").eq("is_active", true).order("sort_order"),
    supabase.from("districts").select("name").order("name"),
  ]);

  return (
    <main className="mx-auto max-w-2xl px-4 py-10">
      <h1 className="font-display mb-8 text-3xl font-bold">{t("listing.editListing")}</h1>
      <ListingForm userId={user.id} categories={categories ?? []} districts={(districts ?? []).map((d) => d.name)} listing={listing as EditableListing} />
    </main>
  );
}
