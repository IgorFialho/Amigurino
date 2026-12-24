import "server-only";
import { createHash } from "node:crypto";

/**
 * Fotos e vídeos dos produtos ficam no Cloudinary.
 * O navegador envia o arquivo DIRETO para o Cloudinary (com uma assinatura gerada aqui),
 * então arquivos grandes — como vídeos — não passam pelo servidor da Vercel (limite de 4,5 MB).
 *
 * Configure com uma única variável: CLOUDINARY_URL=cloudinary://<api_key>:<api_secret>@<cloud_name>
 */
export const UPLOAD_FOLDER = "amigurino/produtos";

type Config = { cloudName: string; apiKey: string; apiSecret: string };

export function cloudinaryConfig(): Config | null {
  const raw = process.env.CLOUDINARY_URL?.trim();
  if (!raw) return null;
  try {
    const u = new URL(raw);
    if (u.protocol !== "cloudinary:" || !u.username || !u.password || !u.hostname) return null;
    return { cloudName: u.hostname, apiKey: decodeURIComponent(u.username), apiSecret: decodeURIComponent(u.password) };
  } catch {
    return null;
  }
}

/** Assinatura do Cloudinary: SHA-1 dos parâmetros em ordem alfabética + o segredo. */
function sign(params: Record<string, string | number>, secret: string) {
  const toSign = Object.keys(params)
    .sort()
    .map((k) => `${k}=${params[k]}`)
    .join("&");
  return createHash("sha1").update(toSign + secret).digest("hex");
}

/** Dados para o navegador enviar um arquivo direto ao Cloudinary. */
export function uploadSignature() {
  const cfg = cloudinaryConfig();
  if (!cfg) return null;
  const params = { folder: UPLOAD_FOLDER, timestamp: Math.floor(Date.now() / 1000) };
  return {
    url: `https://api.cloudinary.com/v1_1/${cfg.cloudName}/auto/upload`,
    apiKey: cfg.apiKey,
    folder: params.folder,
    timestamp: params.timestamp,
    signature: sign(params, cfg.apiSecret),
  };
}

/** Confere se a URL é de um arquivo enviado para a NOSSA conta e pasta (evita salvar links de fora). */
export function isOwnUpload(url: string) {
  const cfg = cloudinaryConfig();
  if (!cfg) return false;
  return url.startsWith(`https://res.cloudinary.com/${cfg.cloudName}/`) && url.includes(`/${UPLOAD_FOLDER}/`);
}

/** Apaga um arquivo do Cloudinary (silencioso se falhar — não deve travar o painel). */
export async function deleteMedia(publicId: string | null | undefined, kind: string = "IMAGE") {
  const cfg = cloudinaryConfig();
  if (!cfg || !publicId || !publicId.startsWith(`${UPLOAD_FOLDER}/`)) return;
  const params = { public_id: publicId, timestamp: Math.floor(Date.now() / 1000) };
  const body = new URLSearchParams({
    ...Object.fromEntries(Object.entries(params).map(([k, v]) => [k, String(v)])),
    api_key: cfg.apiKey,
    signature: sign(params, cfg.apiSecret),
  });
  const type = kind === "VIDEO" ? "video" : "image";
  try {
    await fetch(`https://api.cloudinary.com/v1_1/${cfg.cloudName}/${type}/destroy`, { method: "POST", body });
  } catch {
    /* arquivo já removido ou Cloudinary fora do ar */
  }
}
