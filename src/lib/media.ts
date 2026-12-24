/**
 * Auxiliares para exibir fotos e vídeos do Cloudinary (funcionam no navegador e no servidor).
 * O Cloudinary redimensiona e converte na hora, só mudando a URL:
 *   .../upload/<transformações>/v123/amigurino/produtos/arquivo.ext
 */
export type MediaKind = "IMAGE" | "VIDEO";

export const isCloudinary = (url: string | null | undefined) => !!url && url.startsWith("https://res.cloudinary.com/");

function transform(url: string, t: string, ext?: string) {
  let out = url.replace("/upload/", `/upload/${t}/`);
  if (ext) out = out.replace(/\.[a-z0-9]+$/i, `.${ext}`);
  return out;
}

/** Loader do next/image: o próprio Cloudinary entrega no tamanho e formato ideais (AVIF/WebP). */
export function cloudinaryLoader({ src, width, quality }: { src: string; width: number; quality?: number }) {
  return transform(src, `f_auto,q_${quality ?? "auto"},c_limit,w_${width}`);
}

/** Vídeo convertido para MP4 (toca em qualquer navegador, até os gravados no iPhone em .mov). */
export function videoSrc(url: string) {
  return isCloudinary(url) ? transform(url, "f_mp4,q_auto,w_1280,c_limit", "mp4") : url;
}

/** Imagem de capa do vídeo (um quadro do meio dele). */
export function videoPoster(url: string, width = 1000) {
  return isCloudinary(url) ? transform(url, `f_jpg,q_auto,c_limit,w_${width}`, "jpg") : undefined;
}
