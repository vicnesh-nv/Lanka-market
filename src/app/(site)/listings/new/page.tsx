import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getI18n } from "@/lib/i18n/server";
import ListingForm from "@/components/listings/ListingForm";

export const metadata = { title: "Sell an item · LankaMarket" };

export default async function NewListingPage() {
  const { t } = await getI18n();
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/listings/new");

  const [{ data: categories }, { data: districts }] = await Promise.all([
    supabase.from("categories").select("*").eq("is_active", true).order("sort_order"),
    supabase.from("districts").select("name").order("name"),
  ]);

  return (
    <main className="mx-auto max-w-2xl px-4 py-10">
      <h1 className="font-display text-3xl font-bold">{t("home.sellItem")}</h1>
      <p className="mb-8 mt-1.5 text-slate-600">{t("lform.sellIntro")}</p>
      <ListingForm userId={user.id} categories={categories ?? []} districts={(districts ?? []).map((d) => d.name)} />
    </main>
  );
}
