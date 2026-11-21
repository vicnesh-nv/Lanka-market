"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, CheckCircle2, Loader2, Lock } from "lucide-react";
import ActionButton from "@/components/admin/ActionButton";
import { createClient } from "@/lib/supabase/client";
import { compressImage } from "@/lib/image";
import { IMAGE_TYPES, MAX_IMAGE_BYTES } from "@/lib/validation/listing";
import { DOC_TYPES } from "@/lib/validation/verification";
import { cancelVerification, startIdentityRequest, submitIdentityRequest } from "@/app/verification/actions";

type Props = { userId: string; state: "locked" | "verified" | "pending" | "form"; pendingId: string | null; rejectedReason: string | null };
const field = "w-full rounded-lg border border-[var(--line)] bg-white px-3 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-[color:var(--tea)]";

export default function IdentityVerifyCard({ userId, state, pendingId, rejectedReason }: Props) {
  const router = useRouter();
  const [docType, setDocType] = useState("");
  const [files, setFiles] = useState<{ front?: File; back?: File; selfie?: File }>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (state === "locked") return <p className="flex items-center gap-2 text-sm text-slate-600"><Lock className="h-4 w-4" aria-hidden />Finish Level 1 first (email and phone), then you can apply here.</p>;
  if (state === "verified") return <p className="flex items-center gap-2 text-sm text-[var(--tea-dark)]"><CheckCircle2 className="h-4 w-4" aria-hidden />Your identity is verified.</p>;
  if (state === "pending" && pendingId) {
    return (
      <div className="space-y-3 text-sm text-slate-700">
        <p>Your documents are with our moderators. This usually takes 1 to 2 days, and you&apos;ll get a notification. Your photos are deleted as soon as we decide.</p>
        <ActionButton label="Cancel and delete my photos" action={() => cancelVerification(pendingId)} confirmText="Cancel and delete?" />
      </div>
    );
  }

  const pick = (key: "front" | "back" | "selfie") => (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (!IMAGE_TYPES[f.type]) { setError("Use JPG, PNG or WebP photos."); e.target.value = ""; return; }
    if (f.size > MAX_IMAGE_BYTES) { setError("Each photo must be 5 MB or smaller."); e.target.value = ""; return; }
    setError(null);
    setFiles((p) => ({ ...p, [key]: f }));
  };

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!docType) return setError("Choose a document type.");
    if (!files.front || !files.selfie) return setError("Add the front of your document and a selfie.");
    if (docType !== "passport" && !files.back) return setError("Add the back of your document too.");

    setBusy(true);
    const start = await startIdentityRequest(docType);
    if (!start.ok) { setBusy(false); return setError(start.error); }

    const supabase = createClient();
    const uploaded: string[] = [];
    const upload = async (file: File, name: string) => {
      const img = await compressImage(file, 2000, 0.9);
      const path = `${userId}/${start.id}/${name}-${crypto.randomUUID().slice(0, 8)}.${img.ext}`;
      const res = await supabase.storage.from("verification-docs").upload(path, img.blob, { contentType: img.blob.type });
      if (res.error) throw new Error("Upload failed. Check your connection and try again.");
      uploaded.push(path);
      return path;
    };
    try {
      const front = await upload(files.front, "front");
      const back = files.back ? await upload(files.back, "back") : null;
      const selfie = await upload(files.selfie, "selfie");
      const res = await submitIdentityRequest(start.id, front, back, selfie);
      if (!res.ok) throw new Error(res.error ?? "Couldn't submit.");
      router.refresh();
    } catch (err) {
      if (uploaded.length) await supabase.storage.from("verification-docs").remove(uploaded); // never leave stray photos behind
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  const fileRow = (key: "front" | "back" | "selfie", label: string, hint: string) => (
    <div>
      <label htmlFor={`id-${key}`} className="mb-1 block text-sm font-medium">{label}</label>
      <input id={`id-${key}`} type="file" accept="image/jpeg,image/png,image/webp" onChange={pick(key)} className={`${field} py-2`} />
      <p className="mt-1 text-xs text-slate-500">{files[key] ? `Selected: ${files[key]!.name}` : hint}</p>
    </div>
  );

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      {rejectedReason && <p className="flex gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-[var(--danger)]"><AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />Your last request wasn&apos;t approved: {rejectedReason}</p>}
      {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-[var(--danger)]">{error}</p>}
      <p className="rounded-lg bg-slate-50 px-3.5 py-3 text-sm text-slate-700">
        <strong>How we protect your documents:</strong> they are sent to a private store, only our moderators can open them, no one else ever sees them, and they are <strong>deleted as soon as we decide</strong>. We only keep the result.
      </p>
      <div>
        <label htmlFor="id-type" className="mb-1 block text-sm font-medium">Document type</label>
        <select id="id-type" value={docType} onChange={(e) => setDocType(e.target.value)} className={`${field} h-11 max-w-xs`}>
          <option value="">Select a document</option>
          {Object.entries(DOC_TYPES).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
        </select>
      </div>
      {fileRow("front", "Front of the document", "A clear photo. Your name and photo must be readable.")}
      {docType !== "passport" && fileRow("back", "Back of the document", "Required for NIC and driving licence.")}
      {fileRow("selfie", "Selfie holding the document", "Your face and the document in the same photo.")}
      <button disabled={busy} className="inline-flex h-11 items-center gap-2 rounded-lg bg-[var(--tea)] px-6 font-semibold text-white hover:bg-[var(--tea-dark)] disabled:opacity-70">
        {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}{busy ? "Uploading securely..." : "Submit for review"}
      </button>
    </form>
  );
}
