import { IMAGE_TYPES } from "@/lib/validation/listing";

// Shrinks big phone photos before upload (saves mobile data and storage).
// Re-encoding also strips hidden metadata such as GPS location from the photo.
// If anything fails, the original file is uploaded unchanged.
export async function compressImage(file: File, maxSide = 1600, quality = 0.85): Promise<{ blob: Blob; ext: string }> {
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
    const w = Math.round(bitmap.width * scale);
    const h = Math.round(bitmap.height * scale);
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("no canvas");
    ctx.fillStyle = "#fff"; // JPEG has no transparency
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(bitmap, 0, 0, w, h);
    bitmap.close?.();
    const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, "image/jpeg", quality));
    if (blob && blob.size < file.size) return { blob, ext: "jpg" };
  } catch {
    /* fall through to the original */
  }
  return { blob: file, ext: IMAGE_TYPES[file.type] ?? "jpg" };
}
