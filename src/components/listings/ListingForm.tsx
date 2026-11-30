/* eslint-disable @next/next/no-img-element */
"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { z } from "zod";
import { AlertCircle, ImagePlus, Loader2, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { saveListing } from "@/app/listings/actions";
import { IMAGE_TYPES, MAX_IMAGES, MAX_IMAGE_BYTES, listingSchema } from "@/lib/validation/listing";
import { publicImageUrl } from "@/lib/utils";
import { compressImage } from "@/lib/image";
import { useI18n } from "@/lib/i18n/client";

type Category = { id: number; name: string; slug?: string; parent_id: number | null; name_si?: string | null; name_ta?: string | null };
type ExistingImage = { id: string; storage_path: string; position: number };
export type EditableListing = {
  id: string; title: string; description: string; price: number | string; category_id: number; subcategory_id: number | null;
  condition: "brand_new" | "used"; district: string; city: string; is_negotiable: boolean; delivery_available: boolean;
  listing_images: ExistingImage[];
};
type Item =
  | { key: string; kind: "existing"; id: string; path: string; url: string; position: number }
  | { key: string; kind: "new"; file: File; url: string };

const inputCls =
  "w-full rounded-lg border border-[var(--line)] bg-white px-3.5 text-[15px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[color:var(--tea)] aria-[invalid=true]:border-[var(--danger)]";

function Row({ label, id, error, hint, children }: { label: string; id: string; error?: string[]; hint?: string; children: React.ReactNode }) {
  const { tr } = useI18n();
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-sm font-medium">{label}</label>
      {children}
      {error ? <p className="text-sm text-[var(--danger)]">{tr(error[0])}</p> : hint ? <p className="text-sm text-slate-500">{hint}</p> : null}
    </div>
  );
}

