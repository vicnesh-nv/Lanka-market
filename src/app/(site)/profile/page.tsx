import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getI18n } from "@/lib/i18n/server";
import AvatarUploader from "@/components/profile/AvatarUploader";
import ProfileForm from "@/components/profile/ProfileForm";

export const metadata = { title: "Edit profile · LankaMarket" };

export default async function ProfilePage() {
  const { t } = await getI18n();
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/profile");

  const [{ data: profile }, { data: districts }] = await Promise.all([
    supabase.from("profiles").select("full_name, bio, avatar_url, district, city").eq("id", user.id).single(),
    supabase.from("districts").select("name").order("name"),
  ]);
  if (!profile) redirect("/");

  return (
    <main className="mx-auto max-w-xl px-4 py-10">
      <h1 className="font-display text-3xl font-bold">{t("nav.editProfile")}</h1>
      <p className="mb-8 mt-1.5 break-words text-slate-600">{t("profile.signedInAs", { email: user.email ?? "" })}</p>
      <div className="space-y-8 rounded-xl border border-[var(--line)] bg-white p-6">
        <AvatarUploader userId={user.id} name={profile.full_name} avatarUrl={profile.avatar_url} />
        <ProfileForm profile={profile} districts={(districts ?? []).map((d) => d.name)} />
      </div>
    </main>
  );
}
