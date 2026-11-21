import Link from "next/link";
import { notFound } from "next/navigation";
import { getAdmin } from "@/lib/admin";

export default async function AdminOverview() {
  const admin = await getAdmin();
  if (!admin) notFound();
  const { data, error } = await admin.supabase.rpc("admin_stats");
  const s = (data ?? {}) as Record<string, number>;

  const cards = [
    { label: "Registered users", value: s.total_users, href: "/admin/users" },
    { label: "Total listings", value: s.total_listings, href: "/admin/listings" },
    { label: "Active listings", value: s.active_listings, href: "/admin/listings?status=active" },
    { label: "Sold listings", value: s.sold_listings, href: "/admin/listings?status=sold" },
    { label: "Open reports", value: s.open_reports, href: "/admin/reports" },
  ];

  return (
    <>
      {error && <p role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-[var(--danger)]">Couldn&apos;t load the numbers. Check that the admin_stats function exists (schema.sql).</p>}
      <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-5">
        {cards.map((c) => (
          <li key={c.label}>
            <Link href={c.href} className="block rounded-xl border border-[var(--line)] bg-white p-4 hover:shadow-md">
              <p className="font-display text-3xl font-bold">{(c.value ?? 0).toLocaleString("en-LK")}</p>
              <p className="mt-1 text-sm text-slate-600">{c.label}</p>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