export default function ListingForm({
  userId, categories, districts, listing,
}: { userId: string; categories: Category[]; districts: string[]; listing?: EditableListing }) {
  const router = useRouter();
  const { t, tp, tr, district: districtName, category: catName } = useI18n();
  const [v, setV] = useState({
    title: listing?.title ?? "", description: listing?.description ?? "", price: listing ? String(listing.price) : "",
    category_id: listing ? String(listing.category_id) : "", subcategory_id: listing?.subcategory_id ? String(listing.subcategory_id) : "",
    condition: listing?.condition ?? "", district: listing?.district ?? "", city: listing?.city ?? "",
    is_negotiable: listing?.is_negotiable ?? false, delivery_available: listing?.delivery_available ?? false,
  });
  const [items, setItems] = useState<Item[]>(
    [...(listing?.listing_images ?? [])].sort((a, b) => a.position - b.position).map((i) => ({
      key: i.id, kind: "existing" as const, id: i.id, path: i.storage_path, url: publicImageUrl(i.storage_path), position: i.position,
    }))
  );
  const [fe, setFe] = useState<Record<string, string[] | undefined>>({});
  const [error, setError] = useState<string | null>(null);
  const [savedId, setSavedId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const set = <K extends keyof typeof v>(k: K, val: (typeof v)[K]) => setV((p) => ({ ...p, [k]: val }));
  const topCats = categories.filter((c) => c.parent_id === null);
  const subCats = categories.filter((c) => c.parent_id === Number(v.category_id));

  function addFiles(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    e.target.value = "";
    setError(null);
    const accepted: Item[] = [];
    for (const f of files) {
      if (!IMAGE_TYPES[f.type]) { setError(t("lform.notImage", { name: f.name })); continue; }
      if (f.size > MAX_IMAGE_BYTES) { setError(t("lform.tooLarge", { name: f.name })); continue; }
      if (items.length + accepted.length >= MAX_IMAGES) { setError(t("lform.maxPhotos", { max: MAX_IMAGES })); break; }
      accepted.push({ key: crypto.randomUUID(), kind: "new", file: f, url: URL.createObjectURL(f) });
    }
    setItems((p) => [...p, ...accepted]);
  }
  const removeItem = (key: string) => setItems((p) => p.filter((i) => i.key !== key));
  const makeCover = (key: string) => setItems((p) => { const it = p.find((i) => i.key === key)!; return [it, ...p.filter((i) => i.key !== key)]; });

  async function syncImages(listingId: string) {
    const supabase = createClient();
    const keep = new Set(items.filter((i) => i.kind === "existing").map((i) => (i as { id: string }).id));
    const removed = (listing?.listing_images ?? []).filter((i) => !keep.has(i.id));
    if (removed.length) {
      await supabase.from("listing_images").delete().in("id", removed.map((r) => r.id));
      await supabase.storage.from("listing-images").remove(removed.map((r) => r.storage_path));
    }
    const results = await Promise.all(items.map(async (it, idx) => {
      if (it.kind === "existing") {
        if (it.position !== idx) await supabase.from("listing_images").update({ position: idx }).eq("id", it.id);
        return true;
      }
      const img = await compressImage(it.file);
      const path = `${userId}/${listingId}/${crypto.randomUUID()}.${img.ext}`;
      // File names are unique, so browsers may cache them for a year.
      const up = await supabase.storage.from("listing-images").upload(path, img.blob, { contentType: img.blob.type, cacheControl: "31536000" });
      if (up.error) return false;
      const ins = await supabase.from("listing_images").insert({ listing_id: listingId, storage_path: path, position: idx });
      if (ins.error) { await supabase.storage.from("listing-images").remove([path]); return false; }
      return true;
    }));
    return results.filter((ok) => !ok).length;
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null); setFe({});
    const parsed = listingSchema.safeParse({
      title: v.title, description: v.description, price: v.price.trim() === "" ? NaN : Number(v.price),
      category_id: Number(v.category_id) || NaN, subcategory_id: v.subcategory_id ? Number(v.subcategory_id) : null,
      condition: v.condition || undefined, district: v.district, city: v.city,
      is_negotiable: v.is_negotiable, delivery_available: v.delivery_available,
    });
    if (!parsed.success) { setFe(z.flattenError(parsed.error).fieldErrors); setError(t("lform.fixFields")); return; }
    if (items.length === 0) { setError(t("lform.addPhoto")); return; }

    setBusy(true);
    const res = await saveListing(parsed.data, listing?.id);
    if (!res.ok) { setBusy(false); setFe(res.fieldErrors ?? {}); setError(res.error ? tr(res.error) : t("lform.fixFields")); return; }

    const failed = await syncImages(res.id);
    setBusy(false);
    if (failed > 0) {
      setSavedId(res.id);
      setError(tp("lform.savedPhotoFail", failed));
      return;
    }
    router.push("/dashboard");
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-6">
      {error && (
        <div role="alert" className="flex gap-2.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-[var(--danger)]">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
          <p>{error} {savedId && <Link href={`/listings/${savedId}/edit`} className="font-semibold underline">{t("lform.openToAdd")}</Link>}</p>
        </div>
      )}

      <section className="space-y-3 rounded-xl border border-[var(--line)] bg-white p-5">
        <h2 className="font-display text-lg font-bold">{t("lform.photos")}</h2>
        <p className="text-sm text-slate-600">{t("lform.photosHint", { max: MAX_IMAGES })}</p>
        <ul className="grid grid-cols-3 gap-2.5 sm:grid-cols-4">
          {items.map((it, idx) => (
            <li key={it.key} className="relative aspect-square overflow-hidden rounded-lg border border-[var(--line)] bg-slate-100">
              <img src={it.url} alt={t("lform.photoN", { n: idx + 1 })} className="h-full w-full object-cover" />
              {idx === 0 ? (
                <span className="absolute left-1.5 top-1.5 rounded-full bg-[var(--saffron)] px-2 py-0.5 text-xs font-semibold">{t("lform.cover")}</span>
              ) : (
                <button type="button" onClick={() => makeCover(it.key)} className="absolute bottom-1.5 left-1.5 rounded-full bg-white/90 px-2 py-0.5 text-xs font-medium hover:bg-white">{t("lform.makeCover")}</button>
              )}
              <button type="button" onClick={() => removeItem(it.key)} aria-label={t("lform.removePhoto", { n: idx + 1 })} className="absolute right-1.5 top-1.5 rounded-full bg-black/60 p-1 text-white hover:bg-black/80">
                <X className="h-3.5 w-3.5" aria-hidden />
              </button>
            </li>
          ))}
          {items.length < MAX_IMAGES && (
            <li>
              <label className="flex aspect-square cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed border-[var(--line)] text-sm text-slate-500 hover:border-[var(--tea)] hover:text-[var(--tea)] focus-within:outline focus-within:outline-2 focus-within:outline-[color:var(--tea)]">
                <ImagePlus className="h-6 w-6" aria-hidden />{t("lform.addPhotos")}
                <input type="file" multiple accept="image/jpeg,image/png,image/webp" onChange={addFiles} className="sr-only" />
              </label>
            </li>
          )}
        </ul>
      </section>

      <section className="space-y-4 rounded-xl border border-[var(--line)] bg-white p-5">
        <h2 className="font-display text-lg font-bold">{t("lform.details")}</h2>
        <Row label={t("lform.title")} id="l-title" error={fe.title}>
          <input id="l-title" value={v.title} onChange={(e) => set("title", e.target.value)} maxLength={120} aria-invalid={!!fe.title} placeholder={t("lform.titlePlaceholder")} className={`${inputCls} h-11`} />
        </Row>
        <Row label={t("lform.description")} id="l-desc" error={fe.description} hint={t("lform.descriptionHint")}>
          <textarea id="l-desc" value={v.description} onChange={(e) => set("description", e.target.value)} rows={6} maxLength={5000} aria-invalid={!!fe.description} className={`${inputCls} py-2.5`} />
        </Row>
        <div className="grid gap-4 sm:grid-cols-2">
          <Row label={t("browse.category")} id="l-cat" error={fe.category_id}>
            <select id="l-cat" value={v.category_id} onChange={(e) => setV((p) => ({ ...p, category_id: e.target.value, subcategory_id: "" }))} aria-invalid={!!fe.category_id} className={`${inputCls} h-11`}>
              <option value="">{t("lform.selectCategory")}</option>
              {topCats.map((c) => <option key={c.id} value={c.id}>{catName(c)}</option>)}
            </select>
          </Row>
          <Row label={t("lform.subcategoryOptional")} id="l-sub" error={fe.subcategory_id}>
            <select id="l-sub" value={v.subcategory_id} onChange={(e) => set("subcategory_id", e.target.value)} disabled={subCats.length === 0} className={`${inputCls} h-11 disabled:bg-slate-50`}>
              <option value="">{subCats.length ? t("lform.selectSub") : t("lform.noneAvailable")}</option>
              {subCats.map((c) => <option key={c.id} value={c.id}>{catName(c)}</option>)}
            </select>
          </Row>
        </div>
        <fieldset>
          <legend className="mb-1.5 text-sm font-medium">{t("browse.condition")}</legend>
          <div className="flex gap-2">
            {([["brand_new", t("listing.brandNew")], ["used", t("listing.used")]] as const).map(([val, label]) => (
              <label key={val} className={`cursor-pointer rounded-lg border px-4 py-2 text-sm font-medium has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-[color:var(--tea)] ${v.condition === val ? "border-[var(--tea)] bg-emerald-50 text-[var(--tea-dark)]" : "border-[var(--line)]"}`}>
                <input type="radio" name="condition" value={val} checked={v.condition === val} onChange={() => set("condition", val)} className="sr-only" />{label}
              </label>
            ))}
          </div>
          {fe.condition && <p className="mt-1.5 text-sm text-[var(--danger)]">{tr(fe.condition[0])}</p>}
        </fieldset>
      </section>

      <section className="space-y-4 rounded-xl border border-[var(--line)] bg-white p-5">
        <h2 className="font-display text-lg font-bold">{t("lform.priceAndLocation")}</h2>
        <Row label={t("browse.price")} id="l-price" error={fe.price}>
          <div className="relative">
            <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-medium text-slate-500">{t("lform.lkr")}</span>
            <input id="l-price" type="number" inputMode="numeric" min={0} step={1} value={v.price} onChange={(e) => set("price", e.target.value)} aria-invalid={!!fe.price} className={`${inputCls} h-11 pl-14`} />
          </div>
        </Row>
        <div className="grid gap-4 sm:grid-cols-2">
          <Row label={t("browse.district")} id="l-district" error={fe.district}>
            <select id="l-district" value={v.district} onChange={(e) => set("district", e.target.value)} aria-invalid={!!fe.district} className={`${inputCls} h-11`}>
              <option value="">{t("lform.selectDistrict")}</option>
              {districts.map((d) => <option key={d} value={d}>{districtName(d)}</option>)}
            </select>
          </Row>
          <Row label={t("lform.city")} id="l-city" error={fe.city}>
            <input id="l-city" value={v.city} onChange={(e) => set("city", e.target.value)} aria-invalid={!!fe.city} className={`${inputCls} h-11`} />
          </Row>
        </div>
        <div className="flex flex-wrap gap-x-6 gap-y-2">
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={v.is_negotiable} onChange={(e) => set("is_negotiable", e.target.checked)} className="h-4 w-4 accent-[var(--tea)]" />{t("lform.negotiable")}</label>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={v.delivery_available} onChange={(e) => set("delivery_available", e.target.checked)} className="h-4 w-4 accent-[var(--tea)]" />{t("listing.deliveryAvailable")}</label>
        </div>
      </section>

      <div className="flex items-center gap-3">
        <button type="submit" disabled={busy} className="inline-flex h-11 items-center gap-2 rounded-lg bg-[var(--tea)] px-6 font-semibold text-white hover:bg-[var(--tea-dark)] disabled:opacity-70">
          {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
          {busy ? t("ui.saving") : listing ? t("lform.saveChanges") : t("lform.publish")}
        </button>
        <Link href="/dashboard" className="text-sm font-medium text-slate-600 hover:underline">{t("ui.cancel")}</Link>
      </div>
    </form>
  );
}
