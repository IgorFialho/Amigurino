import "server-only";
import { deleteMedia, isOwnUpload } from "./cloudinary";
import type { MediaKind } from "./media";

/** Arquivo já enviado pelo navegador ao Cloudinary, como chega no formulário do produto. */
export type UploadedMedia = { url: string; publicId: string; kind: MediaKind };

/** Lê e valida a lista de mídias novas enviada pelo formulário (JSON). */
export function parseUploadedMedia(raw: FormDataEntryValue | null): UploadedMedia[] {
  if (typeof raw !== "string" || !raw) return [];
  let list: unknown;
  try {
    list = JSON.parse(raw);
  } catch {
    return [];
  }
  if (!Array.isArray(list)) return [];
  return list
    .filter(
      (m): m is UploadedMedia =>
        !!m &&
        typeof m.url === "string" &&
        typeof m.publicId === "string" &&
        (m.kind === "IMAGE" || m.kind === "VIDEO") &&
        isOwnUpload(m.url),
    )
    .slice(0, 30);
}

export async function removeMedia(items: { publicId: string | null; kind: string }[]) {
  await Promise.all(items.map((i) => deleteMedia(i.publicId, i.kind)));
}
