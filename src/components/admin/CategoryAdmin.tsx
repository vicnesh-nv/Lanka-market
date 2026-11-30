"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createCategory, deleteCategory, setCategoryActive, updateCategory } from "@/app/admin/actions";

type Cat = { id: number; name: string; name_si?: string | null; name_ta?: string | null; slug: string; parent_id: number | null; sort_order: number; is_active: boolean };
type Result = { ok: boolean; error?: string };

const input = "h-9 rounded-lg border border-[var(--line)] bg-white px-3 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-[color:var(--tea)]";
const btn = "inline-flex h-8 items-center rounded-lg border border-[var(--line)] px-3 text-sm font-medium hover:bg-slate-50 disabled:opacity-60";

function Row({ cat, nested, run, pending }: { cat: Cat; nested: boolean; run: (fn: () => Promise<Result>) => void; pending: boolean }) {
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [name, setName] = useState(cat.name);
  const [nameSi, setNameSi] = useState(cat.name_si ?? "");
  const [nameTa, setNameTa] = useState(cat.name_ta ?? "");
  const [sort, setSort] = useState(String(cat.sort_order));

  return (
    <li className={`flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-[var(--line)] py-3 last:border-0 ${nested ? "pl-8" : ""}`}>
      {editing ? (
        <form
          className="flex flex-wrap items-center gap-2"
          onSubmit={(e) => { e.preventDefault(); run(() => updateCategory(cat.id, { name, name_si: nameSi, name_ta: nameTa, sort_order: Number(sort) })); setEditing(false); }}
        >
          <input aria-label="Category name" value={name} onChange={(e) => setName(e.target.value)} className={`${input} w-48`} />
          <input aria-label="Sinhala name" placeholder="සිංහල" value={nameSi} onChange={(e) => setNameSi(e.target.value)} className={`${input} w-40`} />
          <input aria-label="Tamil name" placeholder="தமிழ்" value={nameTa} onChange={(e) => setNameTa(e.target.value)} className={`${input} w-40`} />
          <input aria-label="Sort order" type="number" min={0} max={999} value={sort} onChange={(e) => setSort(e.target.value)} className={`${input} w-20`} />
          <button className={`${btn} bg-[var(--tea)] text-white`}>Save</button>
          <button type="button" onClick={() => setEditing(false)} className={btn}>Cancel</button>
        </form>
      ) : (
        <>
          <span className={`min-w-40 flex-1 ${cat.is_active ? "" : "text-slate-400"}`}>
            <span className="font-medium">{cat.name}</span> <span className="text-xs text-slate-500">/{cat.slug} · order {cat.sort_order}</span>
            {!cat.is_active && <span className="ml-2 rounded-full bg-slate-100 px-2 py-0.5 text-xs">Hidden</span>}
          </span>
          <span className="flex flex-wrap items-center gap-2">
            <button disabled={pending} onClick={() => setEditing(true)} className={btn}>Edit</button>
            <button disabled={pending} onClick={() => run(() => setCategoryActive(cat.id, !cat.is_active))} className={btn}>{cat.is_active ? "Hide" : "Show"}</button>
            {confirming ? (
              <span className="flex items-center gap-2 text-sm">
                Delete?
                <button disabled={pending} onClick={() => { run(() => deleteCategory(cat.id)); setConfirming(false); }} className={`${btn} border-transparent bg-[var(--danger)] text-white`}>Yes</button>
                <button onClick={() => setConfirming(false)} className={btn}>No</button>
              </span>
            ) : (
              <button disabled={pending} onClick={() => setConfirming(true)} className={`${btn} text-[var(--danger)]`}>Delete</button>
            )}
          </span>
        </>
      )}
    </li>
  );
}

export default function CategoryAdmin({ categories }: { categories: Cat[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [name, setName] = useState("");
  const [parent, setParent] = useState("");
  const [nameSi, setNameSi] = useState("");
  const [nameTa, setNameTa] = useState("");
  const [sort, setSort] = useState("0");

  const tops = categories.filter((c) => c.parent_id === null);

  function run(fn: () => Promise<Result>) {
    setMessage(null);
    start(async () => {
      const res = await fn();
      setMessage(res.ok ? { ok: true, text: "Saved." } : { ok: false, text: res.error ?? "Something went wrong." });
      router.refresh();
    });
  }

  return (
    <div className="space-y-6">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          run(async () => {
            const res = await createCategory({ name, name_si: nameSi, name_ta: nameTa, sort_order: Number(sort), parent_id: parent ? Number(parent) : null });
            if (res.ok) { setName(""); setNameSi(""); setNameTa(""); setSort("0"); }
            return res;
          });
        }}
        className="rounded-xl border border-[var(--line)] bg-white p-4"
      >
        <h2 className="font-display mb-3 text-lg font-bold">Add a category</h2>
        <div className="flex flex-wrap items-end gap-3">
          <div><label htmlFor="c-name" className="mb-1 block text-sm font-medium">Name</label><input id="c-name" required value={name} onChange={(e) => setName(e.target.value)} className={`${input} w-56`} /></div>
          <div><label htmlFor="c-si" className="mb-1 block text-sm font-medium">Sinhala name (optional)</label><input id="c-si" value={nameSi} onChange={(e) => setNameSi(e.target.value)} className={`${input} w-48`} /></div>
          <div><label htmlFor="c-ta" className="mb-1 block text-sm font-medium">Tamil name (optional)</label><input id="c-ta" value={nameTa} onChange={(e) => setNameTa(e.target.value)} className={`${input} w-48`} /></div>
          <div>
            <label htmlFor="c-parent" className="mb-1 block text-sm font-medium">Parent</label>
            <select id="c-parent" value={parent} onChange={(e) => setParent(e.target.value)} className={`${input} w-52`}>
              <option value="">Top-level category</option>
              {tops.map((t) => <option key={t.id} value={t.id}>Under {t.name}</option>)}
            </select>
          </div>
          <div><label htmlFor="c-sort" className="mb-1 block text-sm font-medium">Sort order</label><input id="c-sort" type="number" min={0} max={999} value={sort} onChange={(e) => setSort(e.target.value)} className={`${input} w-24`} /></div>
          <button disabled={pending} className="h-9 rounded-lg bg-[var(--tea)] px-5 text-sm font-semibold text-white hover:bg-[var(--tea-dark)] disabled:opacity-60">Add</button>
        </div>
      </form>

      {message && (
        <p role={message.ok ? "status" : "alert"} className={`rounded-lg border px-3.5 py-2.5 text-sm ${message.ok ? "border-emerald-200 bg-emerald-50 text-[var(--tea-dark)]" : "border-red-200 bg-red-50 text-[var(--danger)]"}`}>{message.text}</p>
      )}

      <ul className="rounded-xl border border-[var(--line)] bg-white px-4">
        {tops.map((t) => (
          <div key={t.id}>
            <Row cat={t} nested={false} run={run} pending={pending} />
            {categories.filter((c) => c.parent_id === t.id).map((s) => <Row key={s.id} cat={s} nested run={run} pending={pending} />)}
          </div>
        ))}
      </ul>
      <p className="text-sm text-slate-500">Hidden categories disappear from the site but keep their existing listings. A category can only be deleted when no listing uses it.</p>
    </div>
  );
}
