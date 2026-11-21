"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { savePackage, savePromotionSettings, setPackageActive } from "@/app/admin/promotions/actions";

export type PackageRow = { id: number; name: string; days: number; price_lkr: number; sort_order: number; is_active: boolean };
type Settings = { homepage: string; search: string; instructions: string };
const field = "h-9 rounded-lg border border-[var(--line)] bg-white px-3 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-[color:var(--tea)]";
const btn = "inline-flex h-8 items-center rounded-lg border border-[var(--line)] px-3 text-sm font-medium hover:bg-slate-50 disabled:opacity-60";

function PackageForm({ pkg, onDone }: { pkg?: PackageRow; onDone: (msg: { ok: boolean; text: string }) => void }) {
  const [name, setName] = useState(pkg?.name ?? "");
  const [days, setDays] = useState(String(pkg?.days ?? 7));
  const [price, setPrice] = useState(String(pkg?.price_lkr ?? ""));
  const [sort, setSort] = useState(String(pkg?.sort_order ?? 0));
  const [pending, start] = useTransition();
  const router = useRouter();

  return (
    <form
      className="flex flex-wrap items-end gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const res = await savePackage({ id: pkg?.id, name, days: Number(days), price_lkr: Number(price), sort_order: Number(sort) });
          onDone(res.ok ? { ok: true, text: "Saved." } : { ok: false, text: res.error ?? "Something went wrong." });
          if (res.ok && !pkg) { setName(""); setPrice(""); }
          router.refresh();
        });
      }}
    >
      <label className="text-xs text-slate-500">Name<input value={name} onChange={(e) => setName(e.target.value)} className={`${field} mt-0.5 block w-32`} required /></label>
      <label className="text-xs text-slate-500">Days<input type="number" min={1} max={365} value={days} onChange={(e) => setDays(e.target.value)} className={`${field} mt-0.5 block w-20`} required /></label>
      <label className="text-xs text-slate-500">Price (LKR)<input type="number" min={0} step="0.01" value={price} onChange={(e) => setPrice(e.target.value)} className={`${field} mt-0.5 block w-28`} required /></label>
      <label className="text-xs text-slate-500">Order<input type="number" min={0} value={sort} onChange={(e) => setSort(e.target.value)} className={`${field} mt-0.5 block w-16`} /></label>
      <button disabled={pending} className={`${btn} ${pkg ? "" : "bg-[var(--tea)] text-white"}`}>{pkg ? "Save" : "Add package"}</button>
    </form>
  );
}

export default function PromotionSettings({ packages, settings }: { packages: PackageRow[]; settings: Settings }) {
  const router = useRouter();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const [s, setS] = useState(settings);

  return (
    <div className="space-y-6">
      {msg && <p role={msg.ok ? "status" : "alert"} className={`rounded-lg border px-3.5 py-2.5 text-sm ${msg.ok ? "border-emerald-200 bg-emerald-50 text-[var(--tea-dark)]" : "border-red-200 bg-red-50 text-[var(--danger)]"}`}>{msg.text}</p>}

      <section className="space-y-3 rounded-xl border border-[var(--line)] bg-white p-4" aria-labelledby="pk-h">
        <h2 id="pk-h" className="font-display text-lg font-bold">Packages</h2>
        <p className="text-sm text-slate-600">Changing a price or length affects <strong>new</strong> requests only. Requests already made keep the price they were shown.</p>
        <ul className="divide-y divide-[var(--line)]">
          {packages.map((p) => (
            <li key={p.id} className="flex flex-wrap items-end justify-between gap-3 py-3">
              <PackageForm pkg={p} onDone={setMsg} />
              <button disabled={pending} onClick={() => start(async () => { const r = await setPackageActive(p.id, !p.is_active); setMsg(r.ok ? { ok: true, text: "Saved." } : { ok: false, text: r.error ?? "Something went wrong." }); router.refresh(); })} className={btn}>
                {p.is_active ? "Hide from sellers" : "Show to sellers (hidden now)"}
              </button>
            </li>
          ))}
        </ul>
        <div className="border-t border-[var(--line)] pt-3"><p className="mb-2 text-sm font-medium">Add a package</p><PackageForm onDone={setMsg} /></div>
      </section>

      <section className="rounded-xl border border-[var(--line)] bg-white p-4" aria-labelledby="st-h">
        <h2 id="st-h" className="font-display mb-3 text-lg font-bold">Settings</h2>
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            start(async () => {
              const r = await savePromotionSettings({ homepage_slots: Number(s.homepage), search_slots: Number(s.search), instructions: s.instructions });
              setMsg(r.ok ? { ok: true, text: "Settings saved." } : { ok: false, text: r.error ?? "Something went wrong." });
              router.refresh();
            });
          }}
        >
          <div className="flex flex-wrap gap-4">
            <label className="text-sm font-medium">Homepage featured spots (1 to 24)<input type="number" min={1} max={24} value={s.homepage} onChange={(e) => setS({ ...s, homepage: e.target.value })} className={`${field} mt-1 block w-32`} /></label>
            <label className="text-sm font-medium">Featured spots at the top of search (0 to 12)<input type="number" min={0} max={12} value={s.search} onChange={(e) => setS({ ...s, search: e.target.value })} className={`${field} mt-1 block w-32`} /></label>
          </div>
          <label className="block text-sm font-medium">Payment instructions shown to sellers
            <textarea value={s.instructions} onChange={(e) => setS({ ...s, instructions: e.target.value })} rows={4} maxLength={500} placeholder="e.g. Bank: ..., Account name: ..., Account no: ... Quote your reference code as the payment note."
              className="mt-1 w-full rounded-lg border border-[var(--line)] px-3 py-2 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-[color:var(--tea)]" />
          </label>
          <button disabled={pending} className="h-10 rounded-lg bg-[var(--tea)] px-5 text-sm font-semibold text-white hover:bg-[var(--tea-dark)] disabled:opacity-60">Save settings</button>
        </form>
      </section>
    </div>
  );
}
