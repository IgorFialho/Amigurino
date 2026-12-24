"use client";

import Image from "next/image";
import { cloudinaryLoader, isCloudinary } from "@/lib/media";
import { YarnBall } from "./brand";

const TINTS = [
  { bg: "bg-lilac-200", ball: "var(--color-lilac-400)" },
  { bg: "bg-mint-200", ball: "var(--color-mint-400)" },
  { bg: "bg-pink-200", ball: "var(--color-pink-400)" },
  { bg: "bg-sky-200", ball: "var(--color-sky-400)" },
  { bg: "bg-butter-200", ball: "var(--color-butter-400)" },
];

export function tintFor(seed: string) {
  let h = 0;
  for (const c of seed) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return TINTS[h % TINTS.length];
}

/**
 * Foto do produto — ou um novelo ilustrado quando ainda não há foto.
 * Usa next/image: redimensiona para o tamanho exibido e serve WebP/AVIF.
 * Fotos do Cloudinary são redimensionadas pelo próprio Cloudinary (não gasta a cota da Vercel).
 */
export function ProductImage({
  src,
  alt,
  seed,
  className = "",
  imgClassName = "",
  sizes = "(min-width: 1024px) 300px, 50vw",
  priority = false,
}: {
  src: string | null | undefined;
  alt: string;
  seed: string;
  className?: string;
  imgClassName?: string;
  sizes?: string;
  priority?: boolean;
}) {
  const tint = tintFor(seed);
  return (
    <div className={`relative overflow-hidden ${tint.bg} ${className}`}>
      {src ? (
        <Image
          src={src}
          alt={alt}
          fill
          sizes={sizes}
          priority={priority}
          loader={isCloudinary(src) ? cloudinaryLoader : undefined}
          className={`object-cover ${imgClassName}`}
        />
      ) : (
        <div className="knit grid size-full place-items-center">
          <YarnBall className="w-2/5 max-w-28 opacity-90" fill={tint.ball} />
        </div>
      )}
    </div>
  );
}
