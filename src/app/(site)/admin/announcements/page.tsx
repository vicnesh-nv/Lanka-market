import { notFound } from "next/navigation";
import { getAdmin } from "@/lib/admin";
import AnnouncementForm from "@/components/admin/AnnouncementForm";

export default async function AdminAnnouncements() {
  const admin = await getAdmin();
  if (!admin) notFound();
  return (
    <>
      <p className="mb-4 max-w-xl text-sm text-slate-600">Send an important notice to every active user&apos;s notification page. Use it rarely, for things like planned downtime or rule changes.</p>
      <AnnouncementForm />
    </>
  );
}
