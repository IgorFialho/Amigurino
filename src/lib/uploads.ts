import "server-only";
import { mkdir, writeFile, unlink } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { put, del } from "@vercel/blob";

/**
 * Armazenamento das fotos dos produtos.
 * - Produção (Vercel): Vercel Blob — ativado quando BLOB_READ_WRITE_TOKEN existe.
 * - Desenvolvimento: pasta storage/uploads, servida por /api/uploads/[arquivo].
 */
export const UPLOAD_DIR = path.join(process.cwd(), "storage", "uploads");
export const UPLOAD_PREFIX = "/api/uploads/";

const ALLOWED: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/avif": "avif",
};
const MAX_BYTES = 8 * 1024 * 1024;

const useBlob = () => !!process.env.BLOB_READ_WRITE_TOKEN;

export async function saveImage(file: File) {
  const ext = ALLOWED[file.type];
  if (!ext) throw new Error(`Formato não suportado: ${file.name}. Use JPG, PNG, WEBP, GIF ou AVIF.`);
  if (file.size > MAX_BYTES) throw new Error(`A imagem ${file.name} passa de 8 MB.`);
  const name = `${randomUUID()}.${ext}`;

  if (useBlob()) {
    const blob = await put(`produtos/${name}`, file, {
      access: "public",
      contentType: file.type,
      cacheControlMaxAge: 60 * 60 * 24 * 365,
    });
    return blob.url;
  }

  if (process.env.VERCEL) {
    throw new Error("Armazenamento de fotos não configurado: conecte um Vercel Blob ao projeto (BLOB_READ_WRITE_TOKEN).");
  }
  await mkdir(UPLOAD_DIR, { recursive: true });
  await writeFile(path.join(UPLOAD_DIR, name), Buffer.from(await file.arrayBuffer()));
  return `${UPLOAD_PREFIX}${name}`;
}

export async function deleteImage(url: string) {
  try {
    if (url.startsWith(UPLOAD_PREFIX)) {
      await unlink(path.join(UPLOAD_DIR, path.basename(url)));
    } else if (useBlob() && /\.blob\.vercel-storage\.com\//.test(url)) {
      await del(url);
    }
  } catch {
    /* arquivo já removido */
  }
}

export function contentTypeFor(fileName: string) {
  const ext = path.extname(fileName).slice(1).toLowerCase();
  const entry = Object.entries(ALLOWED).find(([, e]) => e === ext);
  return entry?.[0] ?? null;
}
