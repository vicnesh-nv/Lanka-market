import Link from "next/link";
import { notFound } from "next/navigation";
import { getAdmin, shortDate } from "@/lib/admin";
import { setUserSuspended } from "@/app/admin/actions";
import ActionButton from "@/components/admin/ActionButton";
import StatusBadge from "@/components/admin/StatusBadge";
import Pager from "@/components/admin/Pager";
import Avatar from "@/components/layout/Avatar";

const PAGE_SIZE = 20;
type Row = {
  id: string;
  full_name: string;
  avatar_url: string | null;
  roles: string[];
  is_suspended: boolean;
  created_at: string;
  district: string | null;
  city: string | null;
};

export default async function AdminUsers({ searchParams }: { searchParams: Promise<{ q?: string; page?: string }> }) {
  const admin = await getAdmin();
  if (!admin) notFound();
  const sp = await searchParams;
  const q = (sp.q ?? "").trim().slice(0, 60).replace(/[,()%*\\"':]/g, "");
  const page = Math.max(1, Math.floor(Number(sp.page)) || 1);

  let query = admin.supabase
    .from("profiles")
    .select("id, full_name, avatar_url, roles, is_suspended, created_at, district, city", { count: "exact" })
    .order("created_at", { ascending: false })
    .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  if (q) query = query.ilike("full_name", `%${q}%`);
  const { data, count, error } = await query;
  const rows = (data ?? []) as Row[];

  const userIds = rows.map((u) => u.id);
  const listingCounts: Record<string, number> = {};
  if (userIds.length > 0) {
    const { data: userListings } = await admin.supabase
      .from("listings")
      .select("seller_id")
      .in("seller_id", userIds);
    for (const item of userListings ?? []) {
      listingCounts[item.seller_id] = (listingCounts[item.seller_id] ?? 0) + 1;
    }
  }

  return (
    <>
      <form role="search" className="mb-4 flex gap-2">
        <input name="q" defaultValue={q} type="search" aria-label="Search users by name" placeholder="Search by name" className="h-10 w-full max-w-xs rounded-lg border border-[var(--line)] bg-white px-3 text-sm" />
        <button className="h-10 rounded-lg bg-[var(--tea)] px-4 text-sm font-semibold text-white">Search</button>
      </form>
      {error && <p role="alert" className="mb-4 text-sm text-[var(--danger)]">Couldn&apos;t load users: {error.message}</p>}
      <p className="mb-3 text-sm text-slate-600">{count ?? 0} user{count === 1 ? "" : "s"}</p>
      <div className="overflow-x-auto rounded-xl border border-[var(--line)] bg-white">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="border-b border-[var(--line)] bg-slate-50 text-slate-600">
            <tr><th className="px-4 py-3 font-medium">User</th><th className="px-4 py-3 font-medium">Joined</th><th className="px-4 py-3 font-medium">Listings</th><th className="px-4 py-3 font-medium">Status</th><th className="px-4 py-3 font-medium">Action</th></tr>
          </thead>
          <tbody>
            {rows.map((u) => {
              const isAdminUser = u.roles.includes("admin");
              const isSelf = u.id === admin.user.id;
              return (
                <tr key={u.id} className="border-b border-[var(--line)] last:border-0">
                  <td className="px-4 py-3">
                    <Link href={`/sellers/${u.id}`} className="flex items-center gap-3 hover:underline">
                      <Avatar name={u.full_name} url={u.avatar_url} size={36} />
                      <span><span className="block font-medium">{u.full_name || "(no name)"}</span><span className="block text-xs text-slate-500">{[u.city, u.district].filter(Boolean).join(", ") || "No location"}{isAdminUser && " · Admin"}</span></span>
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-slate-600">{shortDate(u.created_at)}</td>
                  <td className="px-4 py-3">{listingCounts[u.id] ?? 0}</td>
                  <td className="px-4 py-3"><StatusBadge status={u.is_suspended ? "suspended" : "active"} /></td>
                  <td className="px-4 py-3">
                    {isAdminUser || isSelf ? <span className="text-slate-400">&mdash;</span>
                      : u.is_suspended ? <ActionButton label="Reactivate" action={setUserSuspended.bind(null, u.id, false)} />
                        : <ActionButton label="Suspend" danger confirmText="Suspend this user?" action={setUserSuspended.bind(null, u.id, true)} />}
                  </td>
                </tr>
              );
            })}
            {rows.length === 0 && <tr><td colSpan={5} className="px-4 py-10 text-center text-slate-500">No users found.</td></tr>}
          </tbody>
        </table>
      </div>
      <Pager basePath="/admin/users" page={page} totalPages={Math.max(1, Math.ceil((count ?? 0) / PAGE_SIZE))} params={q ? { q } : {}} />
    </>
  );
}
